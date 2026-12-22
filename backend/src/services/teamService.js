const fs = require('fs');
const path = require('path');
const { Op, UniqueConstraintError } = require('sequelize');
const {
  Competition,
  Document,
  MentorAssignment,
  MentorNote,
  Registration,
  Student,
  Submission,
  Team,
  TeamInvitation,
  TeamMember,
  User,
  sequelize
} = require('../models');
const AppError = require('../utils/appError');
const notificationService = require('./notificationService');
const uploadsDirectory = path.resolve(__dirname, '../../uploads');

const teamStatusesOpenForInvites = ['draft', 'pending_approval'];
const programCodes = {
  'ARSITEKTUR': 'AR',
  'INFORMATIKA': 'IF',
  'MANAJEMEN': 'MN',
  'PERENCANAAN WILAYAH DAN KOTA': 'PWK',
  'TEKNIK ELEKTRO': 'TE',
  'TEKNIK INDUSTRI': 'TI',
  'TEKNIK KIMIA': 'TK',
  'TEKNIK MESIN': 'TM',
  'TEKNIK SIPIL': 'TS',
  'TEKNOLOGI INDUSTRI PERTANIAN': 'TIP'
};

function getProgramCode(programStudy) {
  const normalized = (programStudy || 'UMUM')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .trim();
  if (programCodes[normalized]) return programCodes[normalized];
  const words = normalized.replace(/[^A-Z0-9 ]/g, ' ').split(/\s+/).filter(Boolean);
  return words.length > 1
    ? words.map((word) => word[0]).join('')
    : (words[0] || 'UMUM').slice(0, 3);
}

async function ensureCompetitionOpen(competition) {
  if (!competition) throw new AppError('Kompetisi tidak ditemukan.', 404);
  if (!['published', 'registration_open'].includes(competition.status)) {
    throw new AppError('Pendaftaran tim untuk kompetisi ini sedang ditutup.', 409);
  }
  if (competition.registration_deadline && new Date(competition.registration_deadline).getTime() < Date.now()) {
    throw new AppError('Batas pendaftaran kompetisi telah terlewat.', 409);
  }
}

async function nextTeamCode(programStudy, transaction) {
  const year = new Date().getFullYear();
  const prefix = `TEAM-${getProgramCode(programStudy)}-${year}-`;
  const lastTeam = await Team.findOne({
    where: { team_code: { [Op.like]: `${prefix}%` } },
    order: [['team_code', 'DESC']],
    transaction,
    lock: transaction.LOCK.UPDATE
  });
  const previousSequence = Number(lastTeam?.team_code?.slice(prefix.length)) || 0;
  return `${prefix}${String(previousSequence + 1).padStart(3, '0')}`;
}

async function create(userId, input) {
  if (Number(input.leader_id) !== Number(userId)) {
    throw new AppError('Ketua tim harus merupakan mahasiswa yang sedang login.', 403);
  }

  const competition = await Competition.findByPk(input.competition_id);
  await ensureCompetitionOpen(competition);

  const student = await Student.findOne({ where: { user_id: userId } });
  const programStudy = student?.program_studi || 'UMUM';

  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      return await sequelize.transaction(async (transaction) => {
        const leader = await User.findByPk(userId, { transaction, lock: transaction.LOCK.UPDATE });
        if (!leader || leader.role !== 'mahasiswa') {
          throw new AppError('Akun mahasiswa tidak ditemukan.', 404);
        }
        const existingMembership = await TeamMember.findOne({
          where: { user_id: userId, status: 'active' },
          include: [{
            model: Team,
            as: 'team',
            where: { competition_id: input.competition_id },
            required: true
          }],
          transaction,
          lock: transaction.LOCK.UPDATE
        });
        if (existingMembership) {
          throw new AppError('Anda sudah menjadi anggota tim pada kompetisi ini.', 409);
        }

        const duplicateName = await Team.findOne({
          where: { competition_id: input.competition_id, name: input.name },
          transaction,
          lock: transaction.LOCK.UPDATE
        });
        if (duplicateName) throw new AppError('Nama tim sudah digunakan pada kompetisi ini.', 409);

        const team = await Team.create({
          competition_id: input.competition_id,
          leader_id: userId,
          name: input.name,
          team_code: await nextTeamCode(programStudy, transaction),
          status: 'draft'
        }, { transaction });
        await TeamMember.create({
          team_id: team.id,
          user_id: userId,
          role: 'leader',
          status: 'active',
          joined_at: new Date()
        }, { transaction });
        return team;
      });
    } catch (error) {
      if (error instanceof UniqueConstraintError && attempt < 2) continue;
      if (error instanceof UniqueConstraintError) {
        if (error.fields?.name || error.errors?.some(({ path: field }) => field === 'name')) {
          throw new AppError('Nama tim sudah digunakan pada kompetisi ini.', 409);
        }
        throw new AppError('Kode tim sedang digunakan. Silakan coba kembali.', 409);
      }
      throw error;
    }
  }
  throw new AppError('Tim tidak dapat dibuat saat ini.', 500);
}

async function listMine(userId) {
  const memberships = await TeamMember.findAll({
    where: { user_id: userId, status: 'active' },
    include: [{
      model: Team,
      as: 'team',
      include: [
        {
          model: Competition,
          as: 'competition',
          attributes: ['id', 'name', 'slug', 'status', 'submission_deadline']
        },
        {
          model: User,
          as: 'leader',
          attributes: ['id', 'name'],
          include: [{ model: Student, as: 'student', attributes: ['nim', 'program_studi'] }]
        },
        {
          model: User,
          as: 'members',
          attributes: ['id', 'name'],
          through: {
            attributes: ['role', 'status', 'joined_at'],
            where: { status: 'active' }
          }
        },
        {
          model: MentorAssignment,
          as: 'mentorAssignments',
          include: [
            { model: User, as: 'mentor', attributes: ['id', 'name', 'email', 'role'] },
            {
              model: MentorNote,
              as: 'mentorNotes',
              include: [{ model: User, as: 'author', attributes: ['id', 'name', 'role'] }]
            }
          ]
        },
        {
          model: Submission,
          as: 'submissions',
          attributes: ['id', 'title', 'status', 'current_version', 'updated_at']
        }
      ]
    }],
    order: [['joined_at', 'ASC']]
  });

  return memberships.map((membership) => ({
    ...membership.team.toJSON(),
    my_role: membership.role
  }));
}

async function listAll() {
  return Team.findAll({
    include: [
      { model: Competition, as: 'competition', attributes: ['id', 'name', 'slug'] },
      {
        model: User,
        as: 'leader',
        attributes: ['id', 'name', 'email'],
        include: [{ model: Student, as: 'student', attributes: ['nim', 'program_studi'] }]
      },
      {
        model: User,
        as: 'members',
        attributes: ['id', 'name'],
        through: {
          attributes: ['role', 'status', 'joined_at'],
          where: { status: 'active' }
        }
      }
    ],
    order: [['created_at', 'DESC']]
  });
}

async function submitForApproval(teamId, userId) {
  return sequelize.transaction(async (transaction) => {
    const team = await requireLeader(teamId, userId, transaction);
    if (!['draft', 'rejected'].includes(team.status)) {
      throw new AppError('Tim hanya dapat diajukan saat berstatus draft atau ditolak.', 409);
    }
    const competition = await Competition.findByPk(team.competition_id, {
      transaction,
      lock: transaction.LOCK.UPDATE
    });
    await ensureCompetitionOpen(competition);
    const members = await TeamMember.findAll({
      where: { team_id: team.id, status: 'active' },
      transaction,
      lock: transaction.LOCK.UPDATE
    });
    await team.update({
      status: 'pending_approval',
      approved_by: null,
      approved_at: null
    }, { transaction });
    return team;
  });
}

async function updateStatus(teamId, status, adminId) {
  return sequelize.transaction(async (transaction) => {
    const team = await Team.findByPk(teamId, {
      transaction,
      lock: transaction.LOCK.UPDATE
    });
    if (!team) throw new AppError('Tim tidak ditemukan.', 404);
    if (team.status !== 'pending_approval') {
      throw new AppError('Hanya tim yang diajukan yang dapat disetujui atau ditolak.', 409);
    }

    const now = new Date();
    if (status === 'approved') {
      const competition = await Competition.findByPk(team.competition_id, {
        attributes: ['id', 'status', 'registration_deadline'],
        transaction,
        lock: transaction.LOCK.UPDATE
      });
      await ensureCompetitionOpen(competition);

      const members = await synchronizeActiveTeamLeader(team, transaction);
      if (members.length === 0 || members.length > 4) {
        throw new AppError('Jumlah anggota tim tidak valid; tim maksimal 4 orang termasuk ketua.', 409);
      }

      for (const member of members) {
        const otherMembership = await TeamMember.findOne({
          where: {
            user_id: member.user_id,
            team_id: { [Op.ne]: team.id },
            status: 'active'
          },
          include: [{
            model: Team,
            as: 'team',
            where: { competition_id: team.competition_id },
            required: true
          }],
          transaction,
          lock: transaction.LOCK.UPDATE
        });
        if (otherMembership) {
          throw new AppError('Anggota tim sudah terdaftar pada tim lain di kompetisi ini.', 409);
        }

        const existingRegistration = await Registration.findOne({
          where: { competition_id: team.competition_id, user_id: member.user_id },
          transaction,
          lock: transaction.LOCK.UPDATE
        });
        if (existingRegistration && existingRegistration.team_id
          && Number(existingRegistration.team_id) !== Number(team.id)) {
          throw new AppError('Anggota tim sudah terdaftar pada tim lain di kompetisi ini.', 409);
        }
        if (existingRegistration) {
          await existingRegistration.update({
            participation_type: 'team',
            team_id: team.id,
            registered_at: existingRegistration.registered_at || now
          }, { transaction });
        } else {
          await Registration.create({
            competition_id: team.competition_id,
            user_id: member.user_id,
            participation_type: 'team',
            team_id: team.id,
            status: 'registered',
            registered_at: now
          }, { transaction });
        }
      }
    }

    await team.update({
      status,
      approved_by: adminId,
      approved_at: status === 'approved' ? now : null
    }, { transaction });
    await TeamInvitation.update({
      status: status === 'approved' ? 'expired' : 'rejected',
      responded_at: now
    }, {
      where: { team_id: team.id, status: 'pending' },
      transaction
    });
    if (status === 'approved') {
      await notificationService.createNotification(
        team.leader_id,
        'Tim disetujui',
        `Tim ${team.name} telah disetujui oleh Admin PKA.`,
        'team_approved',
        { team_id: team.id, link: '/student/teams' },
        transaction
      );
    }
    return team;
  });
}

async function requireLeader(teamId, userId, transaction) {
  const team = await Team.findByPk(teamId, {
    transaction,
    lock: transaction.LOCK.UPDATE
  });
  if (!team) throw new AppError('Tim tidak ditemukan.', 404);
  await synchronizeActiveTeamLeader(team, transaction);
  if (Number(team.leader_id) !== Number(userId)) {
    throw new AppError('Hanya ketua tim yang dapat mengelola tim ini.', 403);
  }
  return team;
}

async function synchronizeActiveTeamLeader(team, transaction) {
  const members = await TeamMember.findAll({
    where: { team_id: team.id, status: 'active' },
    transaction,
    lock: transaction.LOCK.UPDATE
  });
  const leader = members.find((member) => Number(member.user_id) === Number(team.leader_id));
  if (!leader) {
    throw new AppError('Ketua tim tidak terdaftar sebagai anggota aktif. Hubungi administrator.', 409);
  }
  for (const member of members) {
    const role = member === leader ? 'leader' : 'member';
    if (member.role !== role) await member.update({ role }, { transaction });
  }
  return members;
}

async function invalidateApproval(team, transaction) {
  if (team.status === 'approved') {
    await team.update({
      status: 'pending_approval',
      approved_by: null,
      approved_at: null
    }, { transaction });
  }
}

async function removeMember(teamId, userId, memberUserId) {
  if (Number(userId) === Number(memberUserId)) {
    throw new AppError('Ketua tim tidak dapat menghapus dirinya sendiri.', 422);
  }
  return sequelize.transaction(async (transaction) => {
    const team = await requireLeader(teamId, userId, transaction);
    const member = await TeamMember.findOne({
      where: { team_id: teamId, user_id: memberUserId, status: 'active' },
      transaction,
      lock: transaction.LOCK.UPDATE
    });
    if (!member || member.role === 'leader') {
      throw new AppError('Anggota aktif tidak ditemukan dalam tim ini.', 404);
    }
    await member.update({ status: 'removed' }, { transaction });
    await Registration.destroy({
      where: {
        competition_id: team.competition_id,
        team_id: team.id,
        user_id: memberUserId
      },
      transaction
    });
    await invalidateApproval(team, transaction);
    return { team_id: team.id, user_id: memberUserId, status: 'removed', team_status: team.status };
  });
}

async function changeLeader(teamId, userId, newLeaderId) {
  return sequelize.transaction(async (transaction) => {
    const team = await requireLeader(teamId, userId, transaction);
    if (Number(userId) === Number(newLeaderId)) {
      throw new AppError('Anggota yang dipilih harus berbeda dari ketua saat ini.', 422);
    }
    const [currentLeader, newLeader] = await Promise.all([
      TeamMember.findOne({
        where: { team_id: teamId, user_id: userId, status: 'active', role: 'leader' },
        transaction,
        lock: transaction.LOCK.UPDATE
      }),
      TeamMember.findOne({
        where: { team_id: teamId, user_id: newLeaderId, status: 'active', role: 'member' },
        transaction,
        lock: transaction.LOCK.UPDATE
      })
    ]);
    if (!currentLeader || !newLeader) {
      throw new AppError('Ketua baru harus merupakan anggota aktif tim ini.', 422);
    }
    await currentLeader.update({ role: 'member' }, { transaction });
    await newLeader.update({ role: 'leader' }, { transaction });
    await team.update({ leader_id: newLeaderId }, { transaction });
    await invalidateApproval(team, transaction);
    return team;
  });
}

async function updateTeam(teamId, userId, input, logoFile) {
  const values = {};
  if (input.name !== undefined) values.name = input.name;
  if (input.description !== undefined) values.description = input.description;
  if (logoFile) values.logo_url = `/uploads/team-logos/${logoFile.filename}`;
  if (Object.keys(values).length === 0) {
    throw new AppError('Tidak ada perubahan profil tim yang dikirim.', 422);
  }
  const { team, oldLogoUrl } = await sequelize.transaction(async (transaction) => {
    const currentTeam = await requireLeader(teamId, userId, transaction);
    if (input.name && input.name !== currentTeam.name) {
      const duplicateName = await Team.findOne({
        where: {
          competition_id: currentTeam.competition_id,
          name: input.name,
          id: { [Op.ne]: currentTeam.id }
        },
        transaction,
        lock: transaction.LOCK.UPDATE
      });
      if (duplicateName) throw new AppError('Nama tim sudah digunakan pada kompetisi ini.', 409);
    }
    const previousLogoUrl = currentTeam.logo_url;
    try {
      await currentTeam.update(values, { transaction });
    } catch (error) {
      if (error instanceof UniqueConstraintError) {
        throw new AppError('Nama tim sudah digunakan pada kompetisi ini.', 409);
      }
      throw error;
    }
    return { team: currentTeam, oldLogoUrl: previousLogoUrl };
  });
  if (logoFile && oldLogoUrl) {
    const previousPath = path.resolve(uploadsDirectory, oldLogoUrl.replace(/^\/uploads\//, ''));
    try {
      await fs.promises.unlink(previousPath);
    } catch (error) {
      if (error.code !== 'ENOENT') {
        error.operationCommitted = true;
        throw error;
      }
    }
  }
  return team;
}

async function findActiveMember(teamId, userId) {
  const membership = await TeamMember.findOne({
    where: { team_id: teamId, user_id: userId, status: 'active' }
  });
  if (!membership) throw new AppError('Anda bukan anggota aktif tim ini.', 403);
  return membership;
}

async function listDocuments(teamId, userId) {
  await findActiveMember(teamId, userId);
  const documents = await Document.findAll({
    where: { documentable_type: 'Team', documentable_id: teamId },
    include: [{ model: User, as: 'uploader', attributes: ['id', 'name'] }],
    order: [['created_at', 'DESC']]
  });
  return documents.map((document) => ({
    ...document.toJSON(),
    download_url: `/api/teams/${teamId}/documents/${document.id}/file`
  }));
}

async function addDocument(teamId, userId, input, file) {
  if (!file) throw new AppError('Pilih dokumen tim yang akan diunggah.', 422);
  await findActiveMember(teamId, userId);
  const team = await Team.findByPk(teamId, { attributes: ['id'] });
  if (!team) throw new AppError('Tim tidak ditemukan.', 404);
  const fileName = input.title || path.basename(file.originalname).slice(0, 200);
  return Document.create({
    documentable_type: 'Team',
    documentable_id: team.id,
    file_name: fileName,
    file_path: `team-documents/${file.filename}`,
    mime_type: file.mimetype,
    size: file.size,
    uploaded_by: userId
  });
}

async function deleteDocument(teamId, userId, documentId) {
  const membership = await findActiveMember(teamId, userId);
  const document = await Document.findOne({
    where: {
      id: documentId,
      documentable_type: 'Team',
      documentable_id: teamId
    }
  });
  if (!document) throw new AppError('Dokumen tim tidak ditemukan.', 404);
  if (membership.role !== 'leader' && Number(document.uploaded_by) !== Number(userId)) {
    throw new AppError('Hanya ketua atau pengunggah dokumen yang dapat menghapusnya.', 403);
  }
  const filePath = path.resolve(uploadsDirectory, document.file_path);
  const allowedDirectory = `${path.resolve(uploadsDirectory, 'team-documents')}${path.sep}`;
  if (!filePath.toLowerCase().startsWith(allowedDirectory.toLowerCase())) {
    throw new AppError('Lokasi dokumen tidak valid.', 500);
  }
  await document.destroy();
  try {
    await fs.promises.unlink(filePath);
  } catch (error) {
    if (error.code !== 'ENOENT') {
      error.operationCommitted = true;
      throw error;
    }
  }
}

async function getDocumentFile(teamId, userId, documentId) {
  await findActiveMember(teamId, userId);
  const document = await Document.findOne({
    where: {
      id: documentId,
      documentable_type: 'Team',
      documentable_id: teamId
    }
  });
  if (!document) throw new AppError('Dokumen tim tidak ditemukan.', 404);
  const filePath = path.resolve(uploadsDirectory, document.file_path);
  const allowedDirectory = `${path.resolve(uploadsDirectory, 'team-documents')}${path.sep}`;
  if (!filePath.toLowerCase().startsWith(allowedDirectory.toLowerCase())) {
    throw new AppError('Lokasi dokumen tidak valid.', 500);
  }
  return { filePath, fileName: document.file_name };
}

module.exports = {
  create,
  ensureCompetitionOpen,
  submitForApproval,
  removeMember,
  changeLeader,
  updateTeam,
  listDocuments,
  addDocument,
  deleteDocument,
  getDocumentFile,
  listAll,
  listMine,
  nextTeamCode,
  updateStatus
};

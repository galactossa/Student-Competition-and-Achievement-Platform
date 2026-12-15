const fs = require('fs');
const path = require('path');
const { Op, UniqueConstraintError } = require('sequelize');
const {
  Competition,
  Registration,
  Submission,
  SubmissionVersion,
  Team,
  TeamMember,
  User,
  sequelize
} = require('../models');
const AppError = require('../utils/appError');

const uploadDirectory = path.resolve(__dirname, '../../uploads/submissions');
const adminRoles = ['admin_pka', 'super_admin'];

function publicFilePath(filename) {
  return `/uploads/submissions/${filename}`;
}

function resolveSubmissionFile(fileUrl) {
  const prefix = '/uploads/submissions/';
  if (typeof fileUrl !== 'string' || !fileUrl.startsWith(prefix)) return null;
  const relativePath = fileUrl.slice(prefix.length).replace(/\//g, path.sep);
  if (!relativePath || path.isAbsolute(relativePath)) return null;
  const filePath = path.resolve(uploadDirectory, relativePath);
  const resolvedRelativePath = path.relative(uploadDirectory, filePath);
  if (
    !resolvedRelativePath
    || resolvedRelativePath.startsWith(`..${path.sep}`)
    || resolvedRelativePath === '..'
    || path.isAbsolute(resolvedRelativePath)
  ) return null;
  return filePath;
}

async function getCompetition(competitionId, transaction) {
  const competition = await Competition.findByPk(competitionId, {
    attributes: ['id', 'status', 'submission_deadline'],
    transaction,
    ...(transaction ? { lock: transaction.LOCK.UPDATE } : {})
  });
  if (!competition) throw new AppError('Kompetisi tidak ditemukan.', 404);
  if (competition.submission_deadline && new Date(competition.submission_deadline).getTime() < Date.now()) {
    throw new AppError('Batas pengumpulan karya telah terlewat.', 409);
  }
  return competition;
}

async function ensureParticipant(userId, competition, input, transaction) {
  if (input.team_id) {
    const team = await Team.findByPk(input.team_id, {
      transaction,
      lock: transaction.LOCK.UPDATE
    });
    if (!team || Number(team.competition_id) !== Number(competition.id)) {
      throw new AppError('Tim tidak terdaftar pada kompetisi ini.', 404);
    }
    const membership = await TeamMember.findOne({
      where: { team_id: team.id, user_id: userId, status: 'active' },
      transaction,
      lock: transaction.LOCK.UPDATE
    });
    if (!membership || Number(team.leader_id) !== Number(userId) || membership.role !== 'leader') {
      throw new AppError('Hanya ketua tim yang dapat mengelola submission tim.', 403);
    }
    if (team.status !== 'approved') {
      throw new AppError('Tim belum disetujui oleh Admin PKA.', 403);
    }
    return { team_id: team.id, user_id: null };
  }

  if (competition.status !== 'submission') {
    throw new AppError('Kompetisi belum memasuki tahap pengumpulan karya.', 409);
  }
  const registration = await Registration.findOne({
    where: {
      competition_id: competition.id,
      user_id: userId,
      participation_type: 'individual'
    },
    transaction,
    lock: transaction.LOCK.UPDATE
  });
  if (!registration || !['confirmed', 'participating'].includes(registration.status)) {
    throw new AppError('Pendaftaran kompetisi harus dikonfirmasi sebelum mengunggah karya.', 403);
  }
  return { team_id: null, user_id: userId };
}

function submissionInclude({ includeOwner = false, includeCompetition = true } = {}) {
  const include = [];
  if (includeCompetition) {
    include.push({
      model: Competition,
      as: 'competition',
      attributes: ['id', 'name', 'slug', 'status', 'submission_deadline']
    });
  }
  include.push({
    model: Team,
    as: 'team',
    attributes: ['id', 'name', 'team_code', 'status'],
    include: [{
      model: User,
      as: 'leader',
      attributes: ['id', 'name']
    }]
  });
  if (includeOwner) {
    include.push({
      model: User,
      as: 'user',
      attributes: ['id', 'name']
    });
  }
  include.push({
    model: SubmissionVersion,
    as: 'versions',
    separate: true,
    order: [['version', 'ASC']],
    include: [{ model: User, as: 'uploader', attributes: ['id', 'name'] }]
  });
  return include;
}

async function create(userId, input, file) {
  if (!file) throw new AppError('File karya wajib diunggah.', 422);
  try {
    return await sequelize.transaction(async (transaction) => {
      const competition = await getCompetition(input.competition_id, transaction);
      const participant = await ensureParticipant(userId, competition, input, transaction);
      const where = participant.team_id
        ? { competition_id: competition.id, team_id: participant.team_id }
        : { competition_id: competition.id, user_id: userId };
      const existing = await Submission.findOne({
        where,
        transaction,
        lock: transaction.LOCK.UPDATE
      });
      if (existing) throw new AppError('Submission untuk kompetisi ini sudah dibuat.', 409);

      const submission = await Submission.create({
        ...participant,
        competition_id: competition.id,
        title: input.title,
        description: input.description || null,
        status: 'draft',
        current_version: 1
      }, { transaction });
      await SubmissionVersion.create({
        submission_id: submission.id,
        version: 1,
        file_url: publicFilePath(file.filename),
        repository_url: input.repository_url || null,
        demo_url: input.demo_url || null,
        video_url: input.video_url || null,
        notes: null,
        uploaded_by: userId
      }, { transaction });
      return Submission.findByPk(submission.id, {
        include: submissionInclude(),
        transaction
      });
    });
  } catch (error) {
    if (error instanceof UniqueConstraintError) {
      throw new AppError('Submission untuk kompetisi ini sudah dibuat.', 409);
    }
    throw error;
  }
}

async function update(userId, id, input, file) {
  if (!file) throw new AppError('File karya wajib diunggah untuk membuat versi baru.', 422);
  return sequelize.transaction(async (transaction) => {
    const submission = await Submission.findByPk(id, {
      transaction,
      lock: transaction.LOCK.UPDATE
    });
    if (!submission) throw new AppError('Submission tidak ditemukan.', 404);
    const competition = await getCompetition(submission.competition_id, transaction);
    await ensureParticipant(userId, competition, { team_id: submission.team_id }, transaction);

    const version = Number(submission.current_version || 0) + 1;
    await submission.update({
      title: input.title,
      description: input.description || null,
      current_version: version,
      ...(submission.status === 'revision' ? { status: 'submitted' } : {})
    }, { transaction });
    await SubmissionVersion.create({
      submission_id: submission.id,
      version,
      file_url: publicFilePath(file.filename),
      repository_url: input.repository_url || null,
      demo_url: input.demo_url || null,
      video_url: input.video_url || null,
      notes: null,
      uploaded_by: userId
    }, { transaction });
    return Submission.findByPk(submission.id, {
      include: submissionInclude(),
      transaction
    });
  });
}

async function listMine(userId) {
  const memberships = await TeamMember.findAll({
    where: { user_id: userId, status: 'active' },
    attributes: ['team_id']
  });
  const teamIds = memberships.map(({ team_id: teamId }) => teamId);
  const clauses = [{ user_id: userId }];
  if (teamIds.length) clauses.push({ team_id: { [Op.in]: teamIds } });
  return Submission.findAll({
    where: { [Op.or]: clauses },
    include: submissionInclude(),
    order: [['updated_at', 'DESC']]
  });
}

async function listAll() {
  return Submission.findAll({
    include: submissionInclude({ includeOwner: true }),
    order: [['updated_at', 'DESC']]
  });
}

async function updateStatus(id, status, revisionNote) {
  return sequelize.transaction(async (transaction) => {
    const submission = await Submission.findByPk(id, {
      transaction,
      lock: transaction.LOCK.UPDATE
    });
    if (!submission) throw new AppError('Submission tidak ditemukan.', 404);
    if (status === 'revision') {
      const latestVersion = await SubmissionVersion.findOne({
        where: { submission_id: id },
        order: [['version', 'DESC']],
        transaction,
        lock: transaction.LOCK.UPDATE
      });
      if (!latestVersion) throw new AppError('Submission belum memiliki versi yang dapat direvisi.', 409);
      await latestVersion.update({ notes: revisionNote }, { transaction });
    }
    await submission.update({ status }, { transaction });
    return Submission.findByPk(id, { include: submissionInclude(), transaction });
  });
}

async function getVersionFile(id, version, user) {
  const submission = await Submission.findByPk(id, {
    attributes: ['id', 'team_id', 'user_id']
  });
  if (!submission) throw new AppError('Submission tidak ditemukan.', 404);

  if (!adminRoles.includes(user.role)) {
    if (Number(submission.user_id) !== Number(user.id)) {
      const membership = submission.team_id
        ? await TeamMember.findOne({
          where: { team_id: submission.team_id, user_id: user.id, status: 'active' }
        })
        : null;
      if (!membership) throw new AppError('Submission tidak ditemukan.', 404);
    }
  }

  const submissionVersion = await SubmissionVersion.findOne({
    where: { submission_id: id, version },
    attributes: ['file_url']
  });
  const filePath = resolveSubmissionFile(submissionVersion?.file_url);
  if (!filePath || !fs.existsSync(filePath)) throw new AppError('File submission tidak ditemukan.', 404);
  return { filePath, extension: path.extname(filePath).toLowerCase() };
}

module.exports = { create, getVersionFile, listAll, listMine, update, updateStatus };

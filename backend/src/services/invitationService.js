const crypto = require('crypto');
const { Op } = require('sequelize');
const {
  Competition,
  Student,
  Team,
  TeamInvitation,
  TeamMember,
  User,
  sequelize
} = require('../models');
const AppError = require('../utils/appError');
const notificationService = require('./notificationService');

const invitationLifetimeMs = 7 * 24 * 60 * 60 * 1000;
const teamStatusesOpenForInvites = ['draft', 'pending_approval'];

function serializeInvitation(invitation) {
  const result = invitation.toJSON ? invitation.toJSON() : { ...invitation };
  delete result.token;
  return result;
}

async function findInvitee(input) {
  let invitee;
  if (input.email) {
    invitee = await User.findOne({ where: { email: input.email } });
  } else {
    const student = await Student.findOne({ where: { nim: input.nim } });
    if (student) invitee = await User.findByPk(student.user_id);
  }
  if (!invitee || invitee.role !== 'mahasiswa') {
    throw new AppError('Mahasiswa dengan NIM atau email tersebut tidak ditemukan.', 404);
  }
  return invitee;
}

async function invite(teamId, inviterId, input) {
  const invitee = await findInvitee(input);
  if (Number(invitee.id) === Number(inviterId)) {
    throw new AppError('Ketua tim tidak dapat mengundang dirinya sendiri.', 422);
  }

  return sequelize.transaction(async (transaction) => {
    const team = await Team.findByPk(teamId, {
      transaction,
      lock: transaction.LOCK.UPDATE
    });
    if (!team) throw new AppError('Tim tidak ditemukan.', 404);
    if (Number(team.leader_id) !== Number(inviterId)) {
      throw new AppError('Hanya ketua tim yang dapat mengundang anggota.', 403);
    }
    if (!teamStatusesOpenForInvites.includes(team.status)) {
      throw new AppError('Undangan tidak dapat dikirim untuk tim yang sudah diproses.', 409);
    }

    const existing = await TeamInvitation.findOne({
      where: { team_id: teamId, invitee_id: invitee.id },
      transaction,
      lock: transaction.LOCK.UPDATE
    });
    if (existing?.status === 'accepted') {
      throw new AppError('Mahasiswa tersebut sudah menjadi anggota tim.', 409);
    }
    if (existing?.status === 'pending' && new Date(existing.expired_at).getTime() > Date.now()) {
      throw new AppError('Undangan untuk mahasiswa tersebut masih aktif.', 409);
    }

    const members = await TeamMember.findAll({
      where: { team_id: teamId, status: 'active' },
      transaction,
      lock: transaction.LOCK.UPDATE
    });
    const pendingInvitations = await TeamInvitation.findAll({
      where: {
        team_id: teamId,
        status: 'pending',
        expired_at: { [Op.gt]: new Date() },
        ...(existing ? { id: { [Op.ne]: existing.id } } : {})
      },
      transaction,
      lock: transaction.LOCK.UPDATE
    });
    if (members.length + pendingInvitations.length >= 4) {
      throw new AppError('Tim maksimal terdiri dari 4 orang termasuk ketua.', 409);
    }

    const values = {
      inviter_id: inviterId,
      invitee_id: invitee.id,
      invitee_email: invitee.email,
      token: crypto.randomBytes(32).toString('hex'),
      status: 'pending',
      expired_at: new Date(Date.now() + invitationLifetimeMs),
      responded_at: null
    };
    const invitation = existing
      ? await existing.update(values, { transaction })
      : await TeamInvitation.create({ team_id: teamId, ...values }, { transaction });
    await notificationService.createNotification(
      invitee.id,
      'Undangan tim',
      `Anda diundang ke tim ${team.name}.`,
      'team_invitation',
      { team_id: team.id, link: '/student/invitations' },
      transaction
    );
    return serializeInvitation(invitation);
  });
}

async function listMine(inviteeId) {
  const now = new Date();
  await TeamInvitation.update({
    status: 'expired',
    responded_at: now
  }, {
    where: {
      invitee_id: inviteeId,
      status: 'pending',
      expired_at: { [Op.lte]: now }
    }
  });

  const invitations = await TeamInvitation.findAll({
    where: { invitee_id: inviteeId },
    include: [
      {
        model: Team,
        as: 'team',
        include: [
          { model: Competition, as: 'competition', attributes: ['id', 'name', 'slug'] },
          { model: User, as: 'leader', attributes: ['id', 'name'] }
        ]
      },
      { model: User, as: 'inviter', attributes: ['id', 'name'] }
    ],
    order: [['created_at', 'DESC']]
  });
  return invitations.map(serializeInvitation);
}

async function listAll() {
  const invitations = await TeamInvitation.findAll({
    include: [
      {
        model: Team,
        as: 'team',
        include: [{ model: Competition, as: 'competition', attributes: ['id', 'name'] }]
      },
      { model: User, as: 'inviter', attributes: ['id', 'name', 'email'] },
      { model: User, as: 'invitee', attributes: ['id', 'name', 'email'] }
    ],
    order: [['created_at', 'DESC']]
  });
  return invitations.map(serializeInvitation);
}

async function respond(invitationId, userId, decision) {
  const snapshot = await TeamInvitation.findByPk(invitationId, {
    attributes: ['id', 'team_id', 'invitee_id']
  });
  if (!snapshot) throw new AppError('Undangan tidak ditemukan.', 404);
  if (Number(snapshot.invitee_id) !== Number(userId)) {
    throw new AppError('Anda tidak memiliki izin untuk merespons undangan ini.', 403);
  }

  const result = await sequelize.transaction(async (transaction) => {
    const now = new Date();
    let team = null;
    if (decision === 'accepted') {
      const user = await User.findByPk(userId, {
        transaction,
        lock: transaction.LOCK.UPDATE
      });
      if (!user || user.role !== 'mahasiswa') {
        throw new AppError('Akun mahasiswa tidak ditemukan.', 404);
      }
      team = await Team.findByPk(snapshot.team_id, {
        transaction,
        lock: transaction.LOCK.UPDATE
      });
    }

    const invitation = await TeamInvitation.findByPk(invitationId, {
      transaction,
      lock: transaction.LOCK.UPDATE
    });
    if (!invitation) throw new AppError('Undangan tidak ditemukan.', 404);
    if (Number(invitation.invitee_id) !== Number(userId)) {
      throw new AppError('Anda tidak memiliki izin untuk merespons undangan ini.', 403);
    }
    if (invitation.status !== 'pending') {
      throw new AppError('Undangan ini sudah tidak aktif.', 409);
    }
    if (new Date(invitation.expired_at).getTime() <= now.getTime()) {
      await invitation.update({ status: 'expired', responded_at: now }, { transaction });
      return { expired: true };
    }

    if (decision === 'accepted') {
      if (!team || !teamStatusesOpenForInvites.includes(team.status)) {
        throw new AppError('Tim ini sudah tidak menerima anggota.', 409);
      }

      const existingMembership = await TeamMember.findOne({
        where: { user_id: userId, status: 'active' },
        include: [{
          model: Team,
          as: 'team',
          where: { competition_id: team.competition_id },
          required: true
        }],
        transaction,
        lock: transaction.LOCK.UPDATE
      });
      if (existingMembership) {
        throw new AppError('Anda sudah menjadi anggota tim untuk kompetisi ini.', 409);
      }

      const members = await TeamMember.findAll({
        where: { team_id: team.id, status: 'active' },
        transaction,
        lock: transaction.LOCK.UPDATE
      });
      if (members.length >= 4) {
        throw new AppError('Tim telah mencapai batas maksimal 4 orang.', 409);
      }

      await TeamMember.create({
        team_id: team.id,
        user_id: userId,
        role: 'member',
        status: 'active',
        joined_at: now
      }, { transaction });
    }

    await invitation.update({
      status: decision,
      responded_at: now
    }, { transaction });
    return serializeInvitation(invitation);
  });

  if (result.expired) throw new AppError('Undangan telah kedaluwarsa.', 410);
  return result;
}

module.exports = { invite, listAll, listMine, respond };

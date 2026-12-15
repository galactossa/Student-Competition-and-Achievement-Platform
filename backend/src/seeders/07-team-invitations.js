'use strict';

const { randomUUID } = require('crypto');
const { Op } = require('sequelize');
const {
  Team,
  TeamInvitation,
  daysFromBase,
  ensure,
  getStudentUsers
} = require('../seed-data-helpers');

const invitations = [
  { team: 'TEAM-IF-2026-001', inviter: 0, invitee: 4, status: 'pending' },
  { team: 'TEAM-IF-2026-001', inviter: 0, invitee: 5, status: 'pending' },
  { team: 'TEAM-IF-2026-002', inviter: 3, invitee: 8, status: 'pending' },
  { team: 'TEAM-IF-2026-003', inviter: 6, invitee: 7, status: 'accepted' },
  { team: 'TEAM-IF-2026-004', inviter: 9, invitee: 10, status: 'rejected' }
];

module.exports = {
  async up() {
    const students = await getStudentUsers();
    for (const [index, invitation] of invitations.entries()) {
      const team = await Team.findOne({ where: { team_code: invitation.team } });
      if (!team) {
        throw new Error(`Required seeded team not found: ${invitation.team}`);
      }
      const inviter = students[invitation.inviter];
      const invitee = students[invitation.invitee];
      await ensure(TeamInvitation, { team_id: team.id, invitee_id: invitee.id }, {
        inviter_id: inviter.id,
        invitee_email: invitee.email,
        token: randomUUID(),
        status: invitation.status,
        expired_at: daysFromBase(14 + index),
        responded_at: invitation.status === 'pending' ? null : daysFromBase(-1)
      });
    }
  },

  async down() {
    const students = await getStudentUsers();
    const seededInvitations = await Promise.all(invitations.map(async (invitation) => {
      const team = await Team.findOne({ where: { team_code: invitation.team } });
      const invitee = students[invitation.invitee];
      return team && invitee ? { team_id: team.id, invitee_id: invitee.id } : null;
    }));
    const where = seededInvitations.filter(Boolean);
    if (where.length) await TeamInvitation.destroy({ where: { [Op.or]: where } });
  }
};

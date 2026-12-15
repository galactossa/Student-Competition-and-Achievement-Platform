const { Competition, MentorAssignment, Team, User } = require('../models');
const AppError = require('../utils/appError');

async function getProfile(userId) {
  const user = await User.findByPk(userId, {
    attributes: ['id', 'name', 'email', 'nidn', 'nip', 'program_studi', 'jabatan'],
    include: [{
      model: MentorAssignment,
      as: 'mentorAssignments',
      attributes: ['id', 'assigned_at'],
      include: [{
        model: Team,
        as: 'team',
        attributes: ['id', 'name', 'team_code', 'status'],
        include: [{ model: Competition, as: 'competition', attributes: ['id', 'name'] }]
      }]
    }]
  });
  if (!user) throw new AppError('Profil pembina tidak ditemukan.', 404);
  const profile = user.toJSON();
  return {
    ...profile,
    teams: (profile.mentorAssignments || [])
      .map(({ team }) => team)
      .filter(Boolean)
  };
}

module.exports = { getProfile };

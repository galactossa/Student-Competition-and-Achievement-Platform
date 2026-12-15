const { Op } = require('sequelize');
const {
  Achievement,
  Competition,
  Registration,
  Student,
  Team,
  TeamMember
} = require('../models');
const { closeExpiredRegistrations } = require('./competitionService');

const activeCompetitionStatuses = [
  'published',
  'registration_open',
  'registration_closed',
  'submission',
  'competition'
];

async function getStudentDashboard(userId) {
  const [competitionCount, activeTeamCount, verifiedAchievementCount, registrations] = await Promise.all([
    Registration.count({
      where: { user_id: userId },
      distinct: true,
      col: 'competition_id'
    }),
    TeamMember.count({
      where: { user_id: userId, status: 'active' },
      include: [{
        model: Team,
        as: 'team',
        where: { status: 'approved' },
        required: true
      }]
    }),
    Achievement.count({ where: { user_id: userId, status: 'verified' } }),
    Registration.findAll({
      where: { user_id: userId },
      attributes: ['competition_id'],
      include: [{
        model: Competition,
        as: 'competition',
        attributes: ['id', 'name', 'registration_deadline', 'submission_deadline']
      }]
    })
  ]);

  const now = Date.now();
  const upcomingDeadlines = registrations.flatMap((registration) => {
    const competition = registration.competition;
    if (!competition) return [];
    return [
      ['registration', competition.registration_deadline],
      ['submission', competition.submission_deadline]
    ].filter(([, deadline]) => deadline && new Date(deadline).getTime() >= now)
      .map(([type, deadline]) => ({
        competition_id: competition.id,
        competition_name: competition.name,
        type,
        deadline
      }));
  }).sort((left, right) => new Date(left.deadline) - new Date(right.deadline))
    .slice(0, 5);

  return {
    total_competitions: competitionCount,
    active_teams: activeTeamCount,
    verified_achievements: verifiedAchievementCount,
    upcoming_deadline: upcomingDeadlines[0] || null,
    upcoming_deadlines: upcomingDeadlines
  };
}

async function getAdminDashboard() {
  await closeExpiredRegistrations();
  const [
    totalStudents,
    activeCompetitions,
    verifiedAchievements,
    verifiedNationalAchievements,
    verifiedInternationalAchievements
  ] = await Promise.all([
    Student.count(),
    Competition.count({ where: { status: { [Op.in]: activeCompetitionStatuses } } }),
    Achievement.count({ where: { status: 'verified' } }),
    Achievement.count({ where: { status: 'verified', level: 'Nasional' } }),
    Achievement.count({ where: { status: 'verified', level: 'Internasional' } })
  ]);

  return {
    total_students: totalStudents,
    active_competitions: activeCompetitions,
    verified_achievements: verifiedAchievements,
    verified_national_achievements: verifiedNationalAchievements,
    verified_international_achievements: verifiedInternationalAchievements
  };
}

async function getReadonlyDashboard() {
  return getAdminDashboard();
}

module.exports = { getAdminDashboard, getReadonlyDashboard, getStudentDashboard };

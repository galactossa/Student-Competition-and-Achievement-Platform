const { Op, UniqueConstraintError } = require('sequelize');
const {
  Competition,
  MentorAssignment,
  MentorNote,
  Submission,
  Team,
  TeamMember,
  User,
  sequelize
} = require('../models');
const AppError = require('../utils/appError');

const mentorRoles = ['verifier', 'admin_pka', 'super_admin', 'pembina'];
const adminRoles = ['admin_pka', 'super_admin'];
const teamDetailsInclude = [
  { model: Competition, as: 'competition', attributes: ['id', 'name', 'slug'] },
  { model: User, as: 'leader', attributes: ['id', 'name', 'email'] },
  {
    model: User,
    as: 'members',
    attributes: ['id', 'name', 'email'],
    through: { attributes: ['role', 'status', 'joined_at'], where: { status: 'active' } }
  },
  {
    model: Submission,
    as: 'submissions',
    attributes: ['id', 'title', 'status', 'current_version', 'updated_at']
  }
];

function isAdmin(role) {
  return adminRoles.includes(role);
}

async function listPendingTeams() {
  const assignments = await MentorAssignment.findAll({ attributes: ['team_id'] });
  const assignedTeamIds = assignments.map(({ team_id: teamId }) => teamId);
  return Team.findAll({
    where: assignedTeamIds.length ? { id: { [Op.notIn]: assignedTeamIds } } : undefined,
    include: teamDetailsInclude,
    order: [['created_at', 'DESC']]
  });
}

async function listAssignments() {
  return MentorAssignment.findAll({
    include: [
      { model: User, as: 'mentor', attributes: ['id', 'name', 'email', 'role'] },
      { model: User, as: 'assigner', attributes: ['id', 'name'] },
      { model: Team, as: 'team', include: teamDetailsInclude }
    ],
    order: [['assigned_at', 'DESC']]
  });
}

async function listMentors() {
  return User.findAll({
    where: { role: { [Op.in]: mentorRoles }, isActive: true },
    attributes: ['id', 'name', 'email', 'role'],
    order: [['name', 'ASC']]
  });
}

async function assign(teamId, input, adminId) {
  try {
    return await sequelize.transaction(async (transaction) => {
      const team = await Team.findByPk(teamId, {
        transaction,
        lock: transaction.LOCK.UPDATE
      });
      if (!team) throw new AppError('Tim tidak ditemukan.', 404);

      const mentor = await User.findByPk(input.mentor_id, {
        attributes: ['id', 'name', 'email', 'role', 'isActive'],
        transaction,
        lock: transaction.LOCK.UPDATE
      });
      if (!mentor || !mentor.isActive || !mentorRoles.includes(mentor.role)) {
        throw new AppError('Pengguna tersebut tidak dapat ditugaskan sebagai mentor.', 422);
      }

      const existing = await MentorAssignment.findOne({
        where: { team_id: team.id },
        transaction,
        lock: transaction.LOCK.UPDATE
      });
      if (existing) throw new AppError('Tim ini sudah memiliki mentor.', 409);

      return MentorAssignment.create({
        team_id: team.id,
        mentor_id: mentor.id,
        assigned_by: adminId,
        notes: input.notes || null
      }, { transaction });
    });
  } catch (error) {
    if (error instanceof UniqueConstraintError) {
      throw new AppError('Tim ini sudah memiliki mentor.', 409);
    }
    throw error;
  }
}

async function removeAssignment(id) {
  return sequelize.transaction(async (transaction) => {
    const assignment = await MentorAssignment.findByPk(id, {
      transaction,
      lock: transaction.LOCK.UPDATE
    });
    if (!assignment) throw new AppError('Penugasan mentor tidak ditemukan.', 404);
    await assignment.destroy({ transaction });
  });
}

async function listForMentor(mentorId) {
  return MentorAssignment.findAll({
    where: { mentor_id: mentorId },
    include: [{
      model: Team,
      as: 'team',
      include: [
        ...teamDetailsInclude,
        {
          model: MentorAssignment,
          as: 'mentorAssignments',
          include: [{
            model: MentorNote,
            as: 'mentorNotes',
            include: [{ model: User, as: 'author', attributes: ['id', 'name', 'role'] }]
          }]
        }
      ]
    }],
    order: [['assigned_at', 'DESC']]
  });
}

async function findAssignmentForUser(teamId, user) {
  const assignment = await MentorAssignment.findOne({
    where: { team_id: teamId },
    include: [{
      model: Team,
      as: 'team',
      attributes: ['id', 'name', 'team_code']
    }]
  });
  if (!assignment) throw new AppError('Tim ini belum memiliki penugasan mentor.', 404);
  if (Number(assignment.mentor_id) !== Number(user.id) && !isAdmin(user.role)) {
    throw new AppError('Anda tidak memiliki akses ke catatan tim ini.', 403);
  }
  return assignment;
}

async function listNotes(teamId, user) {
  const assignment = await findAssignmentForUser(teamId, user);
  return MentorNote.findAll({
    where: { mentor_assignment_id: assignment.id },
    include: [{ model: User, as: 'author', attributes: ['id', 'name', 'role'] }],
    order: [['created_at', 'DESC']]
  });
}

async function createNote(teamId, user, input) {
  const assignment = await findAssignmentForUser(teamId, user);
  return MentorNote.create({
    mentor_assignment_id: assignment.id,
    author_id: user.id,
    content: input.content,
    type: input.type
  });
}

module.exports = {
  mentorRoles,
  listPendingTeams,
  listAssignments,
  listMentors,
  assign,
  removeAssignment,
  listForMentor,
  listNotes,
  createNote
};

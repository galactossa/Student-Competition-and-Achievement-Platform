const { UniqueConstraintError } = require('sequelize');
const { Competition, Registration, Student, User } = require('../models');
const AppError = require('../utils/appError');

const registrationOpenStatuses = ['published', 'registration_open'];

async function create(userId, input) {
  const competition = await Competition.findByPk(input.competition_id, {
    attributes: ['id', 'status', 'registration_deadline']
  });
  if (!competition) throw new AppError('Kompetisi tidak ditemukan.', 404);
  if (!registrationOpenStatuses.includes(competition.status)) {
    throw new AppError('Pendaftaran kompetisi sedang ditutup.', 409);
  }
  if (
    competition.registration_deadline &&
    new Date(competition.registration_deadline).getTime() < Date.now()
  ) {
    throw new AppError('Batas pendaftaran kompetisi telah terlewat.', 409);
  }

  const existing = await Registration.findOne({
    where: { competition_id: input.competition_id, user_id: userId }
  });
  if (existing) throw new AppError('Anda sudah terdaftar pada kompetisi ini.', 409);

  try {
    return await Registration.create({
      competition_id: input.competition_id,
      user_id: userId,
      participation_type: 'individual',
      team_id: null,
      status: 'registered',
      registered_at: new Date()
    });
  } catch (error) {
    if (error instanceof UniqueConstraintError) {
      throw new AppError('Anda sudah terdaftar pada kompetisi ini.', 409);
    }
    throw error;
  }
}

async function listMine(userId) {
  return Registration.findAll({
    where: { user_id: userId },
    include: [{
      model: Competition,
      as: 'competition',
      attributes: [
        'id',
        'name',
        'slug',
        'poster_url',
        'start_date',
        'end_date',
        'status',
        'submission_deadline'
      ]
    }],
    order: [['registered_at', 'DESC'], ['created_at', 'DESC']]
  });
}

async function listAll() {
  return Registration.findAll({
    include: [
      {
        model: Competition,
        as: 'competition',
        attributes: ['id', 'name', 'slug']
      },
      {
        model: User,
        as: 'user',
        attributes: ['id', 'name', 'email'],
        include: [{
          model: Student,
          as: 'student',
          attributes: ['nim', 'program_studi']
        }]
      }
    ],
    order: [['registered_at', 'DESC'], ['created_at', 'DESC']]
  });
}

async function updateStatus(id, status) {
  const registration = await Registration.findByPk(id);
  if (!registration) throw new AppError('Pendaftaran tidak ditemukan.', 404);
  await registration.update({ status });
  return registration;
}

module.exports = { create, listAll, listMine, updateStatus };

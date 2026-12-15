const { Op, UniqueConstraintError } = require('sequelize');
const {
  Competition,
  Registration,
  UserCalendarEvent,
  sequelize
} = require('../models');
const AppError = require('../utils/appError');

const publicCompetitionStatuses = [
  'published',
  'registration_open',
  'registration_closed',
  'submission',
  'competition',
  'result_announced',
  'completed'
];
const registrationStatuses = ['registered', 'confirmed', 'participating', 'completed'];
const competitionAttributes = [
  'id',
  'name',
  'slug',
  'status',
  'registration_deadline',
  'submission_deadline',
  'result_date'
];
const eventDefinitions = [
  ['registration', 'registration_deadline', 'Deadline pendaftaran'],
  ['submission', 'submission_deadline', 'Deadline pengumpulan'],
  ['result', 'result_date', 'Pengumuman hasil']
];

function hasDateCondition() {
  return {
    [Op.or]: [
      { registration_deadline: { [Op.ne]: null } },
      { submission_deadline: { [Op.ne]: null } },
      { result_date: { [Op.ne]: null } }
    ]
  };
}

async function findPublicCompetitions() {
  return Competition.findAll({
    where: {
      status: { [Op.in]: publicCompetitionStatuses },
      ...hasDateCondition()
    },
    attributes: competitionAttributes,
    order: [['registration_deadline', 'ASC'], ['name', 'ASC']]
  });
}

async function getCompetitions(userId) {
  const [competitions, registrations, savedEvents] = await Promise.all([
    findPublicCompetitions(),
    Registration.findAll({
      where: { user_id: userId, status: { [Op.in]: registrationStatuses } },
      attributes: ['competition_id']
    }),
    UserCalendarEvent.findAll({
      where: { user_id: userId },
      attributes: ['competition_id', 'event_type']
    })
  ]);
  const registeredIds = new Set(registrations.map(({ competition_id: id }) => Number(id)));
  const savedByCompetition = new Map();
  savedEvents.forEach(({ competition_id: id, event_type: eventType }) => {
    const key = Number(id);
    if (!savedByCompetition.has(key)) savedByCompetition.set(key, []);
    savedByCompetition.get(key).push(eventType);
  });
  return competitions.map((competition) => {
    const item = competition.toJSON ? competition.toJSON() : { ...competition };
    const savedTypes = savedByCompetition.get(Number(item.id)) || [];
    return {
      ...item,
      saved_event_types: savedTypes,
      is_added: registeredIds.has(Number(item.id)) || savedTypes.length > 0
    };
  });
}

function eventKey(competitionId, eventType) {
  return `${Number(competitionId)}:${eventType}`;
}

function mapDeadlineEvent(competition, [eventType, field, titlePrefix]) {
  if (!competition[field]) return null;
  return {
    id: `deadline-${competition.id}-${eventType}`,
    competition_id: competition.id,
    competition: {
      id: competition.id,
      name: competition.name,
      slug: competition.slug
    },
    event_type: eventType,
    title: `${titlePrefix}: ${competition.name}`,
    event_date: competition[field],
    notes: null,
    is_auto: true
  };
}

async function getUserEvents(userId) {
  const [registrations, savedEvents] = await Promise.all([
    Registration.findAll({
      where: { user_id: userId, status: { [Op.in]: registrationStatuses } },
      attributes: ['competition_id'],
      include: [{
        model: Competition,
        as: 'competition',
        attributes: competitionAttributes,
        where: { status: { [Op.in]: publicCompetitionStatuses } },
        required: true
      }]
    }),
    UserCalendarEvent.findAll({
      where: { user_id: userId },
      include: [{
        model: Competition,
        as: 'competition',
        attributes: ['id', 'name', 'slug']
      }],
      order: [['event_date', 'ASC']]
    })
  ]);
  const savedKeys = new Set(savedEvents.map((event) => (
    eventKey(event.competition_id, event.event_type)
  )));
  const automaticEvents = new Map();
  registrations.forEach((registration) => {
    const competition = registration.competition;
    eventDefinitions.forEach((definition) => {
      const event = mapDeadlineEvent(competition, definition);
      if (event && !savedKeys.has(eventKey(event.competition_id, event.event_type))) {
        automaticEvents.set(eventKey(event.competition_id, event.event_type), event);
      }
    });
  });
  const personalEvents = savedEvents.map((event) => ({
    ...(event.toJSON ? event.toJSON() : { ...event }),
    is_auto: false
  }));
  return [...automaticEvents.values(), ...personalEvents].sort(
    (left, right) => new Date(left.event_date).getTime() - new Date(right.event_date).getTime()
  );
}

async function createEvent(userId, input) {
  try {
    return await sequelize.transaction(async (transaction) => {
      const competition = await Competition.findByPk(input.competition_id, {
        attributes: competitionAttributes,
        transaction,
        lock: transaction.LOCK.UPDATE
      });
      if (!competition || competition.status === 'draft') {
        throw new AppError('Kompetisi tidak ditemukan.', 404);
      }

      const duplicate = await UserCalendarEvent.findOne({
        where: {
          user_id: userId,
          competition_id: competition.id,
          event_type: input.event_type
        },
        transaction,
        lock: transaction.LOCK.UPDATE
      });
      if (duplicate) throw new AppError('Event kompetisi ini sudah ada di kalender Anda.', 409);

      if (input.event_type !== 'custom') {
        const registration = await Registration.findOne({
          where: {
            user_id: userId,
            competition_id: competition.id,
            status: { [Op.in]: registrationStatuses }
          },
          transaction,
          lock: transaction.LOCK.UPDATE
        });
        const dateField = eventDefinitions.find(([type]) => type === input.event_type)?.[1];
        if (registration && dateField && competition[dateField]) {
          throw new AppError('Deadline ini sudah otomatis tercatat dari pendaftaran kompetisi Anda.', 409);
        }
      }

      return UserCalendarEvent.create({
        user_id: userId,
        competition_id: competition.id,
        event_type: input.event_type,
        title: input.title,
        event_date: input.event_date,
        notes: input.notes || null
      }, { transaction });
    });
  } catch (error) {
    if (error instanceof UniqueConstraintError) {
      throw new AppError('Event kompetisi ini sudah ada di kalender Anda.', 409);
    }
    throw error;
  }
}

async function removeEvent(id, userId) {
  const event = await UserCalendarEvent.findOne({
    where: { id, user_id: userId }
  });
  if (!event) throw new AppError('Event kalender tidak ditemukan.', 404);
  await event.destroy();
}

module.exports = {
  createEvent,
  findPublicCompetitions,
  getCompetitions,
  getUserEvents,
  removeEvent
};

process.env.JWT_SECRET = 'calendar-test-access-secret-long-enough';
process.env.JWT_REFRESH_SECRET = 'calendar-test-refresh-secret-long-enough';
process.env.NODE_ENV = 'test';

const jwt = require('jsonwebtoken');
const request = require('supertest');
const app = require('../src/app');
const models = require('../src/models');

const transaction = { LOCK: { UPDATE: 'UPDATE' } };
const userId = '72';
const competitionId = 18;

function authorized(role = 'mahasiswa', id = userId) {
  const token = jwt.sign({
    sub: String(id),
    role,
    email: 'calendar-user@scap.test',
    type: 'access',
    sid: 'calendar-test-session'
  }, process.env.JWT_SECRET);
  return { Authorization: `Bearer ${token}` };
}

function mockTransaction() {
  jest.spyOn(models.sequelize, 'transaction').mockImplementation((callback) => callback(transaction));
}

function competition(overrides = {}) {
  return {
    id: competitionId,
    name: 'Kompetisi Nasional',
    slug: 'kompetisi-nasional',
    status: 'registration_open',
    registration_deadline: '2027-01-10T10:00:00.000Z',
    submission_deadline: '2027-01-15T10:00:00.000Z',
    result_date: '2027-02-01',
    ...overrides
  };
}

describe('Competition calendar API', () => {
  afterEach(() => jest.restoreAllMocks());

  test('combines followed competition deadlines with personal events without duplicates', async () => {
    jest.spyOn(models.Registration, 'findAll').mockResolvedValue([
      { competition_id: competitionId, competition: competition() },
      { competition_id: competitionId, competition: competition() }
    ]);
    jest.spyOn(models.UserCalendarEvent, 'findAll').mockResolvedValue([{
      id: 5,
      user_id: userId,
      competition_id: competitionId,
      event_type: 'registration',
      title: 'Deadline pendaftaran pilihan',
      event_date: '2027-01-09T10:00:00.000Z',
      notes: 'Persiapkan dokumen',
      competition: { id: competitionId, name: 'Kompetisi Nasional', slug: 'kompetisi-nasional' }
    }]);

    const response = await request(app).get('/api/calendar/events').set(authorized());

    expect(response.status).toBe(200);
    expect(response.body.data).toHaveLength(3);
    expect(response.body.data.map(({ event_type: type }) => type)).toEqual([
      'registration',
      'submission',
      'result'
    ]);
    expect(response.body.data[0]).toMatchObject({
      id: 5,
      title: 'Deadline pendaftaran pilihan',
      is_auto: false,
      competition: { name: 'Kompetisi Nasional' }
    });
    expect(response.body.data.filter(({ event_type: type }) => type === 'registration')).toHaveLength(1);
  });

  test('shows public competitions with whether the student has added or joined them', async () => {
    jest.spyOn(models.Competition, 'findAll').mockResolvedValue([
      competition(),
      competition({ id: 19, name: 'Kompetisi Lain', slug: 'kompetisi-lain' })
    ]);
    jest.spyOn(models.Registration, 'findAll').mockResolvedValue([{ competition_id: competitionId }]);
    jest.spyOn(models.UserCalendarEvent, 'findAll').mockResolvedValue([
      { competition_id: 19, event_type: 'custom' }
    ]);

    const response = await request(app).get('/api/calendar/competitions').set(authorized());

    expect(response.status).toBe(200);
    expect(response.body.data.map(({ is_added: isAdded }) => isAdded)).toEqual([true, true]);
    expect(response.body.data[1].saved_event_types).toEqual(['custom']);
  });

  test('creates a personal event and rejects a duplicate event type for that competition', async () => {
    mockTransaction();
    jest.spyOn(models.Competition, 'findByPk').mockResolvedValue(competition());
    jest.spyOn(models.UserCalendarEvent, 'findOne')
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce({ id: 6 });
    jest.spyOn(models.Registration, 'findOne').mockResolvedValue(null);
    jest.spyOn(models.UserCalendarEvent, 'create').mockImplementation(async (values) => ({
      id: 9,
      ...values
    }));

    const created = await request(app)
      .post('/api/calendar/events')
      .set(authorized())
      .send({
        competition_id: competitionId,
        event_type: 'custom',
        title: 'Persiapan final',
        event_date: '2027-01-12T12:00:00.000Z',
        notes: 'Cek ulang presentasi'
      });
    const duplicate = await request(app)
      .post('/api/calendar/events')
      .set(authorized())
      .send({
        competition_id: competitionId,
        event_type: 'custom',
        title: 'Persiapan final',
        event_date: '2027-01-12T12:00:00.000Z'
      });

    expect(created.status).toBe(201);
    expect(created.body.data).toMatchObject({
      user_id: userId,
      competition_id: competitionId,
      event_type: 'custom',
      title: 'Persiapan final'
    });
    expect(models.UserCalendarEvent.create).toHaveBeenCalledWith(expect.objectContaining({
      user_id: userId,
      competition_id: competitionId,
      event_type: 'custom'
    }), { transaction });
    expect(duplicate.status).toBe(409);
  });

  test('prevents a duplicate auto-generated deadline from being manually saved', async () => {
    mockTransaction();
    jest.spyOn(models.Competition, 'findByPk').mockResolvedValue(competition());
    jest.spyOn(models.UserCalendarEvent, 'findOne').mockResolvedValue(null);
    jest.spyOn(models.Registration, 'findOne').mockResolvedValue({ id: 3 });
    jest.spyOn(models.UserCalendarEvent, 'create');

    const response = await request(app)
      .post('/api/calendar/events')
      .set(authorized())
      .send({
        competition_id: competitionId,
        event_type: 'registration',
        title: 'Registration deadline',
        event_date: '2027-01-10T10:00:00.000Z'
      });

    expect(response.status).toBe(409);
    expect(models.UserCalendarEvent.create).not.toHaveBeenCalled();
  });

  test('only deletes events owned by the current student', async () => {
    const event = { destroy: jest.fn() };
    jest.spyOn(models.UserCalendarEvent, 'findOne')
      .mockResolvedValueOnce(event)
      .mockResolvedValueOnce(null);

    const removed = await request(app)
      .delete('/api/calendar/events/9')
      .set(authorized());
    const otherOwner = await request(app)
      .delete('/api/calendar/events/9')
      .set(authorized());

    expect(removed.status).toBe(200);
    expect(event.destroy).toHaveBeenCalledTimes(1);
    expect(models.UserCalendarEvent.findOne).toHaveBeenNthCalledWith(1, {
      where: { id: 9, user_id: userId }
    });
    expect(otherOwner.status).toBe(404);
  });

  test('exposes public competition deadlines without requiring login', async () => {
    jest.spyOn(models.Competition, 'findAll').mockResolvedValue([competition()]);

    const response = await request(app).get('/api/public/competitions/calendar');

    expect(response.status).toBe(200);
    expect(response.body.data[0]).toMatchObject({
      id: competitionId,
      registration_deadline: '2027-01-10T10:00:00.000Z',
      submission_deadline: '2027-01-15T10:00:00.000Z',
      result_date: '2027-02-01'
    });
  });

  test('restricts personal calendar endpoints to students', async () => {
    const response = await request(app)
      .get('/api/calendar/events')
      .set(authorized('admin_pka'));

    expect(response.status).toBe(403);
  });
});

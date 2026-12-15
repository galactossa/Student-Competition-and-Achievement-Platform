process.env.JWT_SECRET = 'registration-test-access-secret-long-enough';
process.env.JWT_REFRESH_SECRET = 'registration-test-refresh-secret-long-enough';
process.env.NODE_ENV = 'test';

const jwt = require('jsonwebtoken');
const request = require('supertest');
const { UniqueConstraintError } = require('sequelize');
const app = require('../src/app');
const models = require('../src/models');

function authorized(role = 'mahasiswa') {
  const token = jwt.sign({
    sub: '72',
    role,
    email: 'registration-user@scap.test',
    type: 'access',
    sid: 'registration-test-session'
  }, process.env.JWT_SECRET);
  return { Authorization: `Bearer ${token}` };
}

describe('Competition registration API', () => {
  beforeEach(() => {
    models.AuditLog.create = jest.fn(async (values) => ({ id: 1, ...values }));
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  test('creates an individual registration for the authenticated student', async () => {
    jest.spyOn(models.Competition, 'findByPk').mockResolvedValue({
      id: 8,
      status: 'registration_open',
      registration_deadline: new Date(Date.now() + 60_000)
    });
    jest.spyOn(models.Registration, 'findOne').mockResolvedValue(null);
    jest.spyOn(models.Registration, 'create').mockImplementation(async (values) => ({
      id: 25,
      ...values
    }));

    const response = await request(app)
      .post('/api/registrations')
      .set(authorized())
      .send({ competition_id: 8, participation_type: 'individual' });

    expect(response.status).toBe(201);
    expect(response.body.data).toMatchObject({
      id: 25,
      competition_id: 8,
      user_id: '72',
      participation_type: 'individual',
      status: 'registered'
    });
    expect(response.body.data.registered_at).toBeTruthy();
  });

  test('rejects duplicate and closed competition registrations', async () => {
    jest.spyOn(models.Competition, 'findByPk').mockResolvedValue({
      id: 8,
      status: 'published',
      registration_deadline: null
    });
    jest.spyOn(models.Registration, 'findOne').mockResolvedValue({ id: 25 });

    const duplicate = await request(app)
      .post('/api/registrations')
      .set(authorized())
      .send({ competition_id: 8, participation_type: 'individual' });

    models.Competition.findByPk.mockResolvedValue({
      id: 8,
      status: 'registration_closed',
      registration_deadline: null
    });
    const closed = await request(app)
      .post('/api/registrations')
      .set(authorized())
      .send({ competition_id: 8, participation_type: 'individual' });

    expect(duplicate.status).toBe(409);
    expect(duplicate.body.message).toMatch(/sudah terdaftar/i);
    expect(closed.status).toBe(409);
    expect(closed.body.message).toMatch(/ditutup/i);
    expect(models.Registration.findOne).toHaveBeenCalledTimes(1);
  });

  test('rejects expired deadlines and non-individual payloads', async () => {
    jest.spyOn(models.Competition, 'findByPk').mockResolvedValue({
      id: 8,
      status: 'registration_open',
      registration_deadline: new Date(Date.now() - 60_000)
    });
    const expired = await request(app)
      .post('/api/registrations')
      .set(authorized())
      .send({ competition_id: 8, participation_type: 'individual' });
    const teamPayload = await request(app)
      .post('/api/registrations')
      .set(authorized())
      .send({ competition_id: 8, participation_type: 'team' });

    expect(expired.status).toBe(409);
    expect(expired.body.message).toMatch(/terlewat/i);
    expect(teamPayload.status).toBe(422);
    expect(models.Competition.findByPk).toHaveBeenCalledTimes(1);
  });

  test('returns only the current student registrations and restricts roles', async () => {
    jest.spyOn(models.Registration, 'findAll').mockResolvedValue([{ id: 25 }]);

    const mine = await request(app).get('/api/registrations/me').set(authorized());
    const wrongRole = await request(app).get('/api/registrations/me').set(authorized('admin_pka'));
    const adminList = await request(app).get('/api/registrations').set(authorized('super_admin'));
    const studentAdminList = await request(app).get('/api/registrations').set(authorized());

    expect(mine.status).toBe(200);
    expect(mine.body.data).toEqual([{ id: 25 }]);
    expect(models.Registration.findAll).toHaveBeenCalledWith(expect.objectContaining({
      where: { user_id: '72' },
      include: [expect.objectContaining({ as: 'competition' })]
    }));
    expect(wrongRole.status).toBe(403);
    expect(adminList.status).toBe(200);
    expect(studentAdminList.status).toBe(403);
  });

  test('allows admins to change registration status', async () => {
    const registration = {
      id: 25,
      status: 'registered',
      update: jest.fn(async (values) => Object.assign(registration, values))
    };
    jest.spyOn(models.Registration, 'findByPk').mockResolvedValue(registration);

    const response = await request(app)
      .patch('/api/registrations/25/status')
      .set(authorized('admin_pka'))
      .send({ status: 'confirmed' });
    const forbidden = await request(app)
      .patch('/api/registrations/25/status')
      .set(authorized('mahasiswa'))
      .send({ status: 'completed' });

    expect(response.status).toBe(200);
    expect(response.body.data.status).toBe('confirmed');
    expect(registration.update).toHaveBeenCalledWith({ status: 'confirmed' });
    expect(forbidden.status).toBe(403);
  });

  test('maps a concurrent duplicate insert to a conflict response', async () => {
    jest.spyOn(models.Competition, 'findByPk').mockResolvedValue({
      id: 8,
      status: 'published',
      registration_deadline: null
    });
    jest.spyOn(models.Registration, 'findOne').mockResolvedValue(null);
    jest.spyOn(models.Registration, 'create').mockRejectedValue(
      new UniqueConstraintError({ message: 'duplicate', errors: [], fields: {} })
    );

    const response = await request(app)
      .post('/api/registrations')
      .set(authorized())
      .send({ competition_id: 8, participation_type: 'individual' });

    expect(response.status).toBe(409);
    expect(response.body.message).toMatch(/sudah terdaftar/i);
  });
});

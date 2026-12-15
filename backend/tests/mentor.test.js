process.env.JWT_SECRET = 'mentor-test-access-secret-long-enough';
process.env.JWT_REFRESH_SECRET = 'mentor-test-refresh-secret-long-enough';
process.env.NODE_ENV = 'test';

const jwt = require('jsonwebtoken');
const request = require('supertest');
const app = require('../src/app');
const models = require('../src/models');

const transaction = { LOCK: { UPDATE: 'UPDATE' } };
const adminId = '20';
const mentorId = '31';
const teamId = 12;

function authorized(role = 'admin_pka', id = adminId) {
  const token = jwt.sign({
    sub: String(id),
    role,
    email: 'mentor-test@scap.test',
    type: 'access',
    sid: 'mentor-test-session'
  }, process.env.JWT_SECRET);
  return { Authorization: `Bearer ${token}` };
}

function mockTransaction() {
  jest.spyOn(models.sequelize, 'transaction').mockImplementation((callback) => callback(transaction));
}

describe('Mentor management API', () => {
  afterEach(() => jest.restoreAllMocks());

  test('restricts assignment management to admin roles', async () => {
    jest.spyOn(models.MentorAssignment, 'findAll');
    const response = await request(app)
      .get('/api/admin/teams/pending-mentor')
      .set(authorized('verifier', mentorId));

    expect(response.status).toBe(403);
    expect(models.MentorAssignment.findAll).not.toHaveBeenCalled();
  });

  test('assigns an eligible mentor to an unassigned team', async () => {
    mockTransaction();
    jest.spyOn(models.Team, 'findByPk').mockResolvedValue({ id: teamId });
    jest.spyOn(models.User, 'findByPk').mockResolvedValue({
      id: mentorId,
      role: 'verifier',
      isActive: true
    });

    jest.spyOn(models.MentorAssignment, 'findOne').mockResolvedValue(null);
    jest.spyOn(models.MentorAssignment, 'create').mockImplementation(async (values) => ({ id: 8, ...values }));

    const response = await request(app)
      .post(`/api/admin/teams/${teamId}/assign-mentor`)
      .set(authorized())
      .send({ mentor_id: Number(mentorId), notes: 'Fokus pada rencana kerja.' });

    expect(response.status).toBe(201);
    expect(response.body.data).toMatchObject({
      id: 8,
      team_id: teamId,
      mentor_id: mentorId,
      assigned_by: adminId,
      notes: 'Fokus pada rencana kerja.'
    });
    expect(models.MentorAssignment.create).toHaveBeenCalledWith(expect.objectContaining({
      team_id: teamId,
      mentor_id: mentorId,
      assigned_by: adminId
    }), { transaction });
  });

  test('pembina dapat ditugaskan sebagai mentor dan membuka dashboard bimbingan', async () => {
    mockTransaction();
    jest.spyOn(models.Team, 'findByPk').mockResolvedValue({ id: teamId });
    jest.spyOn(models.User, 'findByPk').mockResolvedValue({
      id: mentorId,
      role: 'pembina',
      isActive: true
    });
    jest.spyOn(models.MentorAssignment, 'findOne').mockResolvedValue(null);
    jest.spyOn(models.MentorAssignment, 'create').mockImplementation(async (values) => ({ id: 9, ...values }));
    jest.spyOn(models.MentorAssignment, 'findAll').mockResolvedValue([]);

    const assigned = await request(app)
      .post(`/api/admin/teams/${teamId}/assign-mentor`)
      .set(authorized())
      .send({ mentor_id: Number(mentorId) });
    const dashboard = await request(app)
      .get('/api/mentor/teams')
      .set(authorized('pembina', mentorId));

    expect(assigned.status).toBe(201);
    expect(dashboard.status).toBe(200);
    expect(dashboard.body.data).toEqual([]);
  });

  test('rejects a second assignment for the same team', async () => {
    mockTransaction();
    jest.spyOn(models.Team, 'findByPk').mockResolvedValue({ id: teamId });
    jest.spyOn(models.User, 'findByPk').mockResolvedValue({
      id: mentorId,
      role: 'verifier',
      isActive: true
    });
    jest.spyOn(models.MentorAssignment, 'findOne').mockResolvedValue({ id: 7 });
    jest.spyOn(models.MentorAssignment, 'create');

    const response = await request(app)
      .post(`/api/admin/teams/${teamId}/assign-mentor`)
      .set(authorized())
      .send({ mentor_id: Number(mentorId) });

    expect(response.status).toBe(409);
    expect(models.MentorAssignment.create).not.toHaveBeenCalled();
  });

  test('allows a mentor to add notes only to their assigned team', async () => {
    jest.spyOn(models.MentorAssignment, 'findOne').mockResolvedValue({
      id: 9,
      mentor_id: mentorId,
      team_id: teamId
    });
    jest.spyOn(models.MentorNote, 'create').mockImplementation(async (values) => ({ id: 15, ...values }));

    const response = await request(app)
      .post(`/api/mentor/teams/${teamId}/notes`)
      .set(authorized('verifier', mentorId))
      .send({ content: 'Progress sesuai target.', type: 'progress' });

    expect(response.status).toBe(201);
    expect(response.body.data).toMatchObject({
      mentor_assignment_id: 9,
      author_id: mentorId,
      content: 'Progress sesuai target.',
      type: 'progress'
    });
  });

  test('prevents a mentor from reading another mentor team notes', async () => {
    jest.spyOn(models.MentorAssignment, 'findOne').mockResolvedValue({
      id: 9,
      mentor_id: '98',
      team_id: teamId
    });
    jest.spyOn(models.MentorNote, 'findAll');

    const response = await request(app)
      .get(`/api/mentor/teams/${teamId}/notes`)
      .set(authorized('verifier', mentorId));

    expect(response.status).toBe(403);
    expect(models.MentorNote.findAll).not.toHaveBeenCalled();
  });
});

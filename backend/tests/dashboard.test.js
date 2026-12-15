process.env.JWT_SECRET = 'dashboard-test-access-secret-long-enough';
process.env.JWT_REFRESH_SECRET = 'dashboard-test-refresh-secret-long-enough';
process.env.NODE_ENV = 'test';

const jwt = require('jsonwebtoken');
const request = require('supertest');
const app = require('../src/app');
const models = require('../src/models');

function authorized(role = 'mahasiswa') {
  const token = jwt.sign({
    sub: '72',
    role,
    email: 'dashboard-user@scap.test',
    type: 'access',
    sid: 'dashboard-test-session'
  }, process.env.JWT_SECRET);
  return { Authorization: `Bearer ${token}` };
}

describe('Dashboard API', () => {
  afterEach(() => jest.restoreAllMocks());

  test('returns live student counts and nearest registered competition deadline', async () => {
    jest.spyOn(models.Registration, 'count').mockResolvedValue(4);
    jest.spyOn(models.TeamMember, 'count').mockResolvedValue(2);
    jest.spyOn(models.Achievement, 'count').mockResolvedValue(3);
    jest.spyOn(models.Registration, 'findAll').mockResolvedValue([
      {
        competition: {
          id: 8,
          name: 'Kompetisi A',
          registration_deadline: new Date(Date.now() + 60_000),
          submission_deadline: new Date(Date.now() + 120_000)
        }
      },
      {
        competition: {
          id: 9,
          name: 'Kompetisi B',
          registration_deadline: new Date(Date.now() - 60_000),
          submission_deadline: null
        }
      }
    ]);

    const response = await request(app).get('/api/dashboard/student').set(authorized());

    expect(response.status).toBe(200);
    expect(response.body.data).toMatchObject({
      total_competitions: 4,
      active_teams: 2,
      verified_achievements: 3,
      upcoming_deadline: {
        competition_id: 8,
        competition_name: 'Kompetisi A',
        type: 'registration'
      }
    });
    expect(response.body.data.upcoming_deadlines).toHaveLength(2);
  });

  test('returns institution-wide admin metrics and protects the endpoint', async () => {
    jest.spyOn(models.Student, 'count').mockResolvedValue(80);
    jest.spyOn(models.Competition, 'count').mockResolvedValue(12);
    jest.spyOn(models.Competition, 'update').mockResolvedValue([0]);
    jest.spyOn(models.Achievement, 'count')
      .mockResolvedValueOnce(30)
      .mockResolvedValueOnce(11)
      .mockResolvedValueOnce(4);

    const response = await request(app).get('/api/dashboard/admin').set(authorized('admin_pka'));
    const forbidden = await request(app).get('/api/dashboard/admin').set(authorized('mahasiswa'));
    const unauthorized = await request(app).get('/api/dashboard/admin');

    expect(response.status).toBe(200);
    expect(response.body.data).toEqual({
      total_students: 80,
      active_competitions: 12,
      verified_achievements: 30,
      verified_national_achievements: 11,
      verified_international_achievements: 4
    });
    expect(forbidden.status).toBe(403);
    expect(unauthorized.status).toBe(401);
    expect(models.Competition.update.mock.invocationCallOrder[0])
      .toBeLessThan(models.Competition.count.mock.invocationCallOrder[0]);
  });

  test('returns aggregate-only readonly metrics to verifier, pimpinan, and prodi', async () => {
    jest.spyOn(models.Student, 'count').mockResolvedValue(80);
    jest.spyOn(models.Competition, 'count').mockResolvedValue(12);
    jest.spyOn(models.Competition, 'update').mockResolvedValue([0]);
    jest.spyOn(models.Achievement, 'count').mockResolvedValue(30);

    for (const role of ['verifier', 'pimpinan', 'prodi']) {
      const response = await request(app).get('/api/dashboard/readonly').set(authorized(role));
      expect(response.status).toBe(200);
      expect(response.body.data).toEqual({
        total_students: 80,
        active_competitions: 12,
        verified_achievements: 30,
        verified_national_achievements: 30,
        verified_international_achievements: 30
      });
    }

    const admin = await request(app).get('/api/dashboard/readonly').set(authorized('admin_pka'));
    const student = await request(app).get('/api/dashboard/readonly').set(authorized());
    const unauthorized = await request(app).get('/api/dashboard/readonly');
    expect(admin.status).toBe(403);
    expect(student.status).toBe(403);
    expect(unauthorized.status).toBe(401);
    expect(models.Competition.update).toHaveBeenCalledTimes(3);
    models.Competition.update.mock.invocationCallOrder.forEach((updateOrder, index) => {
      expect(updateOrder).toBeLessThan(models.Competition.count.mock.invocationCallOrder[index]);
    });
  });
});

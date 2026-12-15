process.env.JWT_SECRET = 'analytics-audit-access-secret-long-enough';
process.env.JWT_REFRESH_SECRET = 'analytics-audit-refresh-secret-long-enough';
process.env.NODE_ENV = 'test';

const jwt = require('jsonwebtoken');
const request = require('supertest');
const app = require('../src/app');
const models = require('../src/models');

function authorized(role = 'admin_pka') {
  const token = jwt.sign({
    sub: '12',
    role,
    email: 'admin@scap.test',
    type: 'access',
    sid: 'analytics-audit-session'
  }, process.env.JWT_SECRET);
  return { Authorization: `Bearer ${token}` };
}

describe('Analitik dan log audit', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  test('menyediakan agregat analitik bagi role institusi dan menolak role yang tidak berwenang', async () => {
    jest.spyOn(models.Achievement, 'findAll').mockResolvedValue([{
      toJSON: () => ({
        user_id: 3,
        level: 'Nasional',
        date: '2026-03-10',
        skkm_points: 100,
        user: { id: 3, name: 'Mahasiswa Satu', student: { program_studi: 'Informatika' } },
        competition: { category: { name: 'Teknologi' } }
      })
    }]);

    const response = await request(app).get('/api/analytics').set(authorized('pimpinan'));
    const forbidden = await request(app).get('/api/analytics').set(authorized('competition_organizer'));

    expect(response.status).toBe(200);
    expect(response.body.data).toMatchObject({
      totals: { verified_achievements: 1, student_count: 1, total_skkm_points: 100 },
      by_year: [{ year: '2026', total: 1 }],
      by_program: [{ program_studi: 'Informatika', total: 1 }],
      by_category: [{ category: 'Teknologi', total: 1 }],
      by_level: [{ level: 'Nasional', total: 1 }],
      student_ranking: [{ name: 'Mahasiswa Satu', skkm_points: 100 }]
    });
    expect(forbidden.status).toBe(403);
  });

  test('memfilter log audit dan membatasi endpoint untuk admin', async () => {
    jest.spyOn(models.AuditLog, 'findAndCountAll').mockResolvedValue({
      rows: [{ id: 10, action: 'create', model_type: 'Team' }],
      count: 1
    });

    const response = await request(app)
      .get('/api/admin/audit-logs')
      .query({ user_id: '12', action: 'create', model: 'Team', from: '2026-12-01', to: '2026-12-15' })
      .set(authorized('super_admin'));
    const forbidden = await request(app).get('/api/admin/audit-logs').set(authorized('verifier'));

    expect(response.status).toBe(200);
    expect(response.body.data).toMatchObject({
      items: [{ id: 10, action: 'create', model_type: 'Team' }],
      meta: { page: 1, limit: 20, total: 1, totalPages: 1 }
    });
    expect(models.AuditLog.findAndCountAll).toHaveBeenCalledWith(expect.objectContaining({
      where: expect.objectContaining({ user_id: 12, action: 'create', model_type: 'Team' }),
      limit: 20,
      offset: 0
    }));
    expect(forbidden.status).toBe(403);
  });
});

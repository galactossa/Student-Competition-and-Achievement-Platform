process.env.JWT_SECRET = 'admin-users-access-secret-long-enough';
process.env.JWT_REFRESH_SECRET = 'admin-users-refresh-secret-long-enough';
process.env.NODE_ENV = 'test';

const jwt = require('jsonwebtoken');
const request = require('supertest');
const app = require('../src/app');
const models = require('../src/models');

function authorized(role = 'super_admin', id = 1) {
  const token = jwt.sign({
    sub: String(id),
    role,
    email: 'admin@scap.test',
    type: 'access',
    sid: 'admin-users-test-session'
  }, process.env.JWT_SECRET);
  return { Authorization: `Bearer ${token}` };
}

describe('Manajemen pengguna admin', () => {
  beforeEach(() => {
    models.AuditLog.create = jest.fn(async (values) => ({ id: 1, ...values }));
  });

  afterEach(() => jest.restoreAllMocks());

  test('hanya Super Admin dapat mengakses daftar pengguna', async () => {
    jest.spyOn(models.User, 'findAndCountAll').mockResolvedValue({ count: 0, rows: [] });

    await request(app).get('/api/admin/users').set(authorized('admin_pka')).expect(403);
    const response = await request(app).get('/api/admin/users?q=ani&role=pembina&page=2&limit=5')
      .set(authorized());

    expect(response.status).toBe(200);
    expect(response.body.meta).toEqual({ page: 2, limit: 5, total: 0, totalPages: 0 });
    expect(models.User.findAndCountAll).toHaveBeenCalledWith(expect.objectContaining({
      where: expect.objectContaining({ role: 'pembina' }),
      limit: 5,
      offset: 5
    }));
  });

  test('Super Admin dapat mengubah peran dan status akun lain', async () => {
    const user = {
      id: 8,
      name: 'Dosen Pembina',
      email: 'pembina@scap.test',
      role: 'mahasiswa',
      isActive: true,
      update: jest.fn(async (values) => Object.assign(user, values))
    };
    jest.spyOn(models.User, 'findByPk').mockResolvedValue(user);

    const changedRole = await request(app).patch('/api/admin/users/8/role')
      .set(authorized())
      .send({ role: 'pembina' });
    const changedStatus = await request(app).patch('/api/admin/users/8/status')
      .set(authorized())
      .send({ is_active: false });

    expect(changedRole.status).toBe(200);
    expect(changedRole.body.data.role).toBe('pembina');
    expect(changedStatus.status).toBe(200);
    expect(changedStatus.body.data.is_active).toBe(false);
  });

  test('menolak perubahan peran pada akun Super Admin yang sedang digunakan', async () => {
    jest.spyOn(models.User, 'findByPk').mockResolvedValue({
      id: 1,
      name: 'Admin Utama',
      role: 'super_admin',
      isActive: true
    });

    const response = await request(app).patch('/api/admin/users/1/role')
      .set(authorized())
      .send({ role: 'admin_pka' });

    expect(response.status).toBe(409);
    expect(response.body.message).toMatch(/akun yang sedang digunakan/);
  });

  test('menghapus pengguna setelah konfirmasi diminta di antarmuka', async () => {
    const user = {
      id: 8,
      name: 'Mahasiswa',
      role: 'mahasiswa',
      isActive: true,
      destroy: jest.fn()
    };
    jest.spyOn(models.User, 'findByPk').mockResolvedValue(user);
    jest.spyOn(models.Team, 'count').mockResolvedValue(0);

    const response = await request(app).delete('/api/admin/users/8').set(authorized());

    expect(response.status).toBe(200);
    expect(user.destroy).toHaveBeenCalled();
  });
});

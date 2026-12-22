const fs = require('fs');
const path = require('path');
const request = require('supertest');
const app = require('../src/app');
const { signAccessToken } = require('../src/utils/jwt');

describe('SCAP API', () => {
  test('returns a standard health response', async () => {
    const response = await request(app).get('/api/health');

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      success: true,
      message: 'SCAP API is running',
      data: { status: 'ok' }
    });
  });

  test('returns a standard response for unknown routes', async () => {
    const response = await request(app).get('/api/not-found');

    expect(response.status).toBe(404);
    expect(response.body.success).toBe(false);
    expect(response.body.message).toMatch(/tidak ditemukan/i);
  });

  test.each(['http://localhost:5173', 'http://127.0.0.1:5173'])(
    'allows the local frontend origin %s',
    async (origin) => {
      const response = await request(app).get('/api/health').set('Origin', origin);

      expect(response.status).toBe(200);
      expect(response.headers['access-control-allow-origin']).toBe(origin);
      expect(response.headers['access-control-allow-credentials']).toBe('true');
    }
  );

  test('does not allow an unconfigured frontend origin', async () => {
    const response = await request(app)
      .get('/api/health')
      .set('Origin', 'https://untrusted.example');

    expect(response.status).toBe(200);
    expect(response.headers['access-control-allow-origin']).toBeUndefined();
  });

  test('allows public frontend pages to load static upload assets cross-origin', async () => {
    const uploadsDirectory = path.resolve(__dirname, '../uploads');
    const filename = `cors-policy-test-${process.pid}.txt`;
    const filePath = path.join(uploadsDirectory, filename);
    fs.writeFileSync(filePath, 'test asset');

    try {
      const response = await request(app).get(`/uploads/${filename}`);
      expect(response.status).toBe(200);
      expect(response.headers['cross-origin-resource-policy']).toBe('cross-origin');
      expect(response.text).toBe('test asset');
    } finally {
      fs.unlinkSync(filePath);
    }
  });

  test('menolak permintaan terproteksi tanpa token', async () => {
    const response = await request(app).get('/api/auth/me');
    expect(response.status).toBe(401);
  });

  test('menolak token JWT palsu', async () => {
    const response = await request(app)
      .get('/api/auth/me')
      .set('Authorization', 'Bearer token.jwt.palsu');
    expect(response.status).toBe(401);
  });

  test('menolak mahasiswa pada endpoint admin', async () => {
    const token = signAccessToken({ id: 501, email: 'student@test.local', role: 'mahasiswa' }, 'test-session');
    const response = await request(app)
      .get('/api/admin/users')
      .set('Authorization', `Bearer ${token}`);
    expect(response.status).toBe(403);
  });

  test('menolak field mass assignment pada update profil', async () => {
    const token = signAccessToken({ id: 502, email: 'admin@test.local', role: 'pimpinan' }, 'test-session');
    const response = await request(app)
      .patch('/api/auth/me')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Pimpinan Aman', role: 'super_admin', isActive: false });
    expect([422, 403]).toContain(response.status);
  });

  test('menolak upload berkas .php pada foto profil', async () => {
    const token = signAccessToken({ id: 503, email: 'student@test.local', role: 'mahasiswa' }, 'test-session');
    const response = await request(app)
      .put('/api/students/me')
      .set('Authorization', `Bearer ${token}`)
      .attach('photo', Buffer.from('<?php echo "test";'), {
        filename: 'shell.php',
        contentType: 'application/x-httpd-php'
      });
    expect(response.status).toBe(422);
  });
});

const fs = require('fs');
const path = require('path');
const request = require('supertest');
const app = require('../src/app');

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
});

process.env.JWT_SECRET = 'gallery-test-access-secret-long-enough';
process.env.JWT_REFRESH_SECRET = 'gallery-test-refresh-secret-long-enough';
process.env.NODE_ENV = 'test';

const fs = require('fs/promises');
const path = require('path');
const jwt = require('jsonwebtoken');
const request = require('supertest');
const app = require('../src/app');
const models = require('../src/models');

const generatedFiles = [];

function authorized(role = 'admin_pka') {
  const token = jwt.sign({
    sub: '52',
    role,
    email: 'gallery-admin@scap.test',
    type: 'access',
    sid: 'gallery-test-session'
  }, process.env.JWT_SECRET);
  return { Authorization: `Bearer ${token}` };
}

describe('Gallery API', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  afterAll(async () => {
    await Promise.all(generatedFiles.map(async (filePath) => {
      try {
        await fs.unlink(filePath);
      } catch (error) {
        if (error.code !== 'ENOENT') throw error;
      }
    }));
  });

  test('serves the public gallery without authentication', async () => {
    const galleryItem = {
      id: 3,
      title: 'Final kompetisi',
      description: null,
      image_url: '/uploads/gallery/final.jpg',
      competition: { id: 5, name: 'Kompetisi Nasional' }
    };
    jest.spyOn(models.Gallery, 'findAll').mockResolvedValue([galleryItem]);

    const response = await request(app).get('/api/public/gallery');

    expect(response.status).toBe(200);
    expect(response.body.data).toEqual([galleryItem]);
    expect(models.Gallery.findAll).toHaveBeenCalledWith(expect.objectContaining({
      attributes: ['id', 'title', 'description', 'image_url', 'created_at'],
      include: [expect.objectContaining({ as: 'competition', attributes: ['id', 'name'] })]
    }));
  });

  test('restricts admin gallery management to the two allowed roles', async () => {
    jest.spyOn(models.Gallery, 'findAll').mockResolvedValue([]);

    const unauthenticated = await request(app).get('/api/admin/gallery');
    const forbidden = await request(app).get('/api/admin/gallery').set(authorized('verifier'));
    const adminPka = await request(app).get('/api/admin/gallery').set(authorized('admin_pka'));
    const superAdmin = await request(app).get('/api/admin/gallery').set(authorized('super_admin'));

    expect(unauthenticated.status).toBe(401);
    expect(forbidden.status).toBe(403);
    expect(adminPka.status).toBe(200);
    expect(superAdmin.status).toBe(200);
  });

  test('rejects unsupported and oversized image uploads', async () => {
    const unsupported = await request(app)
      .post('/api/admin/gallery')
      .set(authorized('admin_pka'))
      .field('title', 'Dokumentasi')
      .attach('image', Buffer.from('not an image'), {
        filename: 'photo.gif',
        contentType: 'image/gif'
      });
    const oversized = await request(app)
      .post('/api/admin/gallery')
      .set(authorized('admin_pka'))
      .field('title', 'Dokumentasi')
      .attach('image', Buffer.alloc(2 * 1024 * 1024 + 1), {
        filename: 'large.jpg',
        contentType: 'image/jpeg'
      });

    expect(unsupported.status).toBe(422);
    expect(oversized.status).toBe(422);
    expect(await fs.readdir(path.resolve(__dirname, '../uploads/gallery'))).toHaveLength(0);
  });

  test('accepts a validated image upload from an authorized admin', async () => {
    jest.spyOn(models.Gallery, 'create').mockImplementation(async (values) => ({
      id: 12,
      ...values
    }));
    const response = await request(app)
      .post('/api/admin/gallery')
      .set(authorized('admin_pka'))
      .field('title', 'Dokumentasi Final')
      .field('description', '')
      .attach('image', Buffer.from('test image bytes'), {
        filename: 'final.jpg',
        contentType: 'image/jpeg'
      });

    const imageUrl = response.body.data?.image_url;
    if (imageUrl) generatedFiles.push(path.resolve(__dirname, '..', imageUrl.replace(/^\//, '')));
    expect(response.status).toBe(201);
    expect(response.body.data).toMatchObject({
      title: 'Dokumentasi Final',
      description: null,
      image_url: expect.stringMatching(/^\/uploads\/gallery\/gallery-.*\.jpg$/),
      uploaded_by: '52',
      competition_id: null
    });
  });
});

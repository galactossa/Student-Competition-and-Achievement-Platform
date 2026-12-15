process.env.JWT_SECRET = 'student-test-access-secret-long-enough';
process.env.JWT_REFRESH_SECRET = 'student-test-refresh-secret-long-enough';
process.env.NODE_ENV = 'test';

const jwt = require('jsonwebtoken');
const fs = require('fs');
const path = require('path');
const request = require('supertest');
const app = require('../src/app');
const models = require('../src/models');

function authorized(role = 'mahasiswa') {
  const token = jwt.sign({
    sub: '72',
    role,
    email: 'student-user@scap.test',
    type: 'access',
    sid: 'student-test-session'
  }, process.env.JWT_SECRET);
  return { Authorization: `Bearer ${token}` };
}

describe('Student profile API', () => {
  afterEach(() => jest.restoreAllMocks());

  test('updates student profile fields and public visibility', async () => {
    jest.spyOn(models.User, 'findByPk').mockResolvedValue({ id: 72, name: 'Mahasiswa SCAP' });
    const student = {
      id: 9,
      nim: '20241001',
      program_studi: 'Informatika',
      angkatan: 2024,
      phone: null,
      bio: null,
      is_public: false,
      slug: 'mahasiswa-scap-20241001',
      photo_url: null,
      update: jest.fn(async function update(values) {
        Object.assign(this, values);
        return this;
      })
    };
    jest.spyOn(models.Student, 'findOne')
      .mockResolvedValueOnce(student)
      .mockResolvedValue(null);

    const response = await request(app)
      .put('/api/students/me')
      .set(authorized())
      .send({ bio: 'Saya mengikuti kompetisi teknologi.', phone: '+62 812-3456-7890', is_public: true });

    expect(response.status).toBe(200);
    expect(response.body.data).toMatchObject({
      bio: 'Saya mengikuti kompetisi teknologi.',
      phone: '+62 812-3456-7890',
      is_public: true,
      slug: expect.stringMatching(/^mahasiswa-scap-[a-f0-9]{20}$/),
      photo_url: null
    });
    expect(student.update).toHaveBeenCalledWith({
      bio: 'Saya mengikuti kompetisi teknologi.',
      phone: '+62 812-3456-7890',
      is_public: true,
      slug: expect.stringMatching(/^mahasiswa-scap-[a-f0-9]{20}$/)
    });
  });

  test('validates profile updates and requires student role', async () => {
    const invalid = await request(app)
      .put('/api/students/me')
      .set(authorized())
      .send({ phone: 'invalid number', is_public: 'yes' });
    const forbidden = await request(app)
      .put('/api/students/me')
      .set(authorized('admin_pka'))
      .send({ is_public: true });

    expect(invalid.status).toBe(422);
    expect(forbidden.status).toBe(403);
  });

  test('uploads a profile photo through the authenticated route and blocks raw static access', async () => {
    jest.spyOn(models.User, 'findByPk').mockResolvedValue({ id: 72, name: 'Mahasiswa SCAP' });
    const student = {
      id: 9,
      nim: '20241001',
      program_studi: 'Informatika',
      angkatan: 2024,
      phone: null,
      bio: null,
      is_public: false,
      slug: 'mahasiswa-scap-a1b2c3d4e5',
      photo_url: null,
      update: jest.fn(async function update(values) {
        Object.assign(this, values);
        return this;
      })
    };
    jest.spyOn(models.Student, 'findOne').mockResolvedValue(student);

    const updated = await request(app)
      .put('/api/students/me')
      .set(authorized())
      .field('is_public', 'false')
      .attach('photo', Buffer.from([0xff, 0xd8, 0xff, 0xd9]), {
        filename: 'avatar.jpg',
        contentType: 'image/jpeg'
      });

    const fileName = path.basename(student.photo_url || '');
    const filePath = path.resolve(__dirname, '../uploads/students', fileName);
    try {
      expect(updated.status).toBe(200);
      expect(updated.body.data.photo_url).toBe('/api/students/me/photo');
      expect(fs.existsSync(filePath)).toBe(true);

      const privatePhoto = await request(app).get('/api/students/me/photo').set(authorized());
      const rawPhoto = await request(app).get(student.photo_url);

      expect(privatePhoto.status).toBe(200);
      expect(privatePhoto.headers['content-type']).toMatch(/image\/jpeg/);
      expect(rawPhoto.status).toBe(404);
    } finally {
      if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
    }
  });
});

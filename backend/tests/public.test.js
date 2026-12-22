process.env.NODE_ENV = 'test';

const fs = require('fs');
const path = require('path');
const request = require('supertest');
const { Op } = require('sequelize');
const app = require('../src/app');
const models = require('../src/models');

describe('Public landing page API', () => {
  beforeEach(() => {
    jest.restoreAllMocks();
  });

  test('returns only verified achievements without sensitive student data', async () => {
    models.Achievement.findAll = jest.fn(async () => [{
      id: 8,
      date: '2026-10-12',
      certificate_url: '/private/certificate.pdf',
      evidence_url: '/uploads/achievements/evidence.pdf',
      level: 'Nasional',
      organizer: 'Penyelenggara',
      skkm_points: 10,
      status: 'verified',
      user: {
        name: 'Mahasiswa SCAP',
        email: 'private@example.test',
        student: {
          nim: '12345678',
          program_studi: 'Informatika',
          photo_url: '/uploads/students/photo.png',
          is_public: true,
          slug: 'mahasiswa-scap-public-1'
        }
      },
      competition: { name: 'Hackathon Nasional' },
      result: { title: 'Juara 1' },
      certificate: { file_url: '/uploads/certificates/certificate.pdf' }
    }]);

    const response = await request(app).get('/api/public/achievements');

    expect(response.status).toBe(200);
    expect(response.body.data).toEqual([{
      id: 8,
      student_name: 'Mahasiswa SCAP',
      program_studi: 'Informatika',
      photo_url: null,
      competition_name: 'Hackathon Nasional',
      level: 'Nasional',
      organizer: 'Penyelenggara',
      result_title: 'Juara 1',
      date: '2026-10-12',
      skkm_points: 10,
      certificate_url: '/api/public/achievements/8/documents/certificate',
      certificate_mime_type: 'application/pdf',
      evidence_url: '/api/public/achievements/8/documents/evidence',
      evidence_mime_type: 'application/pdf'
    }]);
    expect(JSON.stringify(response.body)).not.toContain('private@example.test');
    expect(JSON.stringify(response.body)).not.toContain('12345678');
    expect(JSON.stringify(response.body)).not.toContain('/uploads/certificates/');
    expect(JSON.stringify(response.body)).not.toContain('/uploads/achievements/');
    expect(models.Achievement.findAll).toHaveBeenCalledWith(expect.objectContaining({
      where: { status: 'verified' },
      limit: 6,
      attributes: ['id', 'date', 'level', 'organizer', 'skkm_points', 'status', 'certificate_url', 'evidence_url'],
      include: expect.arrayContaining([
        expect.objectContaining({ as: 'user', attributes: ['name'] }),
        expect.objectContaining({ as: 'competition', attributes: ['name'] }),
        expect.objectContaining({ as: 'result', attributes: ['title'] }),
        expect.objectContaining({ as: 'certificate', attributes: ['file_url'] })
      ])
    }));
    const userInclude = models.Achievement.findAll.mock.calls[0][0].include.find(({ as }) => as === 'user');
    expect(userInclude.include[0]).toMatchObject({
      as: 'student',
      attributes: ['nim', 'program_studi', 'photo_url', 'is_public', 'slug'],
      where: { is_public: true },
      required: true
    });
  });

  test('serves a public portfolio only when the student opted in', async () => {
    jest.spyOn(models.Student, 'findOne').mockResolvedValue({
      id: 11,
      user_id: 24,
      program_studi: 'Informatika',
      photo_url: null,
      bio: 'Bio publik',
      slug: 'student-24',
      user: { name: 'Mahasiswa Publik' }
    });
    jest.spyOn(models.Achievement, 'findAll').mockResolvedValue([
      {
        id: 1,
        date: '2026-01-01',
        level: 'Nasional',
        organizer: 'Penyelenggara',
        skkm_points: 100,
        competition: { name: 'Lomba Nasional' },
        result: { title: 'Juara 1', result_type: 'winner', position: 1 }
      },
      {
        id: 2,
        date: '2025-01-01',
        level: 'Regional',
        organizer: 'Penyelenggara',
        skkm_points: 40,
        competition: { name: 'Lomba Regional' },
        result: { title: 'Juara 2', result_type: 'winner', position: 2 }
      }
    ]);

    const response = await request(app).get('/api/public/portfolio/student-24');

    expect(response.status).toBe(200);
    expect(response.body.data.profile).toEqual({
      name: 'Mahasiswa Publik',
      program_studi: 'Informatika',
      bio: 'Bio publik',
      slug: 'student-24',
      photo_url: null
    });
    expect(response.body.data.medals).toEqual({ gold: 1, silver: 1, bronze: 0 });
    expect(response.body.data.achievements).toHaveLength(2);
    expect(models.Student.findOne).toHaveBeenCalledWith(expect.objectContaining({
      where: { slug: 'student-24', is_public: true }
    }));
    expect(models.Achievement.findAll).toHaveBeenCalledWith(expect.objectContaining({
      where: { user_id: 24, status: 'verified' }
    }));
    expect(JSON.stringify(response.body)).not.toContain('email');
    expect(JSON.stringify(response.body)).not.toContain('nim');
  });

  test('omits an unavailable student photo from the public portfolio response', async () => {
    jest.spyOn(models.Student, 'findOne').mockResolvedValue({
      id: 11,
      user_id: 24,
      nim: '20241024',
      program_studi: 'Informatika',
      photo_url: '/uploads/students/foto-yang-tidak-ada.png',
      bio: 'Bio publik',
      slug: 'student-24',
      is_public: true,
      user: { name: 'Mahasiswa Publik' }
    });
    jest.spyOn(models.Achievement, 'findAll').mockResolvedValue([]);

    const portfolio = await request(app).get('/api/public/portfolio/student-24');
    const photo = await request(app).get('/api/public/portfolio/student-24/photo');

    expect(portfolio.status).toBe(200);
    expect(portfolio.body.data.profile.photo_url).toBeNull();
    expect(photo.status).toBe(404);
  });

  test('does not expose portfolios for private or unknown students', async () => {
    jest.spyOn(models.Student, 'findOne').mockResolvedValue(null);
    models.Achievement.findAll = jest.fn();

    const response = await request(app).get('/api/public/portfolio/private-student');

    expect(response.status).toBe(404);
    expect(models.Student.findOne).toHaveBeenCalledWith(expect.objectContaining({
      where: { slug: 'private-student', is_public: true }
    }));
    expect(models.Achievement.findAll).not.toHaveBeenCalled();
  });

  test('returns verified achievement detail and validates its identifier', async () => {
    models.Achievement.findOne = jest.fn(async ({ where }) => {
      expect(where).toEqual({ id: 8 });
      return {
        id: 8,
        date: '2026-10-12',
        level: 'Nasional',
        organizer: 'Penyelenggara',
        skkm_points: 10,
        status: 'verified',
        certificate_url: null,
        evidence_url: '/uploads/achievements/evidence.pdf',
        user: { name: 'Mahasiswa', student: { program_studi: 'Informatika', photo_url: null } },
        competition: { name: 'Hackathon Nasional' },
        result: { title: 'Juara 1' },
        certificate: { file_url: '/uploads/certificates/certificate.pdf' }
      };
    });

    const response = await request(app).get('/api/public/achievements/8');
    const invalidId = await request(app).get('/api/public/achievements/nope');

    expect(response.status).toBe(200);
    expect(response.body.data).toMatchObject({
      id: 8,
      student_name: 'Mahasiswa',
      competition_name: 'Hackathon Nasional',
      level: 'Nasional',
      certificate_url: '/api/public/achievements/8/documents/certificate',
      certificate_mime_type: 'application/pdf',
      evidence_url: '/api/public/achievements/8/documents/evidence'
    });
    expect(JSON.stringify(response.body)).not.toContain('nim');
    expect(invalidId.status).toBe(422);
  });

  test('does not return a non-verified achievement detail', async () => {
    models.Achievement.findOne = jest.fn(async () => ({ id: 9, status: 'under_verification' }));

    const response = await request(app).get('/api/public/achievements/9');

    expect(response.status).toBe(404);
    expect(response.body.success).toBe(false);
    expect(response.body.message).toMatch(/belum diverifikasi/i);
    expect(models.Achievement.findOne).toHaveBeenCalledWith(expect.objectContaining({
      where: { id: 9 }
    }));
  });

  test('serves certificate and evidence only through verified document URLs', async () => {
    const uploadsDirectory = path.resolve(__dirname, '../uploads');
    const certificateDirectory = path.join(uploadsDirectory, 'certificates');
    const evidenceDirectory = path.join(uploadsDirectory, 'achievements');
    const competitionDirectory = path.join(uploadsDirectory, 'competitions');
    fs.mkdirSync(certificateDirectory, { recursive: true });
    fs.mkdirSync(evidenceDirectory, { recursive: true });
    fs.mkdirSync(competitionDirectory, { recursive: true });
    const fileSuffix = `${process.pid}-${Date.now()}`;
    const certificateName = `verified-${fileSuffix}.pdf`;
    const evidenceName = `verified-${fileSuffix}.png`;
    const competitionName = `public-${fileSuffix}.jpg`;
    const certificatePath = path.join(certificateDirectory, certificateName);
    const evidencePath = path.join(evidenceDirectory, evidenceName);
    const competitionPath = path.join(competitionDirectory, competitionName);
    fs.writeFileSync(certificatePath, '%PDF-1.1 test certificate');
    fs.writeFileSync(evidencePath, 'test evidence');
    fs.writeFileSync(competitionPath, 'public competition poster');
    models.Achievement.findOne = jest.fn(async () => ({
      id: 8,
      status: 'verified',
      certificate_url: `/uploads/certificates/${certificateName}`,
      evidence_url: `/uploads/achievements/${evidenceName}`,
      certificate: null
    }));

    try {
      const certificate = await request(app).get('/api/public/achievements/8/documents/certificate');
      const certificateIncludes = models.Achievement.findOne.mock.calls[0][0].include;
      const evidence = await request(app).get('/api/public/achievements/8/documents/evidence');
      const rawCertificate = await request(app).get(`/uploads/certificates/${certificateName}`);
      const rawEvidence = await request(app).get(`/uploads/achievements/${evidenceName}`);
      const traversal = await request(app).get(
        `/uploads/certificates%2F..%2Fcompetitions%2F${competitionName}`
      );

      expect(certificate.status).toBe(200);
      expect(certificate.headers['content-type']).toMatch(/application\/pdf/);
      expect(certificate.headers['cache-control']).toBe('no-store');
      expect(certificateIncludes).toEqual(expect.arrayContaining([
        expect.objectContaining({
          as: 'user',
          required: true,
          include: expect.arrayContaining([
            expect.objectContaining({
              as: 'student',
              where: { is_public: true },
              required: true
            })
          ])
        }),
        expect.objectContaining({ as: 'certificate' })
      ]));
      expect(evidence.status).toBe(200);
      expect(evidence.headers['content-type']).toMatch(/image\/png/);
      expect(rawCertificate.status).toBe(404);
      expect(rawEvidence.status).toBe(404);
      expect(traversal.status).toBe(404);

      models.Achievement.findOne = jest.fn(async () => ({
        id: 8,
        status: 'rejected',
        certificate_url: `/uploads/certificates/${certificateName}`,
        evidence_url: `/uploads/achievements/${evidenceName}`,
        certificate: null
      }));
      const unverifiedCertificate = await request(app).get('/api/public/achievements/8/documents/certificate');
      const unverifiedEvidence = await request(app).get('/api/public/achievements/8/documents/evidence');

      expect(unverifiedCertificate.status).toBe(404);
      expect(unverifiedEvidence.status).toBe(404);
    } finally {
      fs.unlinkSync(certificatePath);
      fs.unlinkSync(evidencePath);
      fs.unlinkSync(competitionPath);
    }
  });

  test('serves seed-referenced demo achievement and certificate PDFs', async () => {
    models.Achievement.findOne = jest.fn(async () => ({
      id: 1,
      status: 'verified',
      certificate_url: '/uploads/certificates/achievement-1.pdf',
      evidence_url: '/uploads/achievements/evidence-1.pdf',
      certificate: null
    }));

    const certificate = await request(app).get('/api/public/achievements/1/documents/certificate');
    const evidence = await request(app).get('/api/public/achievements/1/documents/evidence');

    expect(certificate.status).toBe(200);
    expect(certificate.headers['content-type']).toMatch(/application\/pdf/);
    expect(certificate.body.subarray(0, 8).toString()).toBe('%PDF-1.4');
    expect(evidence.status).toBe(200);
    expect(evidence.headers['content-type']).toMatch(/application\/pdf/);
    expect(evidence.body.subarray(0, 8).toString()).toBe('%PDF-1.4');
  });

  test('serves newly uploaded achievement certificates from the protected achievements folder', async () => {
    const uploadsDirectory = path.resolve(__dirname, '../uploads');
    const evidenceDirectory = path.join(uploadsDirectory, 'achievements');
    const fileName = `certificate-${process.pid}-${Date.now()}.pdf`;
    const filePath = path.join(evidenceDirectory, fileName);
    fs.mkdirSync(evidenceDirectory, { recursive: true });
    fs.writeFileSync(filePath, '%PDF-1.7 verified certificate');
    models.Achievement.findOne = jest.fn(async () => ({
      id: 33,
      status: 'verified',
      certificate_url: `/uploads/achievements/${fileName}`,
      evidence_url: null,
      certificate: null
    }));

    try {
      const verified = await request(app).get('/api/public/achievements/33/documents/certificate');
      models.Achievement.findOne = jest.fn(async () => ({
        id: 33,
        status: 'revision_required',
        certificate_url: `/uploads/achievements/${fileName}`,
        evidence_url: null,
        certificate: null
      }));
      const unverified = await request(app).get('/api/public/achievements/33/documents/certificate');

      expect(verified.status).toBe(200);
      expect(verified.headers['content-type']).toMatch(/application\/pdf/);
      expect(unverified.status).toBe(404);
      expect((await request(app).get(`/uploads/achievements/${fileName}`)).status).toBe(404);
    } finally {
      if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
    }
  });

  test('validates achievement limit and returns public statistics', async () => {
    models.Competition.count = jest.fn(async ({ where }) => {
      if (where.registration_deadline) {
        expect(where.status[Op.in]).toEqual(['published', 'registration_open']);
        expect(where.registration_deadline[Op.gt]).toBeInstanceOf(Date);
        return 4;
      }
      expect(where.status[Op.in]).toContain('published');
      return 12;
    });
    models.Achievement.count = jest.fn(async ({ where }) => {
      expect(where).toEqual({ status: 'verified' });
      return 7;
    });
    models.sequelize.query = jest.fn(async () => [{ program_studi: 'Informatika', achievement_count: 4 }]);
    models.Achievement.findAll = jest.fn(async () => []);

    const invalidLimit = await request(app).get('/api/public/achievements?limit=0');
    const achievements = await request(app).get('/api/public/achievements?limit=4');
    const stats = await request(app).get('/api/public/stats');

    expect(invalidLimit.status).toBe(422);
    expect(achievements.status).toBe(200);
    expect(models.Achievement.findAll).toHaveBeenCalledWith(expect.objectContaining({ limit: 4 }));
    expect(stats.body.data).toEqual({
      total_competitions: 12,
      active_competitions: 4,
      total_achievements: 7,
      most_active_program_study: 'Informatika'
    });
    expect(models.sequelize.query).toHaveBeenCalledWith(
      expect.stringContaining('GROUP BY students.program_studi'),
      expect.objectContaining({ replacements: { status: 'verified' } })
    );
  });

  test('returns the configured program study options', async () => {
    const response = await request(app).get('/api/public/program-studies');

    expect(response.status).toBe(200);
    expect(response.body.data).toEqual([
      'Teknik Elektro',
      'Teknik Mesin',
      'Teknik Sipil',
      'Arsitektur',
      'Teknik Kimia',
      'Teknik Industri',
      'Perencanaan Wilayah Dan Kota',
      'Teknologi Industri Pertanian',
      'Informatika',
      'Manajemen'
    ]);
  });
});

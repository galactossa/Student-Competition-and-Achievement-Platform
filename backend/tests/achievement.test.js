process.env.JWT_SECRET = 'achievement-test-access-secret-long-enough';
process.env.JWT_REFRESH_SECRET = 'achievement-test-refresh-secret-long-enough';
process.env.NODE_ENV = 'test';

const fs = require('fs');
const path = require('path');
const jwt = require('jsonwebtoken');
const request = require('supertest');
const app = require('../src/app');
const models = require('../src/models');

const transaction = { LOCK: { UPDATE: 'UPDATE' } };
const studentId = '72';
const competitionId = 18;
const uploadDirectory = path.resolve(__dirname, '../uploads/achievements');
const uploadedPaths = [];
let existingUploadNames = new Set();

function authorized(role = 'mahasiswa', id = studentId) {
  const token = jwt.sign({
    sub: String(id),
    role,
    email: 'achievement-user@scap.test',
    type: 'access',
    sid: 'achievement-test-session'
  }, process.env.JWT_SECRET);
  return { Authorization: `Bearer ${token}` };
}

function mockTransaction() {
  jest.spyOn(models.sequelize, 'transaction').mockImplementation((callback) => callback(transaction));
}

function mockAchievementCreate() {
  return jest.spyOn(models.Achievement, 'create').mockImplementation(async (values) => {
    ['certificate_url', 'evidence_url'].forEach((field) => {
      if (values[field]) uploadedPaths.push(path.join(uploadDirectory, path.basename(values[field])));
    });
    return { id: 25, ...values };
  });
}

function mockEligibleClaim({
  competitionStatus = 'completed',
  registration = { status: 'confirmed' },
  result = null,
  achievement = null
} = {}) {
  jest.spyOn(models.User, 'findByPk').mockResolvedValue({ id: studentId });
  jest.spyOn(models.Competition, 'findByPk').mockResolvedValue({
    id: competitionId,
    status: competitionStatus
  });
  jest.spyOn(models.TeamMember, 'findAll').mockResolvedValue([]);
  jest.spyOn(models.Registration, 'findOne').mockResolvedValue(registration);
  jest.spyOn(models.Result, 'findOne').mockResolvedValue(result);
  jest.spyOn(models.Achievement, 'findOne').mockResolvedValue(achievement);
}

describe('Achievement claim and verification API', () => {
  beforeEach(() => {
    models.AuditLog.create = jest.fn(async (values) => ({ id: 1, ...values }));
    fs.mkdirSync(uploadDirectory, { recursive: true });
    existingUploadNames = new Set(fs.readdirSync(uploadDirectory));
  });

  afterEach(() => {
    jest.restoreAllMocks();
    uploadedPaths.splice(0).forEach((filePath) => {
      if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
    });
    fs.readdirSync(uploadDirectory).forEach((fileName) => {
      if (!existingUploadNames.has(fileName)) {
        fs.unlinkSync(path.join(uploadDirectory, fileName));
      }
    });
  });

  test('creates a student claim with private certificate and evidence uploads', async () => {
    mockTransaction();
    mockEligibleClaim();
    jest.spyOn(models.Result, 'create').mockResolvedValue({ id: 31 });
    mockAchievementCreate();
    jest.spyOn(models.Achievement, 'findByPk').mockResolvedValue({
      id: 25,
      status: 'submitted',
      skkm_points: 0
    });

    const response = await request(app)
      .post('/api/achievements')
      .set(authorized())
      .field('competition_id', String(competitionId))
      .field('result_title', 'Juara 1 Inovasi Digital')
      .field('level', 'Nasional')
      .field('organizer', 'Penyelenggara Nasional')
      .field('date', '2026-10-12')
      .field('result_type', 'winner')
      .field('position', '1')
      .attach('certificate_file', Buffer.from('%PDF-1.7 certificate'), 'certificate.pdf')
      .attach('evidence_file', Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), 'evidence.png');

    expect(response.status).toBe(201);
    expect(response.body.data).toMatchObject({ id: 25, status: 'submitted', skkm_points: 0 });
    expect(models.Result.create).toHaveBeenCalledWith(expect.objectContaining({
      competition_id: competitionId,
      user_id: studentId,
      result_type: 'winner',
      position: 1,
      title: 'Juara 1 Inovasi Digital',
      date: '2026-10-12'
    }), { transaction });
    expect(models.Achievement.create).toHaveBeenCalledWith(expect.objectContaining({
      result_id: 31,
      user_id: studentId,
      competition_id: competitionId,
      level: 'Nasional',
      skkm_points: 0,
      status: 'submitted',
      certificate_url: expect.stringMatching(/^\/uploads\/achievements\//),
      evidence_url: expect.stringMatching(/^\/uploads\/achievements\//)
    }), { transaction });
    expect(uploadedPaths).toHaveLength(2);
  });

  test('requires a valid registration and a completed competition or an existing result', async () => {
    mockTransaction();
    mockEligibleClaim({ registration: null });
    const firstResultCreate = jest.spyOn(models.Result, 'create');
    const notRegistered = await request(app)
      .post('/api/achievements')
      .set(authorized())
      .field('competition_id', String(competitionId))
      .field('result_title', 'Peserta')
      .field('level', 'Lokal')
      .field('organizer', 'Kampus')
      .field('date', '2026-10-12')
      .attach('certificate_file', Buffer.from('%PDF-1.7 certificate'), 'certificate.pdf')
      .attach('evidence_file', Buffer.from('%PDF-1.7 evidence'), 'evidence.pdf');

    expect(notRegistered.status).toBe(403);
    expect(firstResultCreate).not.toHaveBeenCalled();

    jest.restoreAllMocks();
    mockTransaction();
    mockEligibleClaim({ competitionStatus: 'result_announced' });
    const secondResultCreate = jest.spyOn(models.Result, 'create');
    const incompleteCompetition = await request(app)
      .post('/api/achievements')
      .set(authorized())
      .field('competition_id', String(competitionId))
      .field('result_title', 'Peserta')
      .field('level', 'Lokal')
      .field('organizer', 'Kampus')
      .field('date', '2026-10-12')
      .attach('certificate_file', Buffer.from('%PDF-1.7 certificate'), 'certificate.pdf')
      .attach('evidence_file', Buffer.from('%PDF-1.7 evidence'), 'evidence.pdf');

    expect(incompleteCompetition.status).toBe(409);
    expect(incompleteCompetition.body.message).toMatch(/hasil belum tersedia/i);
    expect(secondResultCreate).not.toHaveBeenCalled();
  });

  test('prevents a student from claiming the same competition twice', async () => {
    mockTransaction();
    mockEligibleClaim({ achievement: { id: 24 } });
    const resultCreate = jest.spyOn(models.Result, 'create');

    const response = await request(app)
      .post('/api/achievements')
      .set(authorized())
      .field('competition_id', String(competitionId))
      .field('result_title', 'Peserta')
      .field('level', 'Lokal')
      .field('organizer', 'Kampus')
      .field('date', '2026-10-12')
      .attach('certificate_file', Buffer.from('%PDF-1.7 certificate'), 'certificate.pdf')
      .attach('evidence_file', Buffer.from('%PDF-1.7 evidence'), 'evidence.pdf');

    expect(response.status).toBe(409);
    expect(response.body.message).toMatch(/sudah mengajukan klaim/i);
    expect(resultCreate).not.toHaveBeenCalled();
  });

  test('requires both documents on a new claim and rejects non-student roles', async () => {
    const missingEvidence = await request(app)
      .post('/api/achievements')
      .set(authorized())
      .field('competition_id', String(competitionId))
      .field('result_title', 'Peserta')
      .field('level', 'Lokal')
      .field('organizer', 'Kampus')
      .field('date', '2026-10-12')
      .attach('certificate_file', Buffer.from('%PDF-1.7 certificate'), 'certificate.pdf');
    const adminCreate = await request(app)
      .post('/api/achievements')
      .set(authorized('admin_pka'))
      .field('competition_id', String(competitionId))
      .attach('certificate_file', Buffer.from('%PDF-1.7 certificate'), 'certificate.pdf');

    expect(missingEvidence.status).toBe(422);
    expect(missingEvidence.body.message).toMatch(/wajib diunggah/i);
    expect(adminCreate.status).toBe(403);
    expect(uploadedPaths).toHaveLength(0);
  });

  test('returns only the authenticated student achievement claims', async () => {
    jest.spyOn(models.Achievement, 'findAll').mockResolvedValue([{ id: 25, user_id: studentId }]);

    const mine = await request(app).get('/api/achievements/me').set(authorized());
    const forbidden = await request(app).get('/api/achievements/me').set(authorized('admin_pka'));

    expect(mine.status).toBe(200);
    expect(mine.body.data).toEqual([{ id: 25, user_id: studentId }]);
    expect(models.Achievement.findAll).toHaveBeenCalledWith(expect.objectContaining({
      where: { user_id: studentId },
      include: expect.arrayContaining([
        expect.objectContaining({ as: 'competition' }),
        expect.objectContaining({ as: 'result' })
      ])
    }));
    expect(forbidden.status).toBe(403);
  });

  test('calculates SKKM points and stores a verification record on approval', async () => {
    mockTransaction();
    const achievement = {
      id: 25,
      user_id: studentId,
      level: 'Nasional',
      status: 'submitted',
      result: { result_type: 'winner', position: 1 },
      update: jest.fn(async (values) => Object.assign(achievement, values))
    };
    jest.spyOn(models.Achievement, 'findByPk')
      .mockResolvedValueOnce(achievement)
      .mockResolvedValueOnce({ id: 25, status: 'verified', skkm_points: 100 });
    jest.spyOn(models.AchievementVerification, 'create').mockResolvedValue({ id: 41 });
    jest.spyOn(models.Notification, 'create').mockResolvedValue({ id: 50 });

    const response = await request(app)
      .patch('/api/admin/achievements/25/verify')
      .set(authorized('admin_pka', 90))
      .send({ action: 'approve', notes: 'Dokumen valid.' });

    expect(response.status).toBe(200);
    expect(achievement.update).toHaveBeenCalledWith(expect.objectContaining({
      status: 'verified',
      skkm_points: 100,
      verified_at: expect.any(Date)
    }), { transaction });
    expect(models.AchievementVerification.create).toHaveBeenCalledWith({
      achievement_id: 25,
      verifier_id: '90',
      action: 'approve',
      notes: 'Dokumen valid.'
    }, { transaction });
    expect(models.Notification.create).toHaveBeenCalledWith(expect.objectContaining({
      user_id: studentId,
      title: 'Prestasi diverifikasi',
      type: 'achievement_verified'
    }), { transaction });
  });

  test('allows verifier role to verify claims and denies read-only roles', async () => {
    mockTransaction();
    const achievement = {
      id: 25,
      user_id: studentId,
      level: 'Nasional',
      status: 'submitted',
      result: { result_type: 'winner', position: 1 },
      update: jest.fn(async (values) => Object.assign(achievement, values))
    };
    jest.spyOn(models.Achievement, 'findByPk')
      .mockResolvedValueOnce(achievement)
      .mockResolvedValueOnce({ id: 25, status: 'verified', skkm_points: 100 });
    jest.spyOn(models.AchievementVerification, 'create').mockResolvedValue({ id: 43 });
    jest.spyOn(models.Notification, 'create').mockResolvedValue({ id: 51 });

    const verified = await request(app)
      .patch('/api/admin/achievements/25/verify')
      .set(authorized('verifier', 90))
      .send({ action: 'approve' });
    const denied = await request(app)
      .patch('/api/admin/achievements/25/verify')
      .set(authorized('pimpinan', 91))
      .send({ action: 'approve' });

    expect(verified.status).toBe(200);
    expect(denied.status).toBe(403);
    expect(models.AchievementVerification.create).toHaveBeenCalledWith(expect.objectContaining({
      verifier_id: '90',
      action: 'approve'
    }), { transaction });
    expect(models.Notification.create).toHaveBeenCalledWith(expect.objectContaining({
      user_id: studentId,
      type: 'achievement_verified'
    }), { transaction });
  });

  test('requires admin notes for revision, saves revision state, and exposes only submitted claims to admins', async () => {
    mockTransaction();
    const achievement = {
      id: 25,
      user_id: studentId,
      level: 'Regional',
      status: 'submitted',
      result: { result_type: 'finalist', position: null },
      update: jest.fn(async (values) => Object.assign(achievement, values))
    };
    jest.spyOn(models.Achievement, 'findByPk')
      .mockResolvedValueOnce(achievement)
      .mockResolvedValueOnce({ id: 25, status: 'revision_required' });
    jest.spyOn(models.AchievementVerification, 'create').mockResolvedValue({ id: 42 });
    jest.spyOn(models.Notification, 'create').mockResolvedValue({ id: 52 });
    jest.spyOn(models.Achievement, 'findAll').mockResolvedValue([{ id: 25, status: 'submitted' }]);

    const missingNote = await request(app)
      .patch('/api/admin/achievements/25/verify')
      .set(authorized('super_admin'))
      .send({ action: 'revision' });
    const revision = await request(app)
      .patch('/api/admin/achievements/25/verify')
      .set(authorized('super_admin'))
      .send({ action: 'revision', notes: 'Mohon unggah sertifikat yang terbaca.' });
    const pending = await request(app)
      .get('/api/admin/achievements')
      .set(authorized('admin_pka'));
    const denied = await request(app)
      .get('/api/admin/achievements')
      .set(authorized());

    expect(missingNote.status).toBe(422);
    expect(revision.status).toBe(200);
    expect(achievement.update).toHaveBeenCalledWith({
      status: 'revision_required',
      skkm_points: 0,
      verified_at: null
    }, { transaction });
    expect(models.AchievementVerification.create).toHaveBeenCalledWith(expect.objectContaining({
      action: 'revision',
      notes: 'Mohon unggah sertifikat yang terbaca.'
    }), { transaction });
    expect(pending.status).toBe(200);
    expect(models.Achievement.findAll).toHaveBeenCalledWith(expect.objectContaining({
      where: { status: 'submitted' }
    }));
    expect(denied.status).toBe(403);
  });

  test('allows owners to resubmit a revised claim and advances it to pending', async () => {
    mockTransaction();
    const result = {
      update: jest.fn(async (values) => Object.assign(result, values))
    };
    const achievement = {
      id: 25,
      user_id: studentId,
      competition_id: competitionId,
      status: 'revision_required',
      result,
      update: jest.fn(async (values) => Object.assign(achievement, values))
    };
    jest.spyOn(models.Achievement, 'findOne').mockResolvedValue(achievement);
    jest.spyOn(models.Achievement, 'findByPk').mockResolvedValue({
      id: 25,
      status: 'submitted',
      certificate_url: '/uploads/achievements/new-certificate.pdf'
    });
    const response = await request(app)
      .put('/api/achievements/25')
      .set(authorized())
      .field('competition_id', String(competitionId))
      .field('result_title', 'Juara 1 Inovasi Digital')
      .field('level', 'Nasional')
      .field('organizer', 'Penyelenggara Nasional')
      .field('date', '2026-10-12')
      .field('result_type', 'winner')
      .field('position', '1')
      .attach('certificate_file', Buffer.from('%PDF-1.7 corrected certificate'), 'corrected.pdf');

    expect(response.status).toBe(200);
    expect(response.body.data.status).toBe('submitted');
    expect(result.update).toHaveBeenCalledWith(expect.objectContaining({
      title: 'Juara 1 Inovasi Digital',
      result_type: 'winner',
      position: 1
    }), { transaction });
    expect(achievement.update).toHaveBeenCalledWith(expect.objectContaining({
      status: 'submitted',
      skkm_points: 0,
      certificate_url: expect.stringMatching(/^\/uploads\/achievements\//)
    }), { transaction });
  });

  test('keeps unverified achievement documents private to their owner and admins', async () => {
    const fileName = `private-${process.pid}-${Date.now()}.pdf`;
    const filePath = path.join(uploadDirectory, fileName);
    fs.mkdirSync(uploadDirectory, { recursive: true });
    fs.writeFileSync(filePath, '%PDF-1.7 private certificate');
    jest.spyOn(models.Achievement, 'findByPk').mockResolvedValue({
      id: 25,
      user_id: '81',
      certificate_url: `/uploads/achievements/${fileName}`,
      evidence_url: null,
      certificate: null
    });

    try {
      const owner = await request(app)
        .get('/api/achievements/25/documents/certificate')
        .set(authorized('mahasiswa', 81));
      const verifier = await request(app)
        .get('/api/achievements/25/documents/certificate')
        .set(authorized('verifier', 90));
      const otherStudent = await request(app)
        .get('/api/achievements/25/documents/certificate')
        .set(authorized('mahasiswa', 82));
      const publicFile = await request(app).get(`/uploads/achievements/${fileName}`);

      expect(owner.status).toBe(200);
      expect(owner.headers['content-type']).toMatch(/application\/pdf/);
      expect(owner.headers['cache-control']).toBe('no-store');
      expect(verifier.status).toBe(200);
      expect(otherStudent.status).toBe(404);
      expect(publicFile.status).toBe(404);
    } finally {
      if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
    }
  });
});

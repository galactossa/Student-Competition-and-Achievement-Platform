process.env.JWT_SECRET = 'submission-test-access-secret-long-enough';
process.env.JWT_REFRESH_SECRET = 'submission-test-refresh-secret-long-enough';
process.env.NODE_ENV = 'test';

const fs = require('fs');
const path = require('path');
const jwt = require('jsonwebtoken');
const request = require('supertest');
const app = require('../src/app');
const models = require('../src/models');

const transaction = { LOCK: { UPDATE: 'UPDATE' } };
const userId = '72';
const competitionId = 18;
const uploadedFiles = [];
const uploadDirectory = path.resolve(__dirname, '../uploads/submissions');

function authorized(role = 'mahasiswa', id = userId) {
  const token = jwt.sign({
    sub: String(id),
    role,
    email: 'submission-user@scap.test',
    type: 'access',
    sid: 'submission-test-session'
  }, process.env.JWT_SECRET);
  return { Authorization: `Bearer ${token}` };
}

function mockTransaction() {
  jest.spyOn(models.sequelize, 'transaction').mockImplementation((callback) => callback(transaction));
}

function mockVersionCreate() {
  return jest.spyOn(models.SubmissionVersion, 'create').mockImplementation(async (values) => {
    uploadedFiles.push(path.join(uploadDirectory, path.basename(values.file_url)));
    return { id: 33, ...values };
  });
}

describe('Submission management API', () => {
  beforeEach(() => {
    models.AuditLog.create = jest.fn(async (values) => ({ id: 1, ...values }));
  });

  afterEach(() => {
    jest.restoreAllMocks();
    uploadedFiles.splice(0).forEach((filePath) => {
      if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
    });
  });

  test('creates an approved team submission with its first file version', async () => {
    mockTransaction();
    jest.spyOn(models.Competition, 'findByPk').mockResolvedValue({
      id: competitionId,
      status: 'submission',
      submission_deadline: new Date(Date.now() + 60_000)
    });
    jest.spyOn(models.Team, 'findByPk').mockResolvedValue({
      id: 8,
      competition_id: competitionId,
      leader_id: userId,
      status: 'approved'
    });
    jest.spyOn(models.TeamMember, 'findOne').mockResolvedValue({
      role: 'leader',
      status: 'active'
    });
    jest.spyOn(models.Submission, 'findOne').mockResolvedValue(null);
    jest.spyOn(models.Submission, 'create').mockResolvedValue({ id: 25 });
    mockVersionCreate();
    jest.spyOn(models.Submission, 'findByPk').mockResolvedValue({
      id: 25,
      current_version: 1,
      status: 'draft'
    });

    const response = await request(app)
      .post('/api/submissions')
      .set(authorized())
      .field('competition_id', String(competitionId))
      .field('team_id', '8')
      .field('title', 'Prototipe Kampus')
      .field('description', 'Deskripsi karya')
      .field('repository_url', 'https://github.com/scap/project')
      .attach('file', Buffer.from('%PDF-1.7 test document'), 'project.pdf');

    expect(response.status).toBe(201);
    expect(response.body.data).toMatchObject({ id: 25, current_version: 1, status: 'draft' });
    expect(models.Submission.create).toHaveBeenCalledWith(expect.objectContaining({
      competition_id: competitionId,
      team_id: 8,
      user_id: null,
      title: 'Prototipe Kampus',
      status: 'draft',
      current_version: 1
    }), { transaction });
    expect(models.Submission.findOne).toHaveBeenCalledWith(expect.objectContaining({
      where: { competition_id: competitionId, team_id: 8 },
      transaction
    }));
    expect(models.SubmissionVersion.create).toHaveBeenCalledWith(expect.objectContaining({
      submission_id: 25,
      version: 1,
      repository_url: 'https://github.com/scap/project',
      uploaded_by: userId
    }), { transaction });
    expect(uploadedFiles).toHaveLength(1);
  });

  test('rejects submissions after the deadline and disallows admin creation', async () => {
    mockTransaction();
    jest.spyOn(models.Competition, 'findByPk').mockResolvedValue({
      id: competitionId,
      status: 'submission',
      submission_deadline: new Date(Date.now() - 60_000)
    });
    const expired = await request(app)
      .post('/api/submissions')
      .set(authorized())
      .field('competition_id', String(competitionId))
      .field('title', 'Terlambat')
      .attach('file', Buffer.from('%PDF-1.7 test document'), 'project.pdf');
    const forbidden = await request(app)
      .post('/api/submissions')
      .set(authorized('admin_pka'))
      .field('competition_id', String(competitionId))
      .field('title', 'Tidak boleh')
      .attach('file', Buffer.from('%PDF-1.7 test document'), 'project.pdf');

    expect(expired.status).toBe(409);
    expect(expired.body.message).toMatch(/terlewat/i);
    expect(forbidden.status).toBe(403);
    expect(models.Competition.findByPk).toHaveBeenCalledTimes(1);
    expect(uploadedFiles).toHaveLength(0);
  });

  test('rejects a team submission before admin approval', async () => {
    mockTransaction();
    jest.spyOn(models.Competition, 'findByPk').mockResolvedValue({
      id: competitionId,
      status: 'submission',
      submission_deadline: new Date(Date.now() + 60_000)
    });
    jest.spyOn(models.Team, 'findByPk').mockResolvedValue({
      id: 8,
      competition_id: competitionId,
      leader_id: userId,
      status: 'pending_approval'
    });
    jest.spyOn(models.TeamMember, 'findOne').mockResolvedValue({
      role: 'leader',
      status: 'active'
    });
    const createSubmission = jest.spyOn(models.Submission, 'create');

    const response = await request(app)
      .post('/api/submissions')
      .set(authorized())
      .field('competition_id', String(competitionId))
      .field('team_id', '8')
      .field('title', 'Prototipe Kampus')
      .attach('file', Buffer.from('%PDF-1.7 test document'), 'project.pdf');

    expect(response.status).toBe(403);
    expect(response.body.message).toBe('Tim belum disetujui oleh Admin PKA.');
    expect(createSubmission).not.toHaveBeenCalled();
    expect(uploadedFiles).toHaveLength(0);
  });

  test('rejects individual submissions until registration is confirmed or participating', async () => {
    mockTransaction();
    jest.spyOn(models.Competition, 'findByPk').mockResolvedValue({
      id: competitionId,
      status: 'submission',
      submission_deadline: new Date(Date.now() + 60_000)
    });
    jest.spyOn(models.Registration, 'findOne').mockResolvedValue({
      status: 'registered'
    });
    const createSubmission = jest.spyOn(models.Submission, 'create');

    const response = await request(app)
      .post('/api/submissions')
      .set(authorized())
      .field('competition_id', String(competitionId))
      .field('title', 'Prototipe Kampus')
      .attach('file', Buffer.from('%PDF-1.7 test document'), 'project.pdf');

    expect(response.status).toBe(403);
    expect(response.body.message).toMatch(/dikonfirmasi/i);
    expect(createSubmission).not.toHaveBeenCalled();
    expect(uploadedFiles).toHaveLength(0);
  });

  test('only the team leader can create a new version', async () => {
    mockTransaction();
    const submission = {
      id: 25,
      team_id: 8,
      user_id: null,
      competition_id: competitionId,
      current_version: 1,
      status: 'submitted',
      update: jest.fn()
    };
    jest.spyOn(models.Submission, 'findByPk').mockResolvedValue(submission);
    jest.spyOn(models.Team, 'findByPk').mockResolvedValue({
      id: 8,
      competition_id: competitionId,
      leader_id: '91',
      status: 'approved'
    });
    jest.spyOn(models.TeamMember, 'findOne').mockResolvedValue({ role: 'leader', status: 'active' });
    jest.spyOn(models.Competition, 'findByPk').mockResolvedValue({
      id: competitionId,
      status: 'submission',
      submission_deadline: new Date(Date.now() + 60_000)
    });
    jest.spyOn(models.SubmissionVersion, 'create').mockResolvedValue({ id: 33 });

    const response = await request(app)
      .put('/api/submissions/25')
      .set(authorized())
      .field('title', 'Versi baru')
      .attach('file', Buffer.from('%PDF-1.7 test document'), 'project.pdf');

    expect(response.status).toBe(403);
    expect(models.SubmissionVersion.create).not.toHaveBeenCalled();
    expect(submission.update).not.toHaveBeenCalled();
    expect(uploadedFiles).toHaveLength(0);
  });

  test('appends a version and resubmits work after requested revision', async () => {
    mockTransaction();
    const submission = {
      id: 25,
      team_id: 8,
      user_id: null,
      competition_id: competitionId,
      current_version: 1,
      status: 'revision',
      update: jest.fn(async (values) => Object.assign(submission, values))
    };
    jest.spyOn(models.Submission, 'findByPk')
      .mockResolvedValueOnce(submission)
      .mockResolvedValueOnce({ id: 25, current_version: 2, status: 'submitted' });
    jest.spyOn(models.Team, 'findByPk').mockResolvedValue({
      id: 8,
      competition_id: competitionId,
      leader_id: userId,
      status: 'approved'
    });
    jest.spyOn(models.TeamMember, 'findOne').mockResolvedValue({ role: 'leader', status: 'active' });
    jest.spyOn(models.Competition, 'findByPk').mockResolvedValue({
      id: competitionId,
      status: 'submission',
      submission_deadline: new Date(Date.now() + 60_000)
    });
    mockVersionCreate();

    const response = await request(app)
      .put('/api/submissions/25')
      .set(authorized())
      .field('title', 'Prototipe yang diperbaiki')
      .field('description', 'Perbaikan hasil uji')
      .attach('file', Buffer.from('%PDF-1.7 updated document'), 'updated.pdf');

    expect(response.status).toBe(201);
    expect(response.body.data).toMatchObject({ current_version: 2, status: 'submitted' });
    expect(submission.update).toHaveBeenCalledWith(expect.objectContaining({
      title: 'Prototipe yang diperbaiki',
      current_version: 2,
      status: 'submitted'
    }), { transaction });
    expect(models.SubmissionVersion.create).toHaveBeenCalledWith(expect.objectContaining({
      submission_id: 25,
      version: 2,
      uploaded_by: userId
    }), { transaction });
  });

  test('lists only the student and their active team submissions', async () => {
    jest.spyOn(models.TeamMember, 'findAll').mockResolvedValue([{ team_id: 8 }]);
    jest.spyOn(models.Submission, 'findAll').mockResolvedValue([{ id: 25 }]);

    const response = await request(app).get('/api/submissions/me').set(authorized());
    const forbidden = await request(app).get('/api/submissions/me').set(authorized('admin_pka'));

    expect(response.status).toBe(200);
    expect(response.body.data).toEqual([{ id: 25 }]);
    expect(models.Submission.findAll).toHaveBeenCalledWith(expect.objectContaining({
      where: {
        [require('sequelize').Op.or]: [
          { user_id: userId },
          { team_id: { [require('sequelize').Op.in]: [8] } }
        ]
      }
    }));
    expect(forbidden.status).toBe(403);
  });

  test('requires an admin revision note and saves it to the latest version', async () => {
    mockTransaction();
    const submission = {
      id: 25,
      update: jest.fn(async (values) => Object.assign(submission, values))
    };
    const latestVersion = {
      update: jest.fn(async (values) => Object.assign(latestVersion, values))
    };
    jest.spyOn(models.Submission, 'findByPk')
      .mockResolvedValueOnce(submission)
      .mockResolvedValueOnce({ id: 25, status: 'revision' });
    jest.spyOn(models.SubmissionVersion, 'findOne').mockResolvedValue(latestVersion);

    const missingNote = await request(app)
      .patch('/api/admin/submissions/25/status')
      .set(authorized('admin_pka'))
      .send({ status: 'revision' });
    const revision = await request(app)
      .patch('/api/admin/submissions/25/status')
      .set(authorized('admin_pka'))
      .send({ status: 'revision', revision_note: 'Mohon lengkapi hasil pengujian.' });

    expect(missingNote.status).toBe(422);
    expect(revision.status).toBe(200);
    expect(latestVersion.update).toHaveBeenCalledWith(
      { notes: 'Mohon lengkapi hasil pengujian.' },
      { transaction }
    );
    expect(submission.update).toHaveBeenCalledWith({ status: 'revision' }, { transaction });
  });

  test('keeps uploaded submission files out of the public static directory', async () => {
    const response = await request(app).get('/uploads/submissions/not-public.pdf');
    expect(response.status).toBe(404);
  });

  test('does not let students download another team file', async () => {
    jest.spyOn(models.Submission, 'findByPk').mockResolvedValue({
      id: 25,
      team_id: 8,
      user_id: null
    });
    jest.spyOn(models.TeamMember, 'findOne').mockResolvedValue(null);
    jest.spyOn(models.SubmissionVersion, 'findOne').mockResolvedValue({
      file_url: '/uploads/submissions/secret.pdf'
    });

    const response = await request(app)
      .get('/api/submissions/25/versions/1/file')
      .set(authorized());

    expect(response.status).toBe(404);
    expect(models.SubmissionVersion.findOne).not.toHaveBeenCalled();
  });
});

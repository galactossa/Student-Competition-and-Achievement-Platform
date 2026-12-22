process.env.JWT_SECRET = 'team-management-access-secret-long-enough';
process.env.JWT_REFRESH_SECRET = 'team-management-refresh-secret-long-enough';
process.env.NODE_ENV = 'test';

const jwt = require('jsonwebtoken');
const fs = require('fs');
const path = require('path');
const request = require('supertest');
const app = require('../src/app');
const models = require('../src/models');

const transaction = { LOCK: { UPDATE: 'UPDATE' } };

function authorized(id = 44, role = 'mahasiswa') {
  const token = jwt.sign({
    sub: String(id),
    role,
    email: 'team@scap.test',
    type: 'access',
    sid: 'team-management-test-session'
  }, process.env.JWT_SECRET);
  return { Authorization: `Bearer ${token}` };
}

function mockTransaction() {
  jest.spyOn(models.sequelize, 'transaction').mockImplementation((callback) => callback(transaction));
}

describe('Pengelolaan tim lanjutan', () => {
  beforeEach(() => {
    models.AuditLog.create = jest.fn(async (values) => ({ id: 1, ...values }));
  });

  afterEach(() => jest.restoreAllMocks());

  test('ketua mengajukan tim draf untuk persetujuan', async () => {
    mockTransaction();
    const team = {
      id: 8,
      leader_id: 44,
      status: 'draft',
      approved_by: null,
      approved_at: null,
      update: jest.fn(async (values) => Object.assign(team, values))
    };
    jest.spyOn(models.Team, 'findByPk').mockResolvedValue(team);
    jest.spyOn(models.Competition, 'findByPk').mockResolvedValue({
      id: 18,
      status: 'registration_open',
      registration_deadline: new Date(Date.now() + 60_000)
    });
    jest.spyOn(models.TeamMember, 'findAll').mockResolvedValue([
      { user_id: 44, role: 'leader', status: 'active' }
    ]);

    const response = await request(app).patch('/api/teams/8/submit').set(authorized());

    expect(response.status).toBe(200);
    expect(team.update).toHaveBeenCalledWith(expect.objectContaining({ status: 'pending_approval' }), { transaction });
  });

  test('admin hanya dapat memutuskan tim yang sudah diajukan', async () => {
    mockTransaction();
    jest.spyOn(models.Team, 'findByPk').mockResolvedValue({
      id: 8,
      status: 'draft',
      update: jest.fn()
    });

    const response = await request(app).patch('/api/admin/teams/8/status')
      .set(authorized(5, 'admin_pka'))
      .send({ status: 'approved' });

    expect(response.status).toBe(409);
    expect(response.body.message).toMatch(/tim yang diajukan/);
  });

  test('penghapusan anggota pada tim disetujui mengembalikan tim ke antrean persetujuan', async () => {
    mockTransaction();
    const team = {
      id: 8,
      competition_id: 18,
      leader_id: 44,
      status: 'approved',
      update: jest.fn(async (values) => Object.assign(team, values))
    };
    const member = {
      user_id: 45,
      role: 'member',
      update: jest.fn(async (values) => Object.assign(member, values))
    };
    jest.spyOn(models.Team, 'findByPk').mockResolvedValue(team);
    jest.spyOn(models.TeamMember, 'findOne').mockResolvedValue(member);
    jest.spyOn(models.TeamMember, 'findAll').mockResolvedValue([
      { user_id: 44, role: 'leader' },
      member
    ]);
    jest.spyOn(models.Registration, 'destroy').mockResolvedValue(1);

    const response = await request(app).delete('/api/teams/8/members/45').set(authorized());

    expect(response.status).toBe(200);
    expect(member.update).toHaveBeenCalledWith({ status: 'removed' }, { transaction });
    expect(models.Registration.destroy).toHaveBeenCalledWith(expect.objectContaining({
      where: expect.objectContaining({ team_id: 8, user_id: 45 }),
      transaction
    }));
    expect(team.update).toHaveBeenCalledWith(expect.objectContaining({
      status: 'pending_approval',
      approved_by: null,
      approved_at: null
    }), { transaction });
  });

  test('ketua baru harus merupakan anggota aktif pada tim yang sama', async () => {
    mockTransaction();
    const team = { id: 8, leader_id: 44, status: 'draft' };
    jest.spyOn(models.Team, 'findByPk').mockResolvedValue(team);
    jest.spyOn(models.TeamMember, 'findAll').mockResolvedValue([
      { user_id: 44, role: 'leader' }
    ]);
    jest.spyOn(models.TeamMember, 'findOne')
      .mockResolvedValueOnce({ role: 'leader', update: jest.fn() })
      .mockResolvedValueOnce(null);

    const response = await request(app).patch('/api/teams/8/leader')
      .set(authorized())
      .send({ new_leader_id: 45 });

    expect(response.status).toBe(422);
    expect(response.body.message).toMatch(/anggota aktif tim ini/);
  });

  test('pergantian ketua menyinkronkan role anggota dan hanya menyisakan satu ketua', async () => {
    mockTransaction();
    const team = {
      id: 8,
      leader_id: 44,
      status: 'draft',
      update: jest.fn(async (values) => Object.assign(team, values))
    };
    const canonicalLeader = {
      user_id: 44,
      role: 'leader',
      update: jest.fn(async (values) => Object.assign(canonicalLeader, values))
    };
    const duplicateLeader = {
      user_id: 45,
      role: 'leader',
      update: jest.fn(async (values) => Object.assign(duplicateLeader, values))
    };
    const nextLeader = {
      user_id: 46,
      role: 'member',
      update: jest.fn(async (values) => Object.assign(nextLeader, values))
    };
    jest.spyOn(models.Team, 'findByPk').mockResolvedValue(team);
    jest.spyOn(models.TeamMember, 'findAll').mockResolvedValue([
      canonicalLeader,
      duplicateLeader,
      nextLeader
    ]);
    jest.spyOn(models.TeamMember, 'findOne')
      .mockResolvedValueOnce(canonicalLeader)
      .mockResolvedValueOnce(nextLeader);

    const response = await request(app)
      .patch('/api/teams/8/leader')
      .set(authorized())
      .send({ new_leader_id: 46 });

    expect(response.status).toBe(200);
    expect(duplicateLeader.role).toBe('member');
    expect(canonicalLeader.role).toBe('member');
    expect(nextLeader.role).toBe('leader');
    expect(team.leader_id).toBe(46);
    expect([canonicalLeader, duplicateLeader, nextLeader].filter(({ role }) => role === 'leader')).toHaveLength(1);
  });

  test('menerima dokumen tim PDF dari anggota aktif', async () => {
    const membership = { role: 'member', status: 'active' };
    let createdDocument;
    jest.spyOn(models.TeamMember, 'findOne').mockResolvedValue(membership);
    jest.spyOn(models.Team, 'findByPk').mockResolvedValue({ id: 8 });
    jest.spyOn(models.Document, 'create').mockImplementation(async (values) => {
      createdDocument = values;
      return { id: 21, ...values };
    });

    try {
      const response = await request(app)
        .post('/api/teams/8/documents')
        .set(authorized())
        .field('title', 'Surat Izin')
        .attach('document', Buffer.from('%PDF-1.4\ncontoh'), 'surat.pdf');

      expect(response.status).toBe(201);
      expect(createdDocument).toMatchObject({
        documentable_type: 'Team',
        documentable_id: 8,
        file_name: 'Surat Izin',
        mime_type: 'application/pdf',
        uploaded_by: '44'
      });
    } finally {
      if (createdDocument?.file_path) {
        await fs.promises.unlink(path.resolve(__dirname, '../uploads', createdDocument.file_path));
      }
    }
  });
});

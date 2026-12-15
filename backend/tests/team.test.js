process.env.JWT_SECRET = 'team-test-access-secret-long-enough';
process.env.JWT_REFRESH_SECRET = 'team-test-refresh-secret-long-enough';
process.env.NODE_ENV = 'test';

const jwt = require('jsonwebtoken');
const request = require('supertest');
const app = require('../src/app');
const models = require('../src/models');

const transaction = { LOCK: { UPDATE: 'UPDATE' } };
const leaderId = '44';
const inviteeId = 45;
const competitionId = 18;

function authorized(role = 'mahasiswa', id = leaderId) {
  const token = jwt.sign({
    sub: String(id),
    role,
    email: 'team-user@scap.test',
    type: 'access',
    sid: 'team-test-session'
  }, process.env.JWT_SECRET);
  return { Authorization: `Bearer ${token}` };
}

function mockTransaction() {
  jest.spyOn(models.sequelize, 'transaction').mockImplementation((callback) => callback(transaction));
}

describe('Team management API', () => {
  beforeEach(() => {
    models.AuditLog.create = jest.fn(async (values) => ({ id: 1, ...values }));
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  test('creates a draft team, code, and active leader membership', async () => {
    mockTransaction();
    jest.spyOn(models.Competition, 'findByPk').mockResolvedValue({
      id: competitionId,
      status: 'registration_open',
      registration_deadline: new Date(Date.now() + 60_000)
    });
    jest.spyOn(models.Student, 'findOne').mockResolvedValue({
      user_id: leaderId,
      program_studi: 'Informatika'
    });
    jest.spyOn(models.User, 'findByPk').mockResolvedValue({ id: leaderId, role: 'mahasiswa' });
    jest.spyOn(models.TeamMember, 'findOne').mockResolvedValue(null);
    jest.spyOn(models.Team, 'findOne').mockResolvedValue(null);
    jest.spyOn(models.Team, 'create').mockImplementation(async (values) => ({ id: 8, ...values }));
    jest.spyOn(models.TeamMember, 'create').mockResolvedValue({ id: 10 });

    const response = await request(app)
      .post('/api/teams')
      .set(authorized())
      .send({ competition_id: competitionId, name: 'Tim Inovator', leader_id: Number(leaderId) });

    expect(response.status).toBe(201);
    expect(response.body.data).toMatchObject({
      id: 8,
      competition_id: competitionId,
      name: 'Tim Inovator',
      leader_id: leaderId,
      team_code: `TEAM-IF-${new Date().getFullYear()}-001`,
      status: 'draft'
    });
    expect(models.TeamMember.create).toHaveBeenCalledWith(expect.objectContaining({
      team_id: 8,
      user_id: leaderId,
      role: 'leader',
      status: 'active'
    }), { transaction });
  });

  test('prevents a student from creating a team for someone else', async () => {
    const response = await request(app)
      .post('/api/teams')
      .set(authorized())
      .send({ competition_id: competitionId, name: 'Tim Lain', leader_id: 99 });

    expect(response.status).toBe(403);
  });

  test('invites a registered student by NIM and enforces the four-person capacity', async () => {
    mockTransaction();
    jest.spyOn(models.Student, 'findOne').mockResolvedValue({ user_id: inviteeId });
    jest.spyOn(models.User, 'findByPk').mockResolvedValue({ id: inviteeId, role: 'mahasiswa', email: 'invitee@scap.test' });
    jest.spyOn(models.Team, 'findByPk').mockResolvedValue({
      id: 8,
      name: 'Tim Inovator',
      leader_id: leaderId,
      status: 'draft'
    });
    jest.spyOn(models.TeamInvitation, 'findOne').mockResolvedValue(null);
    jest.spyOn(models.TeamMember, 'findAll').mockResolvedValue([{ role: 'leader' }]);
    jest.spyOn(models.TeamInvitation, 'findAll').mockResolvedValue([]);
    jest.spyOn(models.TeamInvitation, 'create').mockImplementation(async (values) => ({
      id: 14,
      ...values,
      toJSON() {
        return { ...this };
      }
    }));
    jest.spyOn(models.Notification, 'create').mockResolvedValue({ id: 30 });

    const response = await request(app)
      .post('/api/teams/8/invite')
      .set(authorized())
      .send({ nim: '20241045' });

    expect(response.status).toBe(201);
    expect(response.body.data).toMatchObject({
      id: 14,
      team_id: 8,
      invitee_id: inviteeId,
      invitee_email: 'invitee@scap.test',
      status: 'pending'
    });
    expect(response.body.data.token).toBeUndefined();
    expect(models.TeamInvitation.create).toHaveBeenCalledWith(expect.objectContaining({
      team_id: 8,
      inviter_id: leaderId,
      status: 'pending'
    }), { transaction });
    expect(models.Notification.create).toHaveBeenCalledWith(expect.objectContaining({
      user_id: inviteeId,
      title: 'Undangan tim',
      type: 'team_invitation',
      message: 'Anda diundang ke tim Tim Inovator.'
    }), { transaction });

    models.TeamMember.findAll.mockResolvedValue([
      { role: 'leader' },
      { role: 'member' },
      { role: 'member' },
      { role: 'member' }
    ]);
    const fullTeam = await request(app)
      .post('/api/teams/8/invite')
      .set(authorized())
      .send({ nim: '20241046' });

    expect(fullTeam.status).toBe(409);
    expect(fullTeam.body.message).toMatch(/maksimal/i);

    models.TeamMember.findAll.mockResolvedValue([{ role: 'leader' }]);
    jest.spyOn(models.User, 'findOne').mockResolvedValue({
      id: 46,
      role: 'mahasiswa',
      email: 'by-email@scap.test'
    });
    const emailInvitation = await request(app)
      .post('/api/teams/8/invite')
      .set(authorized())
      .send({ email: 'BY-EMAIL@scap.test' });

    expect(emailInvitation.status).toBe(201);
    expect(emailInvitation.body.data.invitee_email).toBe('by-email@scap.test');
  });

  test('accepts an invitation and adds the student as an active member', async () => {
    mockTransaction();
    const invitation = {
      id: 14,
      team_id: 8,
      invitee_id: inviteeId,
      status: 'pending',
      expired_at: new Date(Date.now() + 60_000),
      update: jest.fn(async (values) => Object.assign(invitation, values)),
      toJSON() {
        return { ...this };
      }
    };
    jest.spyOn(models.TeamInvitation, 'findByPk').mockResolvedValue(invitation);
    jest.spyOn(models.User, 'findByPk').mockResolvedValue({ id: inviteeId, role: 'mahasiswa' });
    jest.spyOn(models.Team, 'findByPk').mockResolvedValue({
      id: 8,
      competition_id: competitionId,
      status: 'draft'
    });
    jest.spyOn(models.TeamMember, 'findOne').mockResolvedValue(null);
    jest.spyOn(models.TeamMember, 'findAll').mockResolvedValue([{ role: 'leader' }]);
    jest.spyOn(models.TeamMember, 'create').mockResolvedValue({ id: 11 });

    const response = await request(app)
      .patch('/api/invitations/14/accept')
      .set(authorized('mahasiswa', inviteeId));

    expect(response.status).toBe(200);
    expect(response.body.data.status).toBe('accepted');
    expect(models.TeamMember.create).toHaveBeenCalledWith(expect.objectContaining({
      team_id: 8,
      user_id: String(inviteeId),
      role: 'member',
      status: 'active'
    }), { transaction });
    expect(invitation.update).toHaveBeenCalledWith(
      expect.objectContaining({ status: 'accepted' }),
      { transaction }
    );
  });

  test('rejects a second accepted team invitation for the same competition', async () => {
    mockTransaction();
    const invitation = {
      id: 14,
      team_id: 8,
      invitee_id: inviteeId,
      status: 'pending',
      expired_at: new Date(Date.now() + 60_000)
    };
    jest.spyOn(models.TeamInvitation, 'findByPk').mockResolvedValue(invitation);
    jest.spyOn(models.User, 'findByPk').mockResolvedValue({ id: inviteeId, role: 'mahasiswa' });
    jest.spyOn(models.Team, 'findByPk').mockResolvedValue({
      id: 8,
      competition_id: competitionId,
      status: 'draft'
    });
    jest.spyOn(models.TeamMember, 'findOne').mockResolvedValue({ id: 9 });
    jest.spyOn(models.TeamMember, 'create').mockResolvedValue({ id: 11 });

    const response = await request(app)
      .patch('/api/invitations/14/accept')
      .set(authorized('mahasiswa', inviteeId));

    expect(response.status).toBe(409);
    expect(response.body.message).toMatch(/sudah menjadi anggota/i);
    expect(models.TeamMember.create).not.toHaveBeenCalled();
  });

  test('lists a student invitations and allows them to reject one', async () => {
    mockTransaction();
    const invitation = {
      id: 14,
      team_id: 8,
      invitee_id: inviteeId,
      status: 'pending',
      expired_at: new Date(Date.now() + 60_000),
      update: jest.fn(async (values) => Object.assign(invitation, values)),
      toJSON() {
        return {
          id: this.id,
          team_id: this.team_id,
          invitee_id: this.invitee_id,
          status: this.status,
          expired_at: this.expired_at,
          token: 'private-token'
        };
      }
    };
    jest.spyOn(models.TeamInvitation, 'update').mockResolvedValue([0]);
    jest.spyOn(models.TeamInvitation, 'findAll').mockResolvedValue([invitation]);
    jest.spyOn(models.TeamInvitation, 'findByPk').mockResolvedValue(invitation);

    const list = await request(app)
      .get('/api/invitations/me')
      .set(authorized('mahasiswa', inviteeId));
    const rejected = await request(app)
      .patch('/api/invitations/14/reject')
      .set(authorized('mahasiswa', inviteeId));

    expect(list.status).toBe(200);
    expect(list.body.data[0].token).toBeUndefined();
    expect(rejected.status).toBe(200);
    expect(rejected.body.data.status).toBe('rejected');
    expect(invitation.update).toHaveBeenCalledWith(
      expect.objectContaining({ status: 'rejected' }),
      { transaction }
    );
  });

  test('persetujuan tim yang diajukan mendaftarkan seluruh anggota aktif', async () => {
    mockTransaction();
    const team = {
      id: 8,
      competition_id: competitionId,
      name: 'Tim Inovator',
      leader_id: leaderId,
      status: 'pending_approval',
      update: jest.fn(async (values) => Object.assign(team, values))
    };
    const individualRegistration = {
      id: 21,
      team_id: null,
      registered_at: new Date('2026-12-01T10:00:00Z'),
      update: jest.fn(async (values) => Object.assign(individualRegistration, values))
    };
    jest.spyOn(models.Team, 'findByPk').mockResolvedValue(team);
    jest.spyOn(models.Competition, 'findByPk').mockResolvedValue({
      id: competitionId,
      status: 'registration_open',
      registration_deadline: new Date(Date.now() + 60_000)
    });
    jest.spyOn(models.TeamMember, 'findAll').mockResolvedValue([
      { user_id: leaderId, role: 'leader' },
      { user_id: inviteeId, role: 'member' }
    ]);
    jest.spyOn(models.TeamMember, 'findOne').mockResolvedValue(null);
    jest.spyOn(models.Registration, 'findOne')
      .mockResolvedValueOnce(individualRegistration)
      .mockResolvedValueOnce(null);
    jest.spyOn(models.Registration, 'create').mockResolvedValue({ id: 22 });
    jest.spyOn(models.TeamInvitation, 'update').mockResolvedValue([0]);
    jest.spyOn(models.Notification, 'create').mockResolvedValue({ id: 31 });

    const response = await request(app)
      .patch('/api/admin/teams/8/status')
      .set(authorized('admin_pka', 5))
      .send({ status: 'approved' });

    expect(response.status).toBe(200);
    expect(response.body.data.status).toBe('approved');
    expect(individualRegistration.update).toHaveBeenCalledWith(expect.objectContaining({
      participation_type: 'team',
      team_id: 8
    }), { transaction });
    expect(models.Registration.create).toHaveBeenCalledWith(expect.objectContaining({
      competition_id: competitionId,
      user_id: inviteeId,
      participation_type: 'team',
      team_id: 8,
      status: 'registered'
    }), { transaction });
    expect(team.update).toHaveBeenCalledWith(expect.objectContaining({
      status: 'approved',
      approved_by: '5'
    }), { transaction });
    expect(models.Notification.create).toHaveBeenCalledWith(expect.objectContaining({
      user_id: leaderId,
      title: 'Tim disetujui',
      type: 'team_approved'
    }), { transaction });
  });
});

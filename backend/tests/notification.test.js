process.env.JWT_SECRET = 'notification-test-access-secret-long-enough';
process.env.JWT_REFRESH_SECRET = 'notification-test-refresh-secret-long-enough';
process.env.NODE_ENV = 'test';

const jwt = require('jsonwebtoken');
const request = require('supertest');
const app = require('../src/app');
const models = require('../src/models');

const userId = '72';

function authorized(id = userId) {
  const token = jwt.sign({
    sub: String(id),
    role: 'mahasiswa',
    email: 'notifications@scap.test',
    type: 'access',
    sid: 'notification-test-session'
  }, process.env.JWT_SECRET);
  return { Authorization: `Bearer ${token}` };
}

describe('Notification API', () => {
  afterEach(() => jest.restoreAllMocks());

  test('returns only the current user notifications and exposes read state', async () => {
    jest.spyOn(models.Notification, 'findAll').mockResolvedValue([
      { id: 1, title: 'Undangan', message: 'Tim A', type: 'team_invitation', read_at: null, is_read: undefined }
    ]);

    const response = await request(app).get('/api/notifications').set(authorized());

    expect(response.status).toBe(200);
    expect(response.body.data[0].is_read).toBe(false);
    expect(models.Notification.findAll).toHaveBeenCalledWith(expect.objectContaining({
      where: { user_id: userId },
      limit: 50,
      order: [['created_at', 'DESC']]
    }));
  });

  test('returns unread count and marks all notifications read for the current user', async () => {
    jest.spyOn(models.Notification, 'count').mockResolvedValue(3);
    jest.spyOn(models.Notification, 'update').mockResolvedValue([3]);

    const countResponse = await request(app).get('/api/notifications/unread-count').set(authorized());
    const markResponse = await request(app).patch('/api/notifications/read-all').set(authorized());

    expect(countResponse.body.data).toEqual({ unread_count: 3 });
    expect(models.Notification.count).toHaveBeenCalledWith({
      where: { user_id: userId, read_at: null }
    });
    expect(markResponse.body.data).toEqual({ updated_count: 3 });
    expect(models.Notification.update).toHaveBeenCalledWith(
      { read_at: expect.any(Date) },
      { where: { user_id: userId, read_at: null } }
    );
  });

  test('marks a notification read only when it belongs to the current user', async () => {
    const notification = {
      id: 5,
      user_id: userId,
      read_at: null,
      update: jest.fn(async (values) => Object.assign(notification, values))
    };
    jest.spyOn(models.Notification, 'findOne').mockResolvedValue(notification);

    const response = await request(app)
      .patch('/api/notifications/5/read')
      .set(authorized());

    expect(response.status).toBe(200);
    expect(response.body.data.is_read).toBe(true);
    expect(notification.update).toHaveBeenCalledWith({ read_at: expect.any(Date) });
    expect(models.Notification.findOne).toHaveBeenCalledWith({
      where: { id: 5, user_id: userId }
    });
  });

  test('does not disclose or mark another user notification', async () => {
    jest.spyOn(models.Notification, 'findOne').mockResolvedValue(null);

    const response = await request(app)
      .patch('/api/notifications/5/read')
      .set(authorized());

    expect(response.status).toBe(404);
  });

  test('requires authentication', async () => {
    const response = await request(app).get('/api/notifications');

    expect(response.status).toBe(401);
  });
});

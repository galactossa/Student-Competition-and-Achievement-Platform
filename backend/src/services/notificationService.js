const { Notification } = require('../models');
const AppError = require('../utils/appError');

function serialize(notification) {
  const result = notification.toJSON ? notification.toJSON() : { ...notification };
  result.is_read = Boolean(result.read_at);
  return result;
}

async function createNotification(userId, title, message, type, data = null, transaction = null) {
  return Notification.create({
    user_id: userId,
    title,
    message,
    type,
    data
  }, transaction ? { transaction } : undefined);
}

async function getUserNotifications(userId) {
  const notifications = await Notification.findAll({
    where: { user_id: userId },
    order: [['created_at', 'DESC']],
    limit: 50
  });
  return notifications.map(serialize);
}

async function markAsRead(notificationId, userId) {
  const notification = await Notification.findOne({
    where: { id: notificationId, user_id: userId }
  });
  if (!notification) throw new AppError('Notifikasi tidak ditemukan.', 404);
  if (!notification.read_at) {
    await notification.update({ read_at: new Date() });
  }
  return serialize(notification);
}

async function markAllAsRead(userId) {
  const [updatedCount] = await Notification.update({
    read_at: new Date()
  }, {
    where: { user_id: userId, read_at: null }
  });
  return { updated_count: updatedCount };
}

async function getUnreadCount(userId) {
  return Notification.count({ where: { user_id: userId, read_at: null } });
}

module.exports = {
  createNotification,
  getUserNotifications,
  markAsRead,
  markAllAsRead,
  getUnreadCount
};

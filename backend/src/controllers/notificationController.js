const notificationService = require('../services/notificationService');
const { success } = require('../utils/response');

async function list(req, res, next) {
  try {
    return success(
      res,
      await notificationService.getUserNotifications(req.user.id),
      'Daftar notifikasi berhasil diambil.'
    );
  } catch (error) {
    return next(error);
  }
}

async function unreadCount(req, res, next) {
  try {
    return success(
      res,
      { unread_count: await notificationService.getUnreadCount(req.user.id) },
      'Jumlah notifikasi belum dibaca berhasil diambil.'
    );
  } catch (error) {
    return next(error);
  }
}

async function markAsRead(req, res, next) {
  try {
    return success(
      res,
      await notificationService.markAsRead(req.params.id, req.user.id),
      'Notifikasi ditandai sudah dibaca.'
    );
  } catch (error) {
    return next(error);
  }
}

async function markAllAsRead(req, res, next) {
  try {
    return success(
      res,
      await notificationService.markAllAsRead(req.user.id),
      'Semua notifikasi ditandai sudah dibaca.'
    );
  } catch (error) {
    return next(error);
  }
}

module.exports = { list, unreadCount, markAsRead, markAllAsRead };

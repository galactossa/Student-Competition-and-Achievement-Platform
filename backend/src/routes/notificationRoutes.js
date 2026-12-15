const express = require('express');
const { z } = require('zod');
const auth = require('../middlewares/auth');
const validate = require('../middlewares/validate');
const notificationController = require('../controllers/notificationController');

const router = express.Router();
const notificationIdSchema = z.object({
  id: z.coerce.number().int().positive('ID notifikasi tidak valid.')
});

router.use(auth);
router.get('/', notificationController.list);
router.get('/unread-count', notificationController.unreadCount);
router.patch('/read-all', notificationController.markAllAsRead);
router.patch(
  '/:id/read',
  validate(notificationIdSchema, 'params'),
  notificationController.markAsRead
);

module.exports = router;

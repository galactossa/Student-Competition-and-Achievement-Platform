const express = require('express');
const auth = require('../middlewares/auth');
const role = require('../middlewares/role');
const validate = require('../middlewares/validate');
const invitationController = require('../controllers/invitationController');
const { invitationIdSchema } = require('../validators/invitationValidator');

const router = express.Router();
const studentOnly = [auth, role('mahasiswa')];

router.get('/me', ...studentOnly, invitationController.listMine);
router.patch(
  '/:id/accept',
  ...studentOnly,
  validate(invitationIdSchema, 'params'),
  invitationController.accept
);
router.patch(
  '/:id/reject',
  ...studentOnly,
  validate(invitationIdSchema, 'params'),
  invitationController.reject
);

module.exports = router;

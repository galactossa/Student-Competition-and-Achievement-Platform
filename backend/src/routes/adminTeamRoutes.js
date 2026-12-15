const express = require('express');
const auth = require('../middlewares/auth');
const role = require('../middlewares/role');
const validate = require('../middlewares/validate');
const teamController = require('../controllers/teamController');
const invitationController = require('../controllers/invitationController');
const { teamIdSchema, teamStatusSchema } = require('../validators/teamValidator');

const router = express.Router();
const adminOnly = [auth, role('admin_pka', 'super_admin')];

router.get('/teams', ...adminOnly, teamController.listAll);
router.patch(
  '/teams/:id/status',
  ...adminOnly,
  validate(teamIdSchema, 'params'),
  validate(teamStatusSchema),
  teamController.updateStatus
);
router.get('/invitations', ...adminOnly, invitationController.listAll);

module.exports = router;

const express = require('express');
const auth = require('../middlewares/auth');
const role = require('../middlewares/role');
const validate = require('../middlewares/validate');
const mentorController = require('../controllers/mentorController');
const {
  assignmentIdSchema,
  teamIdSchema,
  teamIdParamSchema,
  assignMentorSchema,
  mentorNoteSchema
} = require('../validators/mentorValidator');

const router = express.Router();
const adminOnly = [auth, role('admin_pka', 'super_admin')];
const mentorOrAdmin = [auth, role('verifier', 'admin_pka', 'super_admin', 'pembina')];

router.get('/admin/teams/pending-mentor', ...adminOnly, mentorController.listPendingTeams);
router.get('/admin/teams/mentor-assignments', ...adminOnly, mentorController.listAssignments);
router.get('/admin/users/mentors', ...adminOnly, mentorController.listMentors);
router.post(
  '/admin/teams/:id/assign-mentor',
  ...adminOnly,
  validate(teamIdSchema, 'params'),
  validate(assignMentorSchema),
  mentorController.assign
);
router.delete(
  '/admin/mentor-assignments/:id',
  ...adminOnly,
  validate(assignmentIdSchema, 'params'),
  mentorController.removeAssignment
);

router.get('/mentor/teams', ...mentorOrAdmin, mentorController.listTeams);
router.get(
  '/mentor/teams/:teamId/notes',
  ...mentorOrAdmin,
  validate(teamIdParamSchema, 'params'),
  mentorController.listNotes
);
router.post(
  '/mentor/teams/:teamId/notes',
  ...mentorOrAdmin,
  validate(teamIdParamSchema, 'params'),
  validate(mentorNoteSchema),
  mentorController.createNote
);

module.exports = router;

const express = require('express');
const auth = require('../middlewares/auth');
const role = require('../middlewares/role');
const validate = require('../middlewares/validate');
const teamController = require('../controllers/teamController');
const {
  uploadTeamDocument,
  uploadTeamLogo,
  validateTeamUpload
} = require('../middlewares/teamUpload');
const {
  changeLeaderSchema,
  createTeamSchema,
  inviteTeamMemberSchema,
  teamDocumentSchema,
  teamDocumentParamSchema,
  teamIdParamSchema,
  teamIdSchema,
  updateTeamSchema,
  teamMemberParamSchema
} = require('../validators/teamValidator');

const router = express.Router();
const studentOnly = [auth, role('mahasiswa')];

router.get('/me', ...studentOnly, teamController.listMine);
router.post('/', ...studentOnly, validate(createTeamSchema), teamController.create);
router.post(
  '/:id/invite',
  ...studentOnly,
  validate(teamIdSchema, 'params'),
  validate(inviteTeamMemberSchema),
  teamController.invite
);
router.patch(
  '/:teamId/submit',
  ...studentOnly,
  validate(teamIdParamSchema, 'params'),
  teamController.submitForApproval
);
router.delete(
  '/:teamId/members/:userId',
  ...studentOnly,
  validate(teamMemberParamSchema, 'params'),
  teamController.removeMember
);
router.patch(
  '/:teamId/leader',
  ...studentOnly,
  validate(teamIdParamSchema, 'params'),
  validate(changeLeaderSchema),
  teamController.changeLeader
);
router.patch(
  '/:teamId',
  ...studentOnly,
  validate(teamIdParamSchema, 'params'),
  uploadTeamLogo,
  validateTeamUpload(updateTeamSchema),
  teamController.updateTeam
);
router.get(
  '/:teamId/documents',
  ...studentOnly,
  validate(teamIdParamSchema, 'params'),
  teamController.listDocuments
);
router.post(
  '/:teamId/documents',
  ...studentOnly,
  validate(teamIdParamSchema, 'params'),
  uploadTeamDocument,
  validateTeamUpload(teamDocumentSchema),
  teamController.addDocument
);
router.get(
  '/:teamId/documents/:docId/file',
  ...studentOnly,
  validate(teamDocumentParamSchema, 'params'),
  teamController.getDocumentFile
);
router.delete(
  '/:teamId/documents/:docId',
  ...studentOnly,
  validate(teamDocumentParamSchema, 'params'),
  teamController.deleteDocument
);

module.exports = router;

const express = require('express');
const AppError = require('../utils/appError');
const auth = require('../middlewares/auth');
const role = require('../middlewares/role');
const { removeAchievementUploads, uploadAchievementDocuments } = require('../middlewares/achievementUpload');
const achievementController = require('../controllers/achievementController');
const {
  achievementDocumentParamsSchema,
  achievementIdSchema,
  achievementInputSchema
} = require('../validators/achievementValidator');

const router = express.Router();
const studentOnly = [auth, role('mahasiswa')];
const documentReaders = [auth, role('mahasiswa', 'admin_pka', 'super_admin', 'verifier')];

function validateParams(schema) {
  return (req, _res, next) => {
    const result = schema.safeParse(req.params);
    if (!result.success) return next(new AppError('Parameter prestasi tidak valid.', 422));
    req.params = result.data;
    return next();
  };
}

function validateAchievementBody(req, _res, next) {
  const result = achievementInputSchema.safeParse(req.body);
  if (!result.success) {
    try {
      removeAchievementUploads(req);
    } catch (error) {
      return next(error);
    }
    return next(new AppError('Data klaim prestasi belum valid.', 422, result.error.issues.map((issue) => ({
      field: issue.path.join('.'),
      message: issue.message
    }))));
  }
  req.body = result.data;
  return next();
}

router.get('/me', ...studentOnly, achievementController.listMine);
router.get('/competitions', ...studentOnly, achievementController.listCompetitions);
router.get(
  '/:id/documents/:documentType',
  ...documentReaders,
  validateParams(achievementDocumentParamsSchema),
  achievementController.getPrivateDocument
);
router.post(
  '/',
  ...studentOnly,
  uploadAchievementDocuments,
  validateAchievementBody,
  achievementController.create
);
router.put(
  '/:id',
  ...studentOnly,
  validateParams(achievementIdSchema),
  uploadAchievementDocuments,
  validateAchievementBody,
  achievementController.resubmit
);

module.exports = router;

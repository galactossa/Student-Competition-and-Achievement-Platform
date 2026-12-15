const express = require('express');
const AppError = require('../utils/appError');
const auth = require('../middlewares/auth');
const role = require('../middlewares/role');
const validate = require('../middlewares/validate');
const achievementController = require('../controllers/achievementController');
const {
  achievementIdSchema,
  achievementVerificationSchema
} = require('../validators/achievementValidator');

const router = express.Router();
router.use(auth, role('admin_pka', 'super_admin', 'verifier'));

function validateId(req, _res, next) {
  const result = achievementIdSchema.safeParse(req.params);
  if (!result.success) return next(new AppError('ID prestasi tidak valid.', 422));
  req.params.id = result.data.id;
  return next();
}

router.get('/', achievementController.listForVerification);
router.patch(
  '/:id/verify',
  validateId,
  validate(achievementVerificationSchema),
  achievementController.verify
);

module.exports = router;

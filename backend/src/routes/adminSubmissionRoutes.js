const express = require('express');
const AppError = require('../utils/appError');
const auth = require('../middlewares/auth');
const role = require('../middlewares/role');
const validate = require('../middlewares/validate');
const submissionController = require('../controllers/submissionController');
const { submissionIdSchema, submissionStatusSchema } = require('../validators/submissionValidator');

const router = express.Router();
router.use(auth, role('admin_pka', 'super_admin'));

function validateId(req, _res, next) {
  const result = submissionIdSchema.safeParse(req.params);
  if (!result.success) return next(new AppError('ID submission tidak valid.', 422));
  req.params.id = result.data.id;
  return next();
}

router.get('/', submissionController.listAll);
router.patch(
  '/:id/status',
  validateId,
  validate(submissionStatusSchema),
  submissionController.updateStatus
);

module.exports = router;

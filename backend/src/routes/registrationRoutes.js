const express = require('express');
const AppError = require('../utils/appError');
const auth = require('../middlewares/auth');
const role = require('../middlewares/role');
const validate = require('../middlewares/validate');
const registrationController = require('../controllers/registrationController');
const {
  createRegistrationSchema,
  registrationIdSchema,
  registrationStatusSchema
} = require('../validators/registrationValidator');

const router = express.Router();
const studentOnly = [auth, role('mahasiswa')];
const adminOnly = [auth, role('admin_pka', 'super_admin')];

function validateId(req, _res, next) {
  const result = registrationIdSchema.safeParse(req.params);
  if (!result.success) return next(new AppError('ID pendaftaran tidak valid.', 422));
  req.params.id = result.data.id;
  return next();
}

router.get('/me', ...studentOnly, registrationController.listMine);
router.get('/', ...adminOnly, registrationController.listAll);
router.post('/', ...studentOnly, validate(createRegistrationSchema), registrationController.create);
router.patch(
  '/:id/status',
  ...adminOnly,
  validateId,
  validate(registrationStatusSchema),
  registrationController.updateStatus
);

module.exports = router;

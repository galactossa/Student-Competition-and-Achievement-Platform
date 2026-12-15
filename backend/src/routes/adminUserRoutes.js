const express = require('express');
const auth = require('../middlewares/auth');
const role = require('../middlewares/role');
const validate = require('../middlewares/validate');
const adminUserController = require('../controllers/adminUserController');
const {
  idSchema,
  listQuerySchema,
  roleSchema,
  statusSchema
} = require('../validators/adminUserValidator');

const router = express.Router();
router.use(auth, role('super_admin'));

router.get('/', validate(listQuerySchema, 'query'), adminUserController.list);
router.patch('/:id/role', validate(idSchema, 'params'), validate(roleSchema), adminUserController.updateRole);
router.patch('/:id/status', validate(idSchema, 'params'), validate(statusSchema), adminUserController.updateStatus);
router.delete('/:id', validate(idSchema, 'params'), adminUserController.remove);

module.exports = router;

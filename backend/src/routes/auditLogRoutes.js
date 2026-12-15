const express = require('express');
const auth = require('../middlewares/auth');
const role = require('../middlewares/role');
const auditLogController = require('../controllers/auditLogController');

const router = express.Router();
router.get('/', auth, role('admin_pka', 'super_admin'), auditLogController.list);

module.exports = router;

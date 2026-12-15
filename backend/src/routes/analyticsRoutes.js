const express = require('express');
const auth = require('../middlewares/auth');
const role = require('../middlewares/role');
const analyticsController = require('../controllers/analyticsController');

const router = express.Router();
router.get('/', auth, role('admin_pka', 'super_admin', 'verifier', 'pimpinan', 'prodi'), analyticsController.getAnalytics);

module.exports = router;

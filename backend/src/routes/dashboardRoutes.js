const express = require('express');
const auth = require('../middlewares/auth');
const role = require('../middlewares/role');
const dashboardController = require('../controllers/dashboardController');

const router = express.Router();

router.get('/student', auth, role('mahasiswa'), dashboardController.student);
router.get('/readonly', auth, role('verifier', 'pimpinan', 'prodi'), dashboardController.readonly);
router.get(
  '/admin',
  auth,
  role('admin_pka', 'super_admin', 'verifier', 'pimpinan', 'prodi'),
  dashboardController.admin
);

module.exports = router;

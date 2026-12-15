const express = require('express');
const auth = require('../middlewares/auth');
const role = require('../middlewares/role');
const pembinaController = require('../controllers/pembinaController');

const router = express.Router();
router.get('/profile', auth, role('pembina'), pembinaController.getProfile);

module.exports = router;

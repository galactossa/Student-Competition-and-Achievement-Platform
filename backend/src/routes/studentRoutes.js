const express = require('express');
const AppError = require('../utils/appError');
const auth = require('../middlewares/auth');
const role = require('../middlewares/role');
const studentController = require('../controllers/studentController');
const {
  removeStudentPhotoUpload,
  uploadStudentPhoto
} = require('../middlewares/studentProfileUpload');
const { updateStudentProfileSchema } = require('../validators/studentValidator');

const router = express.Router();
router.use(auth, role('mahasiswa'));

function validateProfile(req, _res, next) {
  const result = updateStudentProfileSchema.safeParse(req.body);
  if (!result.success) {
    try {
      removeStudentPhotoUpload(req);
    } catch (error) {
      return next(error);
    }
    return next(new AppError('Data profil belum valid.', 422, result.error.issues.map((issue) => ({
      field: issue.path.join('.'),
      message: issue.message
    }))));
  }
  req.body = result.data;
  return next();
}

router.get('/me/photo', studentController.getMyPhoto);
router.put('/me', uploadStudentPhoto, validateProfile, studentController.updateProfile);

module.exports = router;

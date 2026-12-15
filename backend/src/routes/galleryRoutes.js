const express = require('express');
const AppError = require('../utils/appError');
const auth = require('../middlewares/auth');
const role = require('../middlewares/role');
const { removeGalleryUpload, uploadGalleryImage } = require('../middlewares/galleryUpload');
const galleryController = require('../controllers/galleryController');
const { createGallerySchema, galleryIdSchema } = require('../validators/galleryValidator');

const router = express.Router();
const adminOnly = [auth, role('admin_pka', 'super_admin')];

function validateUpload(req, _res, next) {
  const result = createGallerySchema.safeParse(req.body);
  if (!result.success) {
    try {
      removeGalleryUpload(req);
    } catch (error) {
      return next(error);
    }
    return next(new AppError('Data yang dikirim belum valid.', 422, result.error.issues.map((issue) => ({
      field: issue.path.join('.'),
      message: issue.message
    }))));
  }
  req.body = result.data;
  return next();
}

function validateId(req, _res, next) {
  const result = galleryIdSchema.safeParse(req.params);
  if (!result.success) return next(new AppError('ID foto tidak valid.', 422));
  req.params.id = result.data.id;
  return next();
}

router.get('/', ...adminOnly, galleryController.listAdmin);
router.post('/', ...adminOnly, uploadGalleryImage, validateUpload, galleryController.create);
router.delete('/:id', ...adminOnly, validateId, galleryController.remove);

module.exports = router;

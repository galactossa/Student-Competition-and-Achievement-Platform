const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const multer = require('multer');
const AppError = require('../utils/appError');

const uploadDirectory = path.resolve(__dirname, '../../uploads/gallery');
fs.mkdirSync(uploadDirectory, { recursive: true });

const allowedTypes = new Map([
  ['image/jpeg', '.jpg'],
  ['image/png', '.png']
]);

const uploader = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, callback) => callback(null, uploadDirectory),
    filename: (_req, file, callback) => {
      const extension = allowedTypes.get(file.mimetype);
      if (!extension) return callback(new AppError('Foto harus berformat JPG atau PNG.', 422));
      const random = crypto.randomBytes(6).toString('hex');
      return callback(null, `gallery-${Date.now()}-${random}${extension}`);
    }
  }),
  limits: { fileSize: 2 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, callback) => {
    if (!allowedTypes.has(file.mimetype)) {
      return callback(new AppError('Foto harus berformat JPG atau PNG.', 422));
    }
    return callback(null, true);
  }
}).single('image');

function removeGalleryUpload(req) {
  if (!req.file?.path) return;
  try {
    fs.unlinkSync(req.file.path);
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
}

function uploadGalleryImage(req, res, next) {
  uploader(req, res, (error) => {
    if (error) {
      try {
        removeGalleryUpload(req);
      } catch (cleanupError) {
        return next(cleanupError);
      }
      if (error instanceof multer.MulterError) {
        const message = error.code === 'LIMIT_FILE_SIZE'
          ? 'Ukuran foto maksimal 2 MB.'
          : 'Jumlah file foto tidak sesuai.';
        return next(new AppError(message, 422));
      }
      return next(error);
    }
    return next();
  });
}

module.exports = { removeGalleryUpload, uploadGalleryImage };

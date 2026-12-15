const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const multer = require('multer');
const AppError = require('../utils/appError');

const uploadDirectory = path.resolve(__dirname, '../../uploads/students');
fs.mkdirSync(uploadDirectory, { recursive: true });

const allowedTypes = new Map([
  ['image/jpeg', ['.jpg', '.jpeg']],
  ['image/png', ['.png']]
]);

const uploader = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, callback) => callback(null, uploadDirectory),
    filename: (_req, file, callback) => {
      const extensions = allowedTypes.get(file.mimetype);
      const originalExtension = path.extname(file.originalname).toLowerCase();
      if (!extensions?.includes(originalExtension)) {
        return callback(new AppError('Foto profil harus berformat JPG atau PNG.', 422));
      }
      const random = crypto.randomBytes(8).toString('hex');
      return callback(null, `student-${Date.now()}-${random}${originalExtension}`);
    }
  }),
  limits: { fileSize: 2 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, callback) => {
    const extensions = allowedTypes.get(file.mimetype);
    if (!extensions?.includes(path.extname(file.originalname).toLowerCase())) {
      return callback(new AppError('Foto profil harus berformat JPG atau PNG.', 422));
    }
    return callback(null, true);
  }
}).single('photo');

function removeStudentPhotoUpload(req) {
  if (!req.file?.path) return;
  try {
    fs.unlinkSync(req.file.path);
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
}

function hasExpectedSignature(file) {
  const signature = fs.readFileSync(file.path).subarray(0, 8);
  if (file.mimetype === 'image/png') return signature.toString('hex') === '89504e470d0a1a0a';
  return signature.subarray(0, 3).toString('hex') === 'ffd8ff';
}

function uploadStudentPhoto(req, res, next) {
  uploader(req, res, (error) => {
    if (error) {
      try {
        removeStudentPhotoUpload(req);
      } catch (cleanupError) {
        return next(cleanupError);
      }
      if (error instanceof multer.MulterError) {
        const message = error.code === 'LIMIT_FILE_SIZE'
          ? 'Ukuran foto profil maksimal 2 MB.'
          : 'Jumlah file foto tidak sesuai.';
        return next(new AppError(message, 422));
      }
      return next(error);
    }

    try {
      if (req.file && !hasExpectedSignature(req.file)) {
        removeStudentPhotoUpload(req);
        return next(new AppError('Isi foto tidak sesuai dengan format JPG atau PNG.', 422));
      }
    } catch (signatureError) {
      try {
        removeStudentPhotoUpload(req);
      } catch (cleanupError) {
        return next(cleanupError);
      }
      return next(signatureError);
    }
    return next();
  });
}

module.exports = { removeStudentPhotoUpload, uploadStudentPhoto };

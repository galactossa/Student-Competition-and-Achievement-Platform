const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const multer = require('multer');
const AppError = require('../utils/appError');

const uploadDirectory = path.resolve(__dirname, '../../uploads/achievements');
fs.mkdirSync(uploadDirectory, { recursive: true });

const allowedTypes = new Map([
  ['image/jpeg', ['.jpg', '.jpeg']],
  ['image/png', ['.png']],
  ['application/pdf', ['.pdf']]
]);

const uploader = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, callback) => callback(null, uploadDirectory),
    filename: (_req, file, callback) => {
      const extensions = allowedTypes.get(file.mimetype);
      const originalExtension = path.extname(file.originalname).toLowerCase();
      if (!extensions?.includes(originalExtension)) {
        return callback(new AppError('Dokumen harus berformat JPG, PNG, atau PDF.', 422));
      }
      const random = crypto.randomBytes(10).toString('hex');
      return callback(null, `achievement-${Date.now()}-${random}${originalExtension}`);
    }
  }),
  limits: { fileSize: 5 * 1024 * 1024, files: 2 },
  fileFilter: (_req, file, callback) => {
    const extensions = allowedTypes.get(file.mimetype);
    if (!extensions?.includes(path.extname(file.originalname).toLowerCase())) {
      return callback(new AppError('Dokumen harus berformat JPG, PNG, atau PDF.', 422));
    }
    return callback(null, true);
  }
}).fields([
  { name: 'certificate_file', maxCount: 1 },
  { name: 'evidence_file', maxCount: 1 }
]);

function getUploadedFiles(req) {
  return Object.values(req.files || {}).flat();
}

function removeAchievementUploads(req) {
  getUploadedFiles(req).forEach((file) => {
    if (!file.path) return;
    try {
      fs.unlinkSync(file.path);
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
    }
  });
}

function hasExpectedSignature(file) {
  const buffer = fs.readFileSync(file.path).subarray(0, 8);
  if (file.mimetype === 'application/pdf') return buffer.subarray(0, 5).toString() === '%PDF-';
  if (file.mimetype === 'image/png') return buffer.toString('hex') === '89504e470d0a1a0a';
  return buffer.subarray(0, 3).toString('hex') === 'ffd8ff';
}

function uploadAchievementDocuments(req, res, next) {
  uploader(req, res, (error) => {
    if (error) {
      try {
        removeAchievementUploads(req);
      } catch (cleanupError) {
        return next(cleanupError);
      }
      if (error instanceof multer.MulterError) {
        const message = error.code === 'LIMIT_FILE_SIZE'
          ? 'Ukuran setiap dokumen maksimal 5 MB.'
          : 'Jumlah file dokumen tidak sesuai.';
        return next(new AppError(message, 422));
      }
      return next(error);
    }

    try {
      const invalidFile = getUploadedFiles(req).find((file) => !hasExpectedSignature(file));
      if (invalidFile) {
        removeAchievementUploads(req);
        return next(new AppError('Isi dokumen tidak sesuai dengan format JPG, PNG, atau PDF.', 422));
      }
    } catch (signatureError) {
      try {
        removeAchievementUploads(req);
      } catch (cleanupError) {
        return next(cleanupError);
      }
      return next(signatureError);
    }
    return next();
  });
}

module.exports = { getUploadedFiles, removeAchievementUploads, uploadAchievementDocuments };

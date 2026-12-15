const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const multer = require('multer');
const AppError = require('../utils/appError');

const uploadDirectory = path.resolve(__dirname, '../../uploads/submissions');
fs.mkdirSync(uploadDirectory, { recursive: true });

const allowedTypes = new Map([
  ['application/pdf', '.pdf'],
  ['application/zip', '.zip'],
  ['application/x-zip-compressed', '.zip']
]);

const uploader = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, callback) => callback(null, uploadDirectory),
    filename: (_req, file, callback) => {
      const extension = allowedTypes.get(file.mimetype);
      if (!extension) return callback(new AppError('Lampiran harus berformat PDF atau ZIP.', 422));
      const random = crypto.randomBytes(10).toString('hex');
      return callback(null, `submission-${Date.now()}-${random}${extension}`);
    }
  }),
  limits: { fileSize: 10 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, callback) => {
    const extension = allowedTypes.get(file.mimetype);
    if (!extension || path.extname(file.originalname).toLowerCase() !== extension) {
      return callback(new AppError('Lampiran harus berformat PDF atau ZIP.', 422));
    }
    return callback(null, true);
  }
}).single('file');

function removeSubmissionUpload(req) {
  if (!req.file?.path) return;
  try {
    fs.unlinkSync(req.file.path);
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
}

function hasExpectedSignature(file) {
  const buffer = fs.readFileSync(file.path);
  if (file.mimetype === 'application/pdf') return buffer.subarray(0, 5).toString() === '%PDF-';
  return buffer.subarray(0, 4).toString('hex') === '504b0304'
    || buffer.subarray(0, 4).toString('hex') === '504b0506'
    || buffer.subarray(0, 4).toString('hex') === '504b0708';
}

function uploadSubmissionFile(req, _res, next) {
  uploader(req, _res, (error) => {
    if (error) {
      try {
        removeSubmissionUpload(req);
      } catch (cleanupError) {
        return next(cleanupError);
      }
      if (error instanceof multer.MulterError) {
        const message = error.code === 'LIMIT_FILE_SIZE'
          ? 'Ukuran lampiran maksimal 10 MB.'
          : 'Jumlah lampiran tidak sesuai.';
        return next(new AppError(message, 422));
      }
      return next(error);
    }

    let signatureIsValid = true;
    try {
      if (req.file) signatureIsValid = hasExpectedSignature(req.file);
    } catch (signatureError) {
      try {
        removeSubmissionUpload(req);
      } catch (cleanupError) {
        return next(cleanupError);
      }
      return next(signatureError);
    }

    if (!signatureIsValid) {
      try {
        removeSubmissionUpload(req);
      } catch (cleanupError) {
        return next(cleanupError);
      }
      return next(new AppError('Isi lampiran tidak sesuai dengan format PDF atau ZIP.', 422));
    }
    return next();
  });
}

module.exports = { removeSubmissionUpload, uploadSubmissionFile };

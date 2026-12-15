const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const multer = require('multer');
const AppError = require('../utils/appError');

const documentDirectory = path.resolve(__dirname, '../../uploads/team-documents');
const logoDirectory = path.resolve(__dirname, '../../uploads/team-logos');
fs.mkdirSync(documentDirectory, { recursive: true });
fs.mkdirSync(logoDirectory, { recursive: true });

const allowedTypes = new Map([
  ['image/jpeg', ['.jpg', '.jpeg']],
  ['image/png', ['.png']],
  ['application/pdf', ['.pdf']]
]);

function hasExpectedSignature(file) {
  const signature = fs.readFileSync(file.path).subarray(0, 8);
  if (file.mimetype === 'application/pdf') return signature.subarray(0, 5).toString() === '%PDF-';
  if (file.mimetype === 'image/png') return signature.toString('hex') === '89504e470d0a1a0a';
  return signature.subarray(0, 3).toString('hex') === 'ffd8ff';
}

function removeTeamUpload(req) {
  if (!req.file?.path) return;
  try {
    fs.unlinkSync(req.file.path);
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
}

function createUploader(field, maxSize, destination, prefix, imageOnly = false) {
  const types = imageOnly
    ? new Map([...allowedTypes].filter(([mime]) => mime.startsWith('image/')))
    : allowedTypes;
  return multer({
    storage: multer.diskStorage({
      destination: (_req, _file, callback) => callback(null, destination),
      filename: (_req, file, callback) => {
        const extension = path.extname(file.originalname).toLowerCase();
        if (!types.get(file.mimetype)?.includes(extension)) {
          return callback(new AppError(
            imageOnly ? 'Logo tim harus berformat JPG atau PNG.' : 'Dokumen tim harus berformat PDF, JPG, atau PNG.',
            422
          ));
        }
        return callback(null, `${prefix}-${Date.now()}-${crypto.randomBytes(10).toString('hex')}${extension}`);
      }
    }),
    limits: { fileSize: maxSize, files: 1 },
    fileFilter: (_req, file, callback) => {
      if (!types.get(file.mimetype)?.includes(path.extname(file.originalname).toLowerCase())) {
        return callback(new AppError(
          imageOnly ? 'Logo tim harus berformat JPG atau PNG.' : 'Dokumen tim harus berformat PDF, JPG, atau PNG.',
          422
        ));
      }
      return callback(null, true);
    }
  }).single(field);
}

function handleUpload(uploader, req, res, next, label, maxSize) {
  uploader(req, res, (error) => {
    if (error) {
      try {
        removeTeamUpload(req);
      } catch (cleanupError) {
        return next(cleanupError);
      }
      if (error instanceof multer.MulterError) {
        const message = error.code === 'LIMIT_FILE_SIZE'
          ? `Ukuran ${label} maksimal ${maxSize / (1024 * 1024)} MB.`
          : 'Jumlah file yang diunggah tidak sesuai.';
        return next(new AppError(message, 422));
      }
      return next(error);
    }

    try {
      if (req.file && !hasExpectedSignature(req.file)) {
        removeTeamUpload(req);
        return next(new AppError('Isi file tidak sesuai dengan format yang diizinkan.', 422));
      }
    } catch (signatureError) {
      try {
        removeTeamUpload(req);
      } catch (cleanupError) {
        return next(cleanupError);
      }
      return next(signatureError);
    }
    return next();
  });
}

const logoUploader = createUploader('logo', 1024 * 1024, logoDirectory, 'team-logo', true);
const documentUploader = createUploader('document', 5 * 1024 * 1024, documentDirectory, 'team-document');

function uploadTeamLogo(req, res, next) {
  return handleUpload(logoUploader, req, res, next, 'logo tim', 1024 * 1024);
}

function uploadTeamDocument(req, res, next) {
  return handleUpload(documentUploader, req, res, next, 'dokumen', 5 * 1024 * 1024);
}

function validateTeamUpload(schema) {
  return (req, _res, next) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      try {
        removeTeamUpload(req);
      } catch (cleanupError) {
        return next(cleanupError);
      }
      return next(new AppError(
        'Data yang dikirim belum valid.',
        422,
        result.error.issues.map((issue) => ({
          field: issue.path.join('.'),
          message: issue.message
        }))
      ));
    }
    req.body = result.data;
    return next();
  };
}

module.exports = {
  removeTeamUpload,
  uploadTeamDocument,
  uploadTeamLogo,
  validateTeamUpload
};

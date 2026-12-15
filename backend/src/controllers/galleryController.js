const galleryService = require('../services/galleryService');
const { success } = require('../utils/response');
const { removeGalleryUpload } = require('../middlewares/galleryUpload');

function handleCreateError(req, error, next) {
  if (!error.operationCommitted) {
    try {
      removeGalleryUpload(req);
    } catch (cleanupError) {
      return next(cleanupError);
    }
  }
  return next(error);
}

async function create(req, res, next) {
  try {
    const gallery = await galleryService.create(req, req.body, req.file);
    return success(res, gallery, 'Foto galeri berhasil diunggah.', 201);
  } catch (error) {
    return handleCreateError(req, error, next);
  }
}

async function listAdmin(_req, res, next) {
  try {
    return success(res, await galleryService.listAdmin(), 'Daftar galeri berhasil diambil.');
  } catch (error) {
    return next(error);
  }
}

async function listPublic(_req, res, next) {
  try {
    return success(res, await galleryService.listPublic(), 'Daftar galeri berhasil diambil.');
  } catch (error) {
    return next(error);
  }
}

async function remove(req, res, next) {
  try {
    await galleryService.remove(req.params.id);
    return success(res, null, 'Foto galeri berhasil dihapus.');
  } catch (error) {
    return next(error);
  }
}

module.exports = { create, listAdmin, listPublic, remove };

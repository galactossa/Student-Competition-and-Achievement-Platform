const fs = require('fs/promises');
const path = require('path');
const { Competition, Gallery, User } = require('../models');
const AppError = require('../utils/appError');

const uploadDirectory = path.resolve(__dirname, '../../uploads/gallery');

function publicImagePath(filename) {
  return `/uploads/gallery/${filename}`;
}

function galleryImageFile(imageUrl) {
  const prefix = '/uploads/gallery/';
  if (typeof imageUrl !== 'string' || !imageUrl.startsWith(prefix)) return null;
  const filename = imageUrl.slice(prefix.length);
  if (!filename || path.basename(filename) !== filename) return null;
  const filePath = path.resolve(uploadDirectory, filename);
  return path.dirname(filePath) === uploadDirectory ? filePath : null;
}

async function removeImage(imageUrl) {
  const filePath = galleryImageFile(imageUrl);
  if (!filePath) return;
  try {
    await fs.unlink(filePath);
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
}

async function listAdmin() {
  return Gallery.findAll({
    include: [
      { model: Competition, as: 'competition', attributes: ['id', 'name'] },
      { model: User, as: 'uploader', attributes: ['id', 'name'] }
    ],
    order: [['created_at', 'DESC']]
  });
}

async function listPublic() {
  return Gallery.findAll({
    attributes: ['id', 'title', 'description', 'image_url', 'created_at'],
    include: [{ model: Competition, as: 'competition', attributes: ['id', 'name'] }],
    order: [['created_at', 'DESC']]
  });
}

async function create(req, input, file) {
  if (!file) throw new AppError('Foto wajib diunggah.', 422);
  if (input.competition_id) {
    const competition = await Competition.findByPk(input.competition_id);
    if (!competition) throw new AppError('Kompetisi tidak ditemukan.', 422);
  }
  return Gallery.create({
    title: input.title,
    description: input.description || null,
    image_url: publicImagePath(file.filename),
    competition_id: input.competition_id || null,
    uploaded_by: req.user.id
  });
}

async function remove(id) {
  const gallery = await Gallery.findByPk(id);
  if (!gallery) throw new AppError('Foto galeri tidak ditemukan.', 404);
  await gallery.destroy();
  await removeImage(gallery.image_url);
}

module.exports = { create, listAdmin, listPublic, remove };

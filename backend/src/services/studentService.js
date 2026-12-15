const fs = require('fs/promises');
const path = require('path');
const crypto = require('crypto');
const slugify = require('slugify');
const { UniqueConstraintError } = require('sequelize');
const { Student, User } = require('../models');
const AppError = require('../utils/appError');

const uploadDirectory = path.resolve(__dirname, '../../uploads/students');
const mimeTypes = { '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png' };

function safePhotoPath(photoUrl) {
  const prefix = '/uploads/students/';
  if (typeof photoUrl !== 'string' || !photoUrl.startsWith(prefix)) return null;
  const filename = photoUrl.slice(prefix.length);
  if (!filename || path.basename(filename) !== filename || !mimeTypes[path.extname(filename).toLowerCase()]) {
    return null;
  }
  const filePath = path.resolve(uploadDirectory, filename);
  return path.dirname(filePath) === uploadDirectory ? filePath : null;
}

async function publicPhoto(student) {
  const filePath = safePhotoPath(student?.photo_url);
  if (!filePath) throw new AppError('Foto profil tidak tersedia.', 404);
  try {
    const stat = await fs.lstat(filePath);
    if (!stat.isFile()) throw new AppError('Foto profil tidak tersedia.', 404);
  } catch (error) {
    if (error.code === 'ENOENT') throw new AppError('Foto profil tidak tersedia.', 404);
    throw error;
  }
  return { filePath, mimeType: mimeTypes[path.extname(filePath).toLowerCase()] };
}

function generateStudentSlug(name) {
  const base = slugify(name, { lower: true, strict: true, trim: true }) || 'mahasiswa';
  const suffix = crypto.randomBytes(10).toString('hex');
  return `${base.slice(0, 79).replace(/-+$/g, '') || 'mahasiswa'}-${suffix}`;
}

function serializeStudent(student) {
  return {
    id: student.id,
    nim: student.nim,
    program_studi: student.program_studi,
    angkatan: student.angkatan,
    phone: student.phone,
    bio: student.bio,
    is_public: student.is_public,
    slug: student.slug,
    photo_url: student.photo_url ? '/api/students/me/photo' : null
  };
}

async function updateProfile(userId, input, file) {
  const user = await User.findByPk(userId, { attributes: ['id', 'name'] });
  if (!user) throw new AppError('Akun tidak ditemukan.', 404);

  let student = await Student.findOne({ where: { user_id: userId } });
  const identityProvided = input.nim !== undefined;
  if (!student && !identityProvided) {
    throw new AppError('Lengkapi NIM, program studi, dan angkatan untuk membuat profil mahasiswa.', 409);
  }

  const oldPhotoUrl = student?.photo_url || null;
  const values = {
    ...(input.bio !== undefined ? { bio: input.bio } : {}),
    ...(input.phone !== undefined ? { phone: input.phone } : {}),
    ...(input.is_public !== undefined ? { is_public: input.is_public } : {}),
    ...(identityProvided ? {
      nim: input.nim,
      program_studi: input.program_studi,
      angkatan: input.angkatan
    } : {}),
    ...(file ? { photo_url: `/uploads/students/${file.filename}` } : {})
  };

  try {
    if (!student) {
      student = await Student.create({
        user_id: userId,
        ...values,
        slug: generateStudentSlug(user.name),
        angkatan: input.angkatan || new Date().getFullYear()
      });
    } else {
      if (!student.slug || (student.nim && student.slug.includes(String(student.nim)))) {
        values.slug = generateStudentSlug(user.name);
      }
      await student.update(values);
    }
  } catch (error) {
    if (error instanceof UniqueConstraintError) {
      throw new AppError('NIM atau tautan profil sudah digunakan.', 409);
    }
    throw error;
  }

  if (file && oldPhotoUrl) {
    const oldPhotoPath = safePhotoPath(oldPhotoUrl);
    if (oldPhotoPath && oldPhotoPath !== file.path) {
      try {
        await fs.unlink(oldPhotoPath);
      } catch (error) {
        if (error.code !== 'ENOENT') {
          error.operationCommitted = true;
          throw error;
        }
      }
    }
  }
  return serializeStudent(student);
}

async function getMyPhoto(userId) {
  const student = await Student.findOne({
    where: { user_id: userId },
    attributes: ['photo_url']
  });
  if (!student) throw new AppError('Profil mahasiswa tidak ditemukan.', 404);
  return publicPhoto(student);
}

module.exports = { getMyPhoto, publicPhoto, serializeStudent, updateProfile };

const { UniqueConstraintError } = require('sequelize');
const crypto = require('crypto');
const { Op } = require('sequelize');
const { sequelize, PasswordReset, Student, User } = require('../models');
const AppError = require('../utils/appError');
const { comparePassword, hashPassword } = require('../utils/password');
const mailer = require('../utils/mailer');
const {
  issueTokenPair,
  revokeRefreshToken,
  revokeUserRefreshTokens,
  signAccessToken,
  verifyRefresh
} = require('../utils/jwt');

function publicUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    nidn: user.nidn,
    nip: user.nip,
    program_studi: user.program_studi,
    jabatan: user.jabatan
  };
}

function makeStudentSlug(name) {
  const base = name
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  const suffix = crypto.randomBytes(10).toString('hex');
  return `${base.slice(0, 79).replace(/-+$/g, '') || 'mahasiswa'}-${suffix}`;
}

async function register(input) {
  const existingUser = await User.findOne({ where: { email: input.email } });
  if (existingUser) throw new AppError('Email sudah terdaftar.', 409);

  let transaction;
  try {
    transaction = await sequelize.transaction();
    const user = await User.create({
      name: input.name,
      email: input.email,
      password: await hashPassword(input.password),
      role: 'mahasiswa'
    }, { transaction });

    let student = null;
    if (input.nim && input.program_studi) {
      student = await Student.create({
        user_id: user.id,
        nim: input.nim,
        program_studi: input.program_studi,
        angkatan: input.angkatan || new Date().getFullYear(),
        slug: makeStudentSlug(input.name)
      }, { transaction });
    }

    await transaction.commit();
    return {
      user: publicUser(user),
      student: student
        ? { id: student.id, nim: student.nim, program_studi: student.program_studi }
        : null,
      ...issueTokenPair(user)
    };
  } catch (err) {
    if (transaction) await transaction.rollback();
    if (err instanceof UniqueConstraintError) {
      throw new AppError('Email atau NIM sudah terdaftar.', 409);
    }
    throw err;
  }
}

async function login({ email, password }) {
  const user = await User.findOne({
    where: { email },
    include: [{ model: Student, as: 'student' }]
  });
  if (!user) {
    throw new AppError('Email atau password salah.', 401);
  }
  if (!user.isActive) throw new AppError('Akun Anda tidak aktif.', 403);
  if (!(await comparePassword(password, user.password))) {
    throw new AppError('Email atau password salah.', 401);
  }

  return { user: publicUser(user), ...issueTokenPair(user) };
}

async function refresh(token) {
  const payload = verifyRefresh(token);
  const user = await User.findByPk(payload.sub);
  if (!user) throw new AppError('Akun tidak ditemukan.', 401);
  if (!user.isActive) throw new AppError('Akun Anda tidak aktif.', 403);
  return { accessToken: signAccessToken(user, payload.jti) };
}

function logout(sessionId) {
  revokeRefreshToken(sessionId);
}

async function getMe(userId) {
  const user = await User.findByPk(userId, {
    attributes: ['id', 'name', 'email', 'role', 'nidn', 'nip', 'program_studi', 'jabatan'],
    include: [{ model: Student, as: 'student' }]
  });
  if (!user) throw new AppError('Akun tidak ditemukan.', 404);
  const student = user.student
    ? {
      id: user.student.id,
      nim: user.student.nim,
      program_studi: user.student.program_studi,
      angkatan: user.student.angkatan,
      phone: user.student.phone,
      bio: user.student.bio,
      photo_url: user.student.photo_url ? '/api/students/me/photo' : null,
      is_public: user.student.is_public,
      slug: user.student.slug
    }
    : null;

  return { user: publicUser(user), student };
}

async function updateProfile(userId, input) {
  const user = await User.findByPk(userId);
  if (!user) throw new AppError('Akun tidak ditemukan.', 404);
  if (user.role === 'mahasiswa') {
    throw new AppError('Mahasiswa dapat memperbarui profil melalui menu Edit Profil.', 403);
  }
  await user.update(input);
  return publicUser(user);
}

async function forgotPassword(email) {
  const token = crypto.randomBytes(32).toString('hex');
  if (process.env.NODE_ENV === 'production' && !mailer.isMailConfigured()) {
    throw new AppError('Layanan email reset password belum dikonfigurasi.', 503);
  }
  const user = await User.findOne({ where: { email } });
  if (!user?.isActive) {
    return {
      resetToken: process.env.NODE_ENV === 'production' ? undefined : token,
      expiresInMinutes: 30
    };
  }

  const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
  await PasswordReset.upsert({
    user_id: user.id,
    token_hash: tokenHash,
    expires_at: new Date(Date.now() + 30 * 60 * 1000),
    used_at: null
  });

  if (mailer.isMailConfigured()) {
    const clientUrl = process.env.CLIENT_URL || 'http://localhost:5173';
    const resetUrl = `${clientUrl.replace(/\/+$/, '')}/reset-password/${token}`;
    try {
      await mailer.sendPasswordResetEmail(user.email, resetUrl);
    } catch (error) {
      await PasswordReset.destroy({ where: { user_id: user.id, token_hash: tokenHash } });
      const mailError = new AppError('Email reset password gagal dikirim. Silakan coba beberapa saat lagi.', 503);
      mailError.cause = error;
      throw mailError;
    }
  }

  return {
    resetToken: process.env.NODE_ENV === 'production' || mailer.isMailConfigured() ? undefined : token,
    expiresInMinutes: 30
  };
}

async function resetPassword(token, password) {
  const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
  let resetUserId;
  await sequelize.transaction(async (transaction) => {
    const reset = await PasswordReset.findOne({
      where: {
        token_hash: tokenHash,
        used_at: null,
        expires_at: { [Op.gt]: new Date() }
      },
      transaction,
      lock: transaction.LOCK.UPDATE
    });
    if (!reset) throw new AppError('Tautan reset tidak valid atau sudah kedaluwarsa.', 400);

    const user = await User.findByPk(reset.user_id, { transaction, lock: transaction.LOCK.UPDATE });
    if (!user || !user.isActive) {
      throw new AppError('Tautan reset tidak valid atau sudah kedaluwarsa.', 400);
    }

    await user.update({ password: await hashPassword(password) }, { transaction });
    await reset.update({ used_at: new Date() }, { transaction });
    resetUserId = user.id;
  });
  revokeUserRefreshTokens(resetUserId);
}

module.exports = {
  forgotPassword,
  getMe,
  login,
  logout,
  refresh,
  register,
  resetPassword,
  updateProfile
};

const authService = require("../services/authService");
const { success } = require("../utils/response");
const { logAudit } = require('../utils/audit');

async function register(req, res, next) {
  try {
    const result = await authService.register(req.body);
    await logAudit(req, 'register', 'User', result.user.id, null, {
      name: result.user.name,
      email: result.user.email,
      role: result.user.role
    });
    return success(res, result, 'Registrasi berhasil', 201);
  } catch (err) {
    return next(err);
  }
}

async function login(req, res, next) {
  try {
    return success(res, await authService.login(req.body), "Login berhasil");
  } catch (err) {
    return next(err);
  }
}

async function refresh(req, res, next) {
  try {
    return success(
      res,
      await authService.refresh(req.body.refreshToken),
      "Token berhasil diperbarui",
    );
  } catch (err) {
    return next(err);
  }
}

function logout(req, res, next) {
  try {
    authService.logout(req.user.sessionId);
    return success(res, null, "Logout berhasil");
  } catch (err) {
    return next(err);
  }
}

async function me(req, res, next) {
  try {
    return success(
      res,
      await authService.getMe(req.user.id),
      "Data pengguna berhasil diambil",
    );
  } catch (err) {
    return next(err);
  }
}

async function updateProfile(req, res, next) {
  try {
    const user = await authService.updateProfile(req.user.id, req.body);
    await logAudit(req, 'update_profile', 'User', user.id, null, {
      name: user.name,
      nidn: user.nidn,
      nip: user.nip,
      program_studi: user.program_studi,
      jabatan: user.jabatan
    });
    return success(res, user, 'Profil berhasil diperbarui.');
  } catch (err) {
    return next(err);
  }
}

async function forgotPassword(req, res, next) {
  try {
    return success(
      res,
      await authService.forgotPassword(req.body.email),
      'Jika email terdaftar, instruksi reset password akan dikirim melalui email atau ditampilkan pada mode demo.'
    );
  } catch (err) {
    return next(err);
  }
}

async function resetPassword(req, res, next) {
  try {
    await authService.resetPassword(req.body.token, req.body.password);
    return success(res, null, 'Password berhasil diperbarui. Silakan masuk kembali.');
  } catch (err) {
    return next(err);
  }
}

function mahasiswaPing(_req, res) {
  return success(res, null, "Halo mahasiswa");
}

function adminPing(_req, res) {
  return success(res, null, "Halo admin");
}

module.exports = {
  adminPing,
  forgotPassword,
  login,
  logout,
  mahasiswaPing,
  me,
  refresh,
  register,
  resetPassword,
  updateProfile,
};

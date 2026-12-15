const adminUserService = require('../services/adminUserService');
const { success } = require('../utils/response');
const { logAudit } = require('../utils/audit');

async function list(req, res, next) {
  try {
    const result = await adminUserService.getUsers(req.validatedQuery);
    return res.status(200).json({
      success: true,
      message: 'Daftar pengguna berhasil diambil.',
      ...result
    });
  } catch (error) {
    return next(error);
  }
}

async function updateRole(req, res, next) {
  try {
    const user = await adminUserService.updateRole(req.params.id, req.body.role, req.user.id);
    await logAudit(req, 'change_role', 'User', user.id, null, { role: user.role });
    return success(res, user, 'Peran pengguna berhasil diperbarui.');
  } catch (error) {
    return next(error);
  }
}

async function updateStatus(req, res, next) {
  try {
    const user = await adminUserService.updateStatus(req.params.id, req.body.is_active, req.user.id);
    await logAudit(req, 'change_user_status', 'User', user.id, null, { is_active: user.is_active });
    return success(res, user, 'Status pengguna berhasil diperbarui.');
  } catch (error) {
    return next(error);
  }
}

async function remove(req, res, next) {
  try {
    await adminUserService.deleteUser(req.params.id, req.user.id);
    await logAudit(req, 'delete', 'User', req.params.id, null, null);
    return success(res, null, 'Pengguna berhasil dihapus.');
  } catch (error) {
    return next(error);
  }
}

module.exports = { list, remove, updateRole, updateStatus };

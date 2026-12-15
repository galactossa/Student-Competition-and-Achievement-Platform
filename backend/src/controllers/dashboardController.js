const dashboardService = require('../services/dashboardService');
const { success } = require('../utils/response');

async function student(req, res, next) {
  try {
    return success(res, await dashboardService.getStudentDashboard(req.user.id), 'Dashboard mahasiswa berhasil diambil.');
  } catch (error) {
    return next(error);
  }
}

async function admin(_req, res, next) {
  try {
    return success(res, await dashboardService.getAdminDashboard(), 'Dashboard institusi berhasil diambil.');
  } catch (error) {
    return next(error);
  }
}

async function readonly(_req, res, next) {
  try {
    return success(res, await dashboardService.getReadonlyDashboard(), 'Ringkasan dashboard berhasil diambil.');
  } catch (error) {
    return next(error);
  }
}

module.exports = { admin, readonly, student };

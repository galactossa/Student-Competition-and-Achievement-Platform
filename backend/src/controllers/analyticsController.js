const analyticsService = require('../services/analyticsService');
const { success } = require('../utils/response');

async function getAnalytics(_req, res, next) {
  try {
    return success(res, await analyticsService.getAnalytics(), 'Analitik berhasil diambil.');
  } catch (error) {
    return next(error);
  }
}

module.exports = { getAnalytics };

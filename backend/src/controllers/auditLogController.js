const auditLogService = require('../services/auditLogService');
const { success } = require('../utils/response');

async function list(req, res, next) {
  try {
    return success(res, await auditLogService.list(req.query), 'Log audit berhasil diambil.');
  } catch (error) {
    return next(error);
  }
}

module.exports = { list };

const pembinaService = require('../services/pembinaService');
const { success } = require('../utils/response');

async function getProfile(req, res, next) {
  try {
    return success(res, await pembinaService.getProfile(req.user.id), 'Profil pembina berhasil diambil.');
  } catch (error) {
    return next(error);
  }
}

module.exports = { getProfile };

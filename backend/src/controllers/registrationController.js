const registrationService = require('../services/registrationService');
const { success } = require('../utils/response');
const { logAudit } = require('../utils/audit');

async function create(req, res, next) {
  try {
    const registration = await registrationService.create(req.user.id, req.body);
    await logAudit(req, 'create', 'Registration', registration.id, null, registration.toJSON?.() || registration);
    return success(res, registration, 'Pendaftaran kompetisi berhasil dibuat.', 201);
  } catch (error) {
    return next(error);
  }
}

async function listMine(req, res, next) {
  try {
    return success(
      res,
      await registrationService.listMine(req.user.id),
      'Daftar pendaftaran berhasil diambil.'
    );
  } catch (error) {
    return next(error);
  }
}

async function listAll(_req, res, next) {
  try {
    return success(
      res,
      await registrationService.listAll(),
      'Daftar peserta berhasil diambil.'
    );
  } catch (error) {
    return next(error);
  }
}

async function updateStatus(req, res, next) {
  try {
    const registration = await registrationService.updateStatus(req.params.id, req.body.status);
    await logAudit(req, 'change_status', 'Registration', registration.id, null, {
      status: registration.status
    });
    return success(res, registration, 'Status pendaftaran berhasil diperbarui.');
  } catch (error) {
    return next(error);
  }
}

module.exports = { create, listAll, listMine, updateStatus };

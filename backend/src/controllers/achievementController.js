const path = require('path');
const achievementService = require('../services/achievementService');
const { removeAchievementUploads } = require('../middlewares/achievementUpload');
const { success } = require('../utils/response');
const { logAudit } = require('../utils/audit');

function handleUploadError(req, error, next) {
  try {
    removeAchievementUploads(req);
  } catch (cleanupError) {
    return next(cleanupError);
  }
  return next(error);
}

async function create(req, res, next) {
  try {
    const achievement = await achievementService.create(req.user.id, req.body, req.files || {});
    await logAudit(req, 'submit_claim', 'Achievement', achievement.id, null, {
      status: achievement.status,
      competition_id: achievement.competition_id
    });
    return success(res, achievement, 'Klaim prestasi berhasil diajukan.', 201);
  } catch (error) {
    return handleUploadError(req, error, next);
  }
}

async function resubmit(req, res, next) {
  try {
    const achievement = await achievementService.resubmit(req.user.id, req.params.id, req.body, req.files || {});
    await logAudit(req, 'resubmit_claim', 'Achievement', achievement.id, null, {
      status: achievement.status
    });
    return success(res, achievement, 'Perbaikan klaim prestasi berhasil diajukan.');
  } catch (error) {
    return handleUploadError(req, error, next);
  }
}

async function listMine(req, res, next) {
  try {
    return success(res, await achievementService.listMine(req.user.id), 'Daftar prestasi berhasil diambil.');
  } catch (error) {
    return next(error);
  }
}

async function listCompetitions(req, res, next) {
  try {
    return success(
      res,
      await achievementService.listCompetitions(req.user.id),
      'Daftar kompetisi berhasil diambil.'
    );
  } catch (error) {
    return next(error);
  }
}

async function listForVerification(_req, res, next) {
  try {
    return success(
      res,
      await achievementService.listForVerification(),
      'Daftar klaim prestasi berhasil diambil.'
    );
  } catch (error) {
    return next(error);
  }
}

async function verify(req, res, next) {
  try {
    const achievement = await achievementService.verify(
      req.params.id,
      req.user.id,
      req.body.action,
      req.body.notes
    );
    await logAudit(req, `verify_${req.body.action}`, 'Achievement', achievement.id, null, {
      status: achievement.status
    });
    return success(res, achievement, 'Verifikasi prestasi berhasil disimpan.');
  } catch (error) {
    return next(error);
  }
}

async function getPrivateDocument(req, res, next) {
  try {
    const document = await achievementService.getPrivateDocument(
      req.params.id,
      req.params.documentType,
      req.user
    );
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Content-Type', document.mimeType);
    res.setHeader(
      'Content-Disposition',
      `inline; filename="${path.basename(document.filePath).replace(/[\r\n"]/g, '_')}"`
    );
    return res.sendFile(document.filePath, (error) => {
      if (error) return next(error);
      return undefined;
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  create,
  getPrivateDocument,
  listCompetitions,
  listForVerification,
  listMine,
  resubmit,
  verify
};

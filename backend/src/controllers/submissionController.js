const path = require('path');
const submissionService = require('../services/submissionService');
const { removeSubmissionUpload } = require('../middlewares/submissionUpload');
const { success } = require('../utils/response');
const { logAudit } = require('../utils/audit');

function handleUploadError(req, error, next) {
  try {
    removeSubmissionUpload(req);
  } catch (cleanupError) {
    return next(cleanupError);
  }
  return next(error);
}

async function create(req, res, next) {
  try {
    const submission = await submissionService.create(req.user.id, req.body, req.file);
    await logAudit(req, 'create', 'Submission', submission.id, null, {
      title: submission.title,
      competition_id: submission.competition_id,
      status: submission.status
    });
    return success(res, submission, 'Karya berhasil diunggah.', 201);
  } catch (error) {
    return handleUploadError(req, error, next);
  }
}

async function update(req, res, next) {
  try {
    const submission = await submissionService.update(req.user.id, req.params.id, req.body, req.file);
    await logAudit(req, 'create_version', 'Submission', submission.id, null, {
      current_version: submission.current_version
    });
    return success(res, submission, 'Versi karya berhasil diunggah.', 201);
  } catch (error) {
    return handleUploadError(req, error, next);
  }
}

async function listMine(req, res, next) {
  try {
    return success(res, await submissionService.listMine(req.user.id), 'Daftar karya berhasil diambil.');
  } catch (error) {
    return next(error);
  }
}

async function listAll(_req, res, next) {
  try {
    return success(res, await submissionService.listAll(), 'Daftar submission berhasil diambil.');
  } catch (error) {
    return next(error);
  }
}

async function updateStatus(req, res, next) {
  try {
    const submission = await submissionService.updateStatus(req.params.id, req.body.status, req.body.revision_note);
    await logAudit(req, 'change_status', 'Submission', submission.id, null, {
      status: submission.status
    });
    return success(res, submission, 'Status submission berhasil diperbarui.');
  } catch (error) {
    return next(error);
  }
}

async function downloadVersion(req, res, next) {
  try {
    const { filePath, extension } = await submissionService.getVersionFile(
      req.params.id,
      req.params.version,
      req.user
    );
    const disposition = extension === '.pdf' ? 'inline' : 'attachment';
    res.setHeader('Content-Disposition', `${disposition}; filename="${path.basename(filePath)}"`);
    return res.sendFile(filePath, (error) => {
      if (error) return next(error);
      return undefined;
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = { create, downloadVersion, listAll, listMine, update, updateStatus };

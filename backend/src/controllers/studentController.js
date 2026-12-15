const studentService = require('../services/studentService');
const { removeStudentPhotoUpload } = require('../middlewares/studentProfileUpload');
const { success } = require('../utils/response');

async function updateProfile(req, res, next) {
  try {
    const student = await studentService.updateProfile(req.user.id, req.body, req.file);
    return success(res, student, 'Profil berhasil diperbarui.');
  } catch (error) {
    if (!error.operationCommitted) {
      try {
        removeStudentPhotoUpload(req);
      } catch (cleanupError) {
        return next(cleanupError);
      }
    }
    return next(error);
  }
}

async function getMyPhoto(req, res, next) {
  try {
    const { filePath, mimeType } = await studentService.getMyPhoto(req.user.id);
    return res.sendFile(filePath, {
      headers: {
        'Cache-Control': 'private, no-store',
        'Content-Type': mimeType,
        'X-Content-Type-Options': 'nosniff'
      }
    }, (error) => {
      if (error) next(error);
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = { getMyPhoto, updateProfile };

const mentorService = require('../services/mentorService');
const { success } = require('../utils/response');

async function listPendingTeams(_req, res, next) {
  try {
    return success(res, await mentorService.listPendingTeams(), 'Daftar tim tanpa mentor berhasil diambil.');
  } catch (error) {
    return next(error);
  }
}

async function listAssignments(_req, res, next) {
  try {
    return success(res, await mentorService.listAssignments(), 'Daftar penugasan mentor berhasil diambil.');
  } catch (error) {
    return next(error);
  }
}

async function listMentors(_req, res, next) {
  try {
    return success(res, await mentorService.listMentors(), 'Daftar mentor berhasil diambil.');
  } catch (error) {
    return next(error);
  }
}

async function assign(req, res, next) {
  try {
    return success(
      res,
      await mentorService.assign(req.params.id, req.body, req.user.id),
      'Mentor berhasil ditugaskan.',
      201
    );
  } catch (error) {
    return next(error);
  }
}

async function removeAssignment(req, res, next) {
  try {
    await mentorService.removeAssignment(req.params.id);
    return success(res, null, 'Penugasan mentor berhasil dihapus.');
  } catch (error) {
    return next(error);
  }
}

async function listTeams(req, res, next) {
  try {
    return success(res, await mentorService.listForMentor(req.user.id), 'Daftar tim bimbingan berhasil diambil.');
  } catch (error) {
    return next(error);
  }
}

async function listNotes(req, res, next) {
  try {
    return success(
      res,
      await mentorService.listNotes(req.params.teamId, req.user),
      'Riwayat catatan mentor berhasil diambil.'
    );
  } catch (error) {
    return next(error);
  }
}

async function createNote(req, res, next) {
  try {
    return success(
      res,
      await mentorService.createNote(req.params.teamId, req.user, req.body),
      'Catatan mentor berhasil disimpan.',
      201
    );
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  listPendingTeams,
  listAssignments,
  listMentors,
  assign,
  removeAssignment,
  listTeams,
  listNotes,
  createNote
};

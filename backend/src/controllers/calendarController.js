const calendarService = require('../services/calendarService');
const { success } = require('../utils/response');

async function listEvents(req, res, next) {
  try {
    return success(res, await calendarService.getUserEvents(req.user.id), 'Event kalender berhasil diambil.');
  } catch (error) {
    return next(error);
  }
}

async function listCompetitions(req, res, next) {
  try {
    return success(
      res,
      await calendarService.getCompetitions(req.user.id),
      'Daftar kompetisi kalender berhasil diambil.'
    );
  } catch (error) {
    return next(error);
  }
}

async function createEvent(req, res, next) {
  try {
    return success(
      res,
      await calendarService.createEvent(req.user.id, req.body),
      'Event berhasil ditambahkan ke kalender.',
      201
    );
  } catch (error) {
    return next(error);
  }
}

async function removeEvent(req, res, next) {
  try {
    await calendarService.removeEvent(req.params.id, req.user.id);
    return success(res, null, 'Event kalender berhasil dihapus.');
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  createEvent,
  listCompetitions,
  listEvents,
  removeEvent
};

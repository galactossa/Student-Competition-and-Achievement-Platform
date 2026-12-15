const invitationService = require('../services/invitationService');
const { success } = require('../utils/response');
const { logAudit } = require('../utils/audit');

async function listMine(req, res, next) {
  try {
    return success(
      res,
      await invitationService.listMine(req.user.id),
      'Daftar undangan berhasil diambil.'
    );
  } catch (error) {
    return next(error);
  }
}

function respond(decision) {
  return async (req, res, next) => {
    try {
      const invitation = await invitationService.respond(req.params.id, req.user.id, decision);
      await logAudit(req, decision, 'TeamInvitation', invitation.id, null, {
        status: invitation.status,
        team_id: invitation.team_id
      });
      return success(
        res,
        invitation,
        decision === 'accepted' ? 'Undangan berhasil diterima.' : 'Undangan berhasil ditolak.'
      );
    } catch (error) {
      return next(error);
    }
  };
}

async function listAll(_req, res, next) {
  try {
    return success(
      res,
      await invitationService.listAll(),
      'Daftar undangan berhasil diambil.'
    );
  } catch (error) {
    return next(error);
  }
}

module.exports = { listAll, listMine, reject: respond('rejected'), accept: respond('accepted') };

const teamService = require('../services/teamService');
const invitationService = require('../services/invitationService');
const { removeTeamUpload } = require('../middlewares/teamUpload');
const { success } = require('../utils/response');
const { logAudit } = require('../utils/audit');

async function create(req, res, next) {
  try {
    const team = await teamService.create(req.user.id, req.body);
    await logAudit(req, 'create', 'Team', team.id, null, team.toJSON?.() || team);
    return success(res, team, 'Tim berhasil dibuat.', 201);
  } catch (error) {
    return next(error);
  }
}

async function listMine(req, res, next) {
  try {
    return success(res, await teamService.listMine(req.user.id), 'Daftar tim berhasil diambil.');
  } catch (error) {
    return next(error);
  }
}

async function invite(req, res, next) {
  try {
    const invitation = await invitationService.invite(req.params.id, req.user.id, req.body);
    await logAudit(req, 'invite_member', 'TeamInvitation', invitation.id, null, {
      team_id: invitation.team_id,
      invitee_email: invitation.invitee_email,
      status: invitation.status
    });
    return success(res, invitation, 'Undangan anggota berhasil dikirim.', 201);
  } catch (error) {
    return next(error);
  }
}

async function listAll(_req, res, next) {
  try {
    return success(res, await teamService.listAll(), 'Daftar tim berhasil diambil.');
  } catch (error) {
    return next(error);
  }
}

async function updateStatus(req, res, next) {
  try {
    const team = await teamService.updateStatus(req.params.id, req.body.status, req.user.id);
    await logAudit(req, 'change_status', 'Team', team.id, null, { status: team.status });
    return success(res, team, 'Status tim berhasil diperbarui.');
  } catch (error) {
    return next(error);
  }
}

async function submitForApproval(req, res, next) {
  try {
    const team = await teamService.submitForApproval(req.params.teamId, req.user.id);
    await logAudit(req, 'submit_for_approval', 'Team', team.id, null, { status: team.status });
    return success(res, team, 'Tim berhasil diajukan untuk persetujuan.');
  } catch (error) {
    return next(error);
  }
}

async function removeMember(req, res, next) {
  try {
    const team = await teamService.removeMember(req.params.teamId, req.user.id, req.params.userId);
    await logAudit(req, 'remove_member', 'Team', team.id, null, { removed_user_id: req.params.userId });
    return success(res, team, 'Anggota berhasil dihapus dari tim.');
  } catch (error) {
    return next(error);
  }
}

async function changeLeader(req, res, next) {
  try {
    const team = await teamService.changeLeader(req.params.teamId, req.user.id, req.body.new_leader_id);
    await logAudit(req, 'change_leader', 'Team', team.id, null, { leader_id: team.leader_id });
    return success(res, team, 'Ketua tim berhasil diganti.');
  } catch (error) {
    return next(error);
  }
}

async function updateTeam(req, res, next) {
  try {
    const team = await teamService.updateTeam(req.params.teamId, req.user.id, req.body, req.file);
    await logAudit(req, 'update', 'Team', team.id, null, {
      name: team.name,
      description: team.description
    });
    return success(res, team, 'Profil tim berhasil diperbarui.');
  } catch (error) {
    if (!error.operationCommitted) {
      try {
        removeTeamUpload(req);
      } catch (cleanupError) {
        return next(cleanupError);
      }
    }
    return next(error);
  }
}

async function listDocuments(req, res, next) {
  try {
    return success(
      res,
      await teamService.listDocuments(req.params.teamId, req.user.id),
      'Daftar dokumen tim berhasil diambil.'
    );
  } catch (error) {
    return next(error);
  }
}

async function addDocument(req, res, next) {
  try {
    return success(
      res,
      await teamService.addDocument(req.params.teamId, req.user.id, req.body, req.file),
      'Dokumen tim berhasil diunggah.',
      201
    );
  } catch (error) {
    try {
      removeTeamUpload(req);
    } catch (cleanupError) {
      return next(cleanupError);
    }
    return next(error);
  }
}

async function deleteDocument(req, res, next) {
  try {
    await teamService.deleteDocument(req.params.teamId, req.user.id, req.params.docId);
    return success(res, null, 'Dokumen tim berhasil dihapus.');
  } catch (error) {
    return next(error);
  }
}

async function getDocumentFile(req, res, next) {
  try {
    const { filePath, fileName } = await teamService.getDocumentFile(
      req.params.teamId,
      req.user.id,
      req.params.docId
    );
    return res.download(filePath, fileName, (error) => {
      if (error) next(error);
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  addDocument,
  changeLeader,
  create,
  deleteDocument,
  getDocumentFile,
  invite,
  listAll,
  listDocuments,
  listMine,
  removeMember,
  submitForApproval,
  updateStatus,
  updateTeam
};

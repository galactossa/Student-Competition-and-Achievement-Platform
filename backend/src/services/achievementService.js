const fs = require('fs/promises');
const path = require('path');
const { Op } = require('sequelize');
const {
  Achievement,
  AchievementVerification,
  Certificate,
  Competition,
  Registration,
  Result,
  Student,
  TeamMember,
  User,
  sequelize
} = require('../models');
const AppError = require('../utils/appError');
const notificationService = require('./notificationService');

const uploadsDirectory = path.resolve(__dirname, '../../uploads');
const validRegistrationStatuses = ['confirmed', 'participating', 'completed'];
const pointTable = {
  Internasional: { winner: [200, 160, 120], finalist: 80, participation: 20 },
  Nasional: { winner: [100, 80, 60], finalist: 40, participation: 10 },
  Regional: { winner: [50, 40, 30], finalist: 20, participation: 5 },
  Lokal: { winner: [25, 20, 15], finalist: 10, participation: 2 }
};
const documentFolders = {
  certificate: ['achievements', 'certificates'],
  evidence: ['achievements']
};
const documentMimeTypes = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.pdf': 'application/pdf'
};

function uploadedDocumentUrl(file) {
  return file ? `/uploads/achievements/${file.filename}` : null;
}

function documentReference(achievement, documentType) {
  if (documentType === 'certificate') {
    return achievement.certificate_url || achievement.certificate?.file_url || null;
  }
  return achievement.evidence_url || null;
}

function resolvePrivateDocument(reference, documentType) {
  if (typeof reference !== 'string') return null;
  const folder = documentFolders[documentType]?.find((allowedFolder) => (
    reference.startsWith(`/uploads/${allowedFolder}/`)
  ));
  if (!folder) return null;
  const filename = reference.slice(`/uploads/${folder}/`.length);
  if (!filename || path.basename(filename) !== filename) return null;
  const mimeType = documentMimeTypes[path.extname(filename).toLowerCase()];
  if (!mimeType) return null;
  return {
    filePath: path.resolve(uploadsDirectory, folder, filename),
    mimeType
  };
}

function getAchievementIncludes({ includeVerifierHistory = false } = {}) {
  const includes = [
    {
      model: User,
      as: 'user',
      attributes: ['id', 'name', 'email'],
      include: [{
        model: Student,
        as: 'student',
        attributes: ['nim', 'program_studi']
      }]
    },
    { model: Competition, as: 'competition', attributes: ['id', 'name'] },
    { model: Result, as: 'result', attributes: ['title', 'result_type', 'position', 'date'] },
    { model: Certificate, as: 'certificate', attributes: ['file_url'] }
  ];
  if (includeVerifierHistory) {
    includes.push({
      model: AchievementVerification,
      as: 'verifications',
      separate: true,
      order: [['created_at', 'DESC']],
      include: [{ model: User, as: 'verifier', attributes: ['id', 'name'] }]
    });
  }
  return includes;
}

function calculateSkkmPoints(level, resultType, position) {
  const levelPoints = pointTable[level];
  if (!levelPoints) throw new AppError('Tingkat kompetisi tidak valid untuk perhitungan SKKM.', 422);
  if (resultType === 'winner') return levelPoints.winner[(Number(position) || 0) - 1] || 0;
  return levelPoints[resultType] ?? 0;
}

async function create(userId, input, files) {
  const certificateFile = files?.certificate_file?.[0];
  const evidenceFile = files?.evidence_file?.[0];
  if (!certificateFile || !evidenceFile) {
    throw new AppError('Sertifikat dan bukti pendukung wajib diunggah.', 422);
  }

  return sequelize.transaction(async (transaction) => {
    const user = await User.findByPk(userId, {
      attributes: ['id'],
      transaction,
      lock: transaction.LOCK.UPDATE
    });
    if (!user) throw new AppError('Akun mahasiswa tidak ditemukan.', 404);

    const competition = await Competition.findByPk(input.competition_id, {
      transaction,
      lock: transaction.LOCK.UPDATE
    });
    if (!competition) throw new AppError('Kompetisi tidak ditemukan.', 404);

    const teamMemberships = await TeamMember.findAll({
      where: { user_id: userId, status: 'active' },
      attributes: ['team_id'],
      transaction,
      lock: transaction.LOCK.UPDATE
    });
    const teamIds = teamMemberships.map(({ team_id: teamId }) => teamId);
    const registrationConditions = [
      { user_id: userId, participation_type: 'individual' },
      { user_id: userId, participation_type: 'team' },
      ...(teamIds.length ? [{ team_id: { [Op.in]: teamIds } }] : [])
    ];
    const registration = await Registration.findOne({
      where: {
        competition_id: input.competition_id,
        status: { [Op.in]: validRegistrationStatuses },
        [Op.or]: registrationConditions
      },
      transaction,
      lock: transaction.LOCK.UPDATE
    });
    if (!registration) {
      throw new AppError('Anda tidak terdaftar pada kompetisi ini.', 403);
    }

    const resultConditions = [{ user_id: userId }];
    if (teamIds.length) resultConditions.push({ team_id: { [Op.in]: teamIds } });
    const existingResult = await Result.findOne({
      where: {
        competition_id: input.competition_id,
        [Op.or]: resultConditions
      },
      transaction,
      lock: transaction.LOCK.UPDATE
    });
    if (competition.status !== 'completed' && !existingResult) {
      throw new AppError('Kompetisi belum selesai dan hasil belum tersedia.', 409);
    }

    const existingAchievement = await Achievement.findOne({
      where: { user_id: userId, competition_id: input.competition_id },
      transaction,
      lock: transaction.LOCK.UPDATE
    });
    if (existingAchievement) {
      throw new AppError('Anda sudah mengajukan klaim prestasi untuk kompetisi ini.', 409);
    }

    const result = await Result.create({
      competition_id: input.competition_id,
      team_id: null,
      user_id: userId,
      result_type: input.result_type,
      position: input.position || null,
      title: input.result_title,
      date: input.date,
      notes: null
    }, { transaction });
    const achievement = await Achievement.create({
      result_id: result.id,
      user_id: userId,
      competition_id: input.competition_id,
      level: input.level,
      organizer: input.organizer,
      date: input.date,
      certificate_url: uploadedDocumentUrl(certificateFile),
      evidence_url: uploadedDocumentUrl(evidenceFile),
      skkm_points: 0,
      status: 'submitted',
      submitted_at: new Date(),
      verified_at: null
    }, { transaction });
    return Achievement.findByPk(achievement.id, {
      include: getAchievementIncludes({ includeVerifierHistory: true }),
      transaction
    });
  });
}

async function resubmit(userId, id, input, files) {
  const certificateFile = files?.certificate_file?.[0];
  const evidenceFile = files?.evidence_file?.[0];
  if (!certificateFile) throw new AppError('Sertifikat yang telah diperbaiki wajib diunggah.', 422);

  return sequelize.transaction(async (transaction) => {
    const achievement = await Achievement.findOne({
      where: { id, user_id: userId },
      include: [{ model: Result, as: 'result' }],
      transaction,
      lock: transaction.LOCK.UPDATE
    });
    if (!achievement) throw new AppError('Prestasi tidak ditemukan.', 404);
    if (achievement.status !== 'revision_required') {
      throw new AppError('Hanya klaim yang diminta revisi yang dapat diajukan ulang.', 409);
    }
    if (Number(input.competition_id) !== Number(achievement.competition_id)) {
      throw new AppError('Kompetisi klaim tidak dapat diubah saat mengajukan revisi.', 422);
    }
    if (!achievement.result) throw new AppError('Data hasil prestasi tidak ditemukan.', 409);

    await achievement.result.update({
      title: input.result_title,
      result_type: input.result_type,
      position: input.position || null,
      date: input.date
    }, { transaction });
    await achievement.update({
      level: input.level,
      organizer: input.organizer,
      date: input.date,
      certificate_url: uploadedDocumentUrl(certificateFile),
      ...(evidenceFile ? { evidence_url: uploadedDocumentUrl(evidenceFile) } : {}),
      skkm_points: 0,
      status: 'submitted',
      submitted_at: new Date(),
      verified_at: null
    }, { transaction });
    return Achievement.findByPk(achievement.id, {
      include: getAchievementIncludes({ includeVerifierHistory: true }),
      transaction
    });
  });
}

async function listMine(userId) {
  return Achievement.findAll({
    where: { user_id: userId },
    include: getAchievementIncludes({ includeVerifierHistory: true }),
    order: [['submitted_at', 'DESC'], ['created_at', 'DESC']]
  });
}

async function listCompetitions(userId) {
  const teamMemberships = await TeamMember.findAll({
    where: { user_id: userId, status: 'active' },
    attributes: ['team_id']
  });
  const teamIds = teamMemberships.map(({ team_id: teamId }) => teamId);
  const registrationConditions = [
    { user_id: userId, participation_type: 'individual', status: { [Op.in]: validRegistrationStatuses } },
    { user_id: userId, participation_type: 'team', status: { [Op.in]: validRegistrationStatuses } },
    ...(teamIds.length
      ? [{ team_id: { [Op.in]: teamIds }, status: { [Op.in]: validRegistrationStatuses } }]
      : [])
  ];
  const registrations = await Registration.findAll({
    where: { [Op.or]: registrationConditions },
    attributes: ['competition_id'],
    include: [{
      model: Competition,
      as: 'competition',
      attributes: ['id', 'name', 'status']
    }]
  });
  const competitions = new Map();
  registrations.forEach((registration) => {
    const competition = registration.competition;
    if (competition) competitions.set(Number(competition.id), competition);
  });
  const competitionIds = [...competitions.keys()];
  if (!competitionIds.length) return [];

  const resultConditions = [{ user_id: userId }];
  if (teamIds.length) resultConditions.push({ team_id: { [Op.in]: teamIds } });
  const [results, existingAchievements] = await Promise.all([
    Result.findAll({
      where: {
        competition_id: { [Op.in]: competitionIds },
        [Op.or]: resultConditions
      },
      attributes: ['competition_id']
    }),
    Achievement.findAll({
      where: {
        user_id: userId,
        competition_id: { [Op.in]: competitionIds }
      },
      attributes: ['competition_id']
    })
  ]);
  const resultCompetitionIds = new Set(results.map(({ competition_id: id }) => Number(id)));
  const claimedCompetitionIds = new Set(existingAchievements.map(({ competition_id: id }) => Number(id)));

  return [...competitions.values()]
    .filter((competition) => (
      (competition.status === 'completed' || resultCompetitionIds.has(Number(competition.id)))
      && !claimedCompetitionIds.has(Number(competition.id))
    ))
    .sort((left, right) => left.name.localeCompare(right.name));
}

async function listForVerification() {
  return Achievement.findAll({
    where: { status: 'submitted' },
    include: getAchievementIncludes(),
    order: [['submitted_at', 'ASC'], ['created_at', 'ASC']]
  });
}

async function verify(id, verifierId, action, notes) {
  return sequelize.transaction(async (transaction) => {
    const achievement = await Achievement.findByPk(id, {
      include: [{ model: Result, as: 'result' }],
      transaction,
      lock: transaction.LOCK.UPDATE
    });
    if (!achievement) throw new AppError('Prestasi tidak ditemukan.', 404);
    if (achievement.status !== 'submitted') {
      throw new AppError('Prestasi ini sudah diproses atau belum diajukan ulang.', 409);
    }

    const now = new Date();
    const statusByAction = {
      approve: 'verified',
      revision: 'revision_required',
      reject: 'rejected'
    };
    const skkmPoints = action === 'approve'
      ? calculateSkkmPoints(achievement.level, achievement.result?.result_type, achievement.result?.position)
      : 0;

    await achievement.update({
      status: statusByAction[action],
      skkm_points: skkmPoints,
      verified_at: action === 'approve' ? now : null
    }, { transaction });
    await AchievementVerification.create({
      achievement_id: achievement.id,
      verifier_id: verifierId,
      action,
      notes: notes || null
    }, { transaction });
    const notificationContent = {
      approve: {
        title: 'Prestasi diverifikasi',
        message: 'Prestasi Anda telah diverifikasi.',
        type: 'achievement_verified'
      },
      revision: {
        title: 'Revisi prestasi diperlukan',
        message: 'Prestasi Anda perlu revisi. Silakan periksa catatan verifikasi.',
        type: 'achievement_revision'
      },
      reject: {
        title: 'Klaim prestasi ditolak',
        message: 'Klaim prestasi Anda ditolak. Silakan periksa catatan verifikasi.',
        type: 'achievement_rejected'
      }
    }[action];
    await notificationService.createNotification(
      achievement.user_id,
      notificationContent.title,
      notificationContent.message,
      notificationContent.type,
      { achievement_id: achievement.id, link: '/student/achievements' },
      transaction
    );
    return Achievement.findByPk(achievement.id, {
      include: getAchievementIncludes({ includeVerifierHistory: true }),
      transaction
    });
  });
}

async function getPrivateDocument(id, documentType, user) {
  const achievement = await Achievement.findByPk(id, {
    attributes: ['id', 'user_id', 'certificate_url', 'evidence_url'],
    include: [{
      model: Certificate,
      as: 'certificate',
      attributes: ['file_url']
    }]
  });
  if (!achievement) throw new AppError('Prestasi tidak ditemukan.', 404);
  if (user.role === 'mahasiswa' && Number(achievement.user_id) !== Number(user.id)) {
    throw new AppError('Prestasi tidak ditemukan.', 404);
  }
  const reference = documentReference(achievement, documentType);
  const document = resolvePrivateDocument(reference, documentType);
  if (!document) throw new AppError('Dokumen tidak tersedia.', 404);

  try {
    const file = await fs.lstat(document.filePath);
    if (!file.isFile()) throw new AppError('Dokumen tidak tersedia.', 404);
  } catch (error) {
    if (error.code === 'ENOENT') throw new AppError('Dokumen tidak tersedia.', 404);
    throw error;
  }
  return document;
}

module.exports = {
  calculateSkkmPoints,
  create,
  getPrivateDocument,
  listCompetitions,
  listForVerification,
  listMine,
  resubmit,
  verify
};

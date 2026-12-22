const fs = require('fs/promises');
const path = require('path');
const { Op, QueryTypes } = require('sequelize');
const {
  Achievement,
  Certificate,
  Competition,
  Result,
  sequelize,
  Student,
  User
} = require('../models');
const { registerableCompetitionStatuses } = require('./competitionService');
const AppError = require('../utils/appError');
const PROGRAM_STUDIES = require('../constants/programStudies');
const uploadDirectory = path.resolve(__dirname, '../../uploads');
const publicDocumentTypes = {
  certificate: { folders: ['certificates', 'achievements'], field: 'certificate_url' },
  evidence: { folders: ['achievements'], field: 'evidence_url' }
};
const publicDocumentMimeTypes = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.pdf': 'application/pdf',
  '.webp': 'image/webp'
};

const publicCompetitionStatuses = [
  'published',
  'registration_open',
  'registration_closed',
  'submission',
  'competition',
  'result_announced'
];

function plain(instance) {
  return instance?.toJSON ? instance.toJSON() : instance;
}

function getDocumentMimeType(reference) {
  return publicDocumentMimeTypes[path.extname(reference || '').toLowerCase()] || null;
}

function isPublicDocumentReference(reference, documentType) {
  const document = publicDocumentTypes[documentType];
  if (!document || typeof reference !== 'string') return false;
  return document.folders.some((folder) => {
    const prefix = `/uploads/${folder}/`;
    if (!reference.startsWith(prefix)) return false;
    const filename = reference.slice(prefix.length);
    return Boolean(
      filename &&
      filename !== '.' &&
      filename !== '..' &&
      !filename.includes('/') &&
      !filename.includes('\\') &&
      getDocumentMimeType(filename)
    );
  });
}

function getDocumentFolder(reference, documentType) {
  return publicDocumentTypes[documentType]?.folders.find((folder) => (
    reference.startsWith(`/uploads/${folder}/`)
  )) || null;
}

function getDocumentReference(achievement, documentType) {
  const references = documentType === 'certificate'
    ? [achievement.certificate_url, achievement.certificate?.file_url]
    : [achievement.evidence_url];
  return references.find((reference) => isPublicDocumentReference(reference, documentType)) || null;
}

function getPublicDocumentUrl(achievement, documentType, reference) {
  if (achievement.status !== 'verified' || !isPublicDocumentReference(reference, documentType)) {
    return null;
  }
  return `/api/public/achievements/${achievement.id}/documents/${documentType}`;
}

function achievementIncludes() {
  return [
    {
      model: User,
      as: 'user',
      attributes: ['name'],
      include: [{
        model: Student,
        as: 'student',
        attributes: ['nim', 'program_studi', 'photo_url', 'is_public', 'slug'],
        where: { is_public: true },
        required: true
      }]
    },
    {
      model: Competition,
      as: 'competition',
      attributes: ['name']
    },
    {
      model: Result,
      as: 'result',
      attributes: ['title']
    },
    {
      model: Certificate,
      as: 'certificate',
      attributes: ['file_url']
    }
  ];
}

async function serializeAchievement(item) {
  const achievement = plain(item);
  const student = achievement.user?.student;
  const photoUrl = await getPortfolioPhotoUrl(student);
  const certificateReference = getDocumentReference(achievement, 'certificate');
  const evidenceReference = getDocumentReference(achievement, 'evidence');
  const certificateUrl = getPublicDocumentUrl(achievement, 'certificate', certificateReference);
  return {
    id: achievement.id,
    student_name: achievement.user?.name || null,
    program_studi: achievement.user?.student?.program_studi || null,
    photo_url: photoUrl,
    competition_name: achievement.competition?.name || null,
    level: achievement.level || null,
    organizer: achievement.organizer || null,
    result_title: achievement.result?.title || null,
    date: achievement.date,
    skkm_points: achievement.skkm_points,
    certificate_url: certificateUrl,
    certificate_mime_type: certificateUrl ? getDocumentMimeType(certificateReference) : null,
    evidence_url: getPublicDocumentUrl(achievement, 'evidence', evidenceReference),
    evidence_mime_type: getPublicDocumentUrl(achievement, 'evidence', evidenceReference)
      ? getDocumentMimeType(evidenceReference)
      : null
  };
}

function getMedalCounts(achievements) {
  return achievements.reduce((counts, achievement) => {
    if (achievement.result_type !== 'winner') return counts;
    const position = Number(achievement.position);
    if (position === 1) counts.gold += 1;
    if (position === 2) counts.silver += 1;
    if (position === 3) counts.bronze += 1;
    return counts;
  }, { gold: 0, silver: 0, bronze: 0 });
}

async function findPublicStudent(slug) {
  const student = await Student.findOne({
    where: { slug, is_public: true },
    attributes: ['id', 'user_id', 'nim', 'program_studi', 'photo_url', 'bio', 'slug', 'is_public'],
    include: [{ model: User, as: 'user', attributes: ['name'] }]
  });
  if (!student) throw new AppError('Portofolio tidak ditemukan.', 404);
  const result = plain(student);
  if (result.nim && result.slug?.includes(String(result.nim))) {
    throw new AppError('Portofolio tidak ditemukan.', 404);
  }
  return result;
}

async function findPortfolioPhotoFile(student) {
  const prefix = '/uploads/students/';
  if (typeof student?.photo_url !== 'string' || !student.photo_url.startsWith(prefix)) {
    return null;
  }
  const filename = student.photo_url.slice(prefix.length);
  if (!filename || path.basename(filename) !== filename) return null;
  const mimeType = publicDocumentMimeTypes[path.extname(filename).toLowerCase()];
  if (!mimeType || !mimeType.startsWith('image/')) return null;
  const directory = path.resolve(uploadDirectory, 'students');
  const filePath = path.resolve(directory, filename);
  if (path.dirname(filePath) !== directory) return null;
  try {
    const file = await fs.lstat(filePath);
    if (!file.isFile()) return null;
  } catch (error) {
    if (error.code === 'ENOENT') return null;
    throw error;
  }
  return { filePath, mimeType };
}

async function getPortfolioPhotoUrl(student) {
  const slug = student?.slug;
  if (!student?.is_public || !slug || (student.nim && slug.includes(String(student.nim)))) {
    return null;
  }
  const photo = await findPortfolioPhotoFile(student);
  return photo ? `/api/public/portfolio/${encodeURIComponent(slug)}/photo` : null;
}

async function getPortfolio(slug) {
  const student = await findPublicStudent(slug);
  const achievements = await Achievement.findAll({
    where: { user_id: student.user_id, status: 'verified' },
    attributes: ['id', 'date', 'level', 'organizer', 'skkm_points'],
    include: [
      { model: Competition, as: 'competition', attributes: ['name'] },
      { model: Result, as: 'result', attributes: ['title', 'result_type', 'position'] }
    ],
    order: [['date', 'DESC']]
  });
  const items = achievements.map((item) => {
    const achievement = plain(item);
    return {
      id: achievement.id,
      title: achievement.result?.title || 'Prestasi Terverifikasi',
      competition_name: achievement.competition?.name || null,
      level: achievement.level,
      organizer: achievement.organizer,
      date: achievement.date,
      result_type: achievement.result?.result_type || null,
      position: achievement.result?.position || null,
      skkm_points: achievement.skkm_points
    };
  });

  return {
    profile: {
      name: student.user?.name || 'Mahasiswa',
      program_studi: student.program_studi,
      bio: student.bio,
      slug: student.slug,
      photo_url: await getPortfolioPhotoUrl(student)
    },
    medals: getMedalCounts(items),
    achievements: items
  };
}

async function getPortfolioPhoto(slug) {
  const student = await findPublicStudent(slug);
  const photo = await findPortfolioPhotoFile(student);
  if (!photo) throw new AppError('Foto profil tidak tersedia.', 404);
  return photo;
}

async function listAchievements(limit = 6) {
  const achievements = await Achievement.findAll({
    where: { status: 'verified' },
    attributes: ['id', 'date', 'level', 'organizer', 'skkm_points', 'status', 'certificate_url', 'evidence_url'],
    include: achievementIncludes(),
    order: [['date', 'DESC']],
    limit
  });

  return Promise.all(achievements.map((item) => serializeAchievement(item)));
}

async function getAchievement(id) {
  const achievement = await Achievement.findOne({
    where: { id },
    attributes: ['id', 'date', 'level', 'organizer', 'skkm_points', 'status', 'certificate_url', 'evidence_url'],
    include: achievementIncludes()
  });
  if (!achievement || plain(achievement).status !== 'verified') {
    throw new AppError('Prestasi tidak ditemukan atau belum diverifikasi.', 404);
  }
  return serializeAchievement(achievement);
}

async function getAchievementDocument(id, documentType) {
  const document = publicDocumentTypes[documentType];
  if (!document) throw new AppError('Dokumen tidak ditemukan.', 404);

  const includes = [{
    model: User,
    as: 'user',
    attributes: ['id'],
    include: [{
      model: Student,
      as: 'student',
      attributes: ['id'],
      where: { is_public: true },
      required: true
    }],
    required: true
  }];
  if (documentType === 'certificate') {
    includes.push({
      model: Certificate,
      as: 'certificate',
      attributes: ['file_url']
    });
  }

  const achievement = await Achievement.findOne({
    where: { id },
    attributes: ['id', 'status', document.field],
    include: includes
  });
  if (!achievement || plain(achievement).status !== 'verified') {
    throw new AppError('Prestasi tidak ditemukan atau belum diverifikasi.', 404);
  }

  const reference = getDocumentReference(plain(achievement), documentType);
  if (!isPublicDocumentReference(reference, documentType)) {
    throw new AppError('Dokumen tidak tersedia.', 404);
  }

  const folder = getDocumentFolder(reference, documentType);
  if (!folder) throw new AppError('Dokumen tidak tersedia.', 404);
  const filename = reference.slice(`/uploads/${folder}/`.length);
  const directory = path.resolve(uploadDirectory, folder);
  const filePath = path.resolve(directory, filename);
  if (path.dirname(filePath) !== directory) throw new AppError('Dokumen tidak tersedia.', 404);

  try {
    const file = await fs.lstat(filePath);
    if (!file.isFile()) throw new AppError('Dokumen tidak tersedia.', 404);
  } catch (error) {
    if (error.code === 'ENOENT') throw new AppError('Dokumen tidak tersedia.', 404);
    throw error;
  }

  return { filePath, mimeType: getDocumentMimeType(reference) };
}

async function getPublicStats() {
  const [totalCompetitions, activeCompetitions, totalAchievements, activeProgramRows] = await Promise.all([
    Competition.count({ where: { status: { [Op.in]: publicCompetitionStatuses } } }),
    Competition.count({
      where: {
        status: { [Op.in]: registerableCompetitionStatuses },
        registration_deadline: { [Op.gt]: new Date() }
      }
    }),
    Achievement.count({ where: { status: 'verified' } }),
    sequelize.query(
      `SELECT students.program_studi AS program_studi, COUNT(achievements.id) AS achievement_count
       FROM students
       INNER JOIN achievements ON achievements.user_id = students.user_id
       WHERE achievements.status = :status
       GROUP BY students.program_studi
       ORDER BY achievement_count DESC, students.program_studi ASC
       LIMIT 1`,
      { replacements: { status: 'verified' }, type: QueryTypes.SELECT }
    )
  ]);

  return {
    total_competitions: totalCompetitions,
    active_competitions: activeCompetitions,
    total_achievements: totalAchievements,
    most_active_program_study: activeProgramRows[0]?.program_studi || null
  };
}

function getProgramStudies() {
  return PROGRAM_STUDIES;
}

module.exports = {
  getAchievement,
  getAchievementDocument,
  getPortfolio,
  getPortfolioPhoto,
  getPublicStats,
  getProgramStudies,
  listAchievements,
  publicCompetitionStatuses
};

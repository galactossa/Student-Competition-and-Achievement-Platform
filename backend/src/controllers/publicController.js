const publicService = require('../services/publicService');
const { success } = require('../utils/response');

async function listAchievements(req, res, next) {
  try {
    return success(
      res,
      await publicService.listAchievements(req.validatedQuery.limit),
      'Daftar prestasi berhasil diambil.'
    );
  } catch (error) {
    return next(error);
  }
}

async function getAchievement(req, res, next) {
  try {
    return success(
      res,
      await publicService.getAchievement(req.params.id),
      'Detail prestasi berhasil diambil.'
    );
  } catch (error) {
    return next(error);
  }
}

async function getAchievementDocument(req, res, next) {
  try {
    const { filePath, mimeType } = await publicService.getAchievementDocument(
      req.params.id,
      req.params.documentType
    );
    return res.sendFile(filePath, {
      headers: {
        'Cache-Control': 'no-store',
        'Content-Disposition': 'inline',
        'Content-Type': mimeType,
        'Cross-Origin-Resource-Policy': 'cross-origin',
        'X-Content-Type-Options': 'nosniff'
      }
    }, (error) => {
      if (error) return next(error);
    });
  } catch (error) {
    return next(error);
  }
}

async function getPortfolio(req, res, next) {
  try {
    return success(
      res,
      await publicService.getPortfolio(req.params.slug),
      'Portofolio mahasiswa berhasil diambil.'
    );
  } catch (error) {
    return next(error);
  }
}

async function getPortfolioPhoto(req, res, next) {
  try {
    const { filePath, mimeType } = await publicService.getPortfolioPhoto(req.params.slug);
    return res.sendFile(filePath, {
      headers: {
        'Cache-Control': 'no-store',
        'Content-Type': mimeType,
        'Cross-Origin-Resource-Policy': 'cross-origin',
        'X-Content-Type-Options': 'nosniff'
      }
    }, (error) => {
      if (error) next(error);
    });
  } catch (error) {
    return next(error);
  }
}

async function stats(_req, res, next) {
  try {
    return success(res, await publicService.getPublicStats(), 'Statistik publik berhasil diambil.');
  } catch (error) {
    return next(error);
  }
}

function programStudies(_req, res) {
  return success(res, publicService.getProgramStudies(), 'Daftar program studi berhasil diambil.');
}

module.exports = {
  getAchievement,
  getAchievementDocument,
  getPortfolio,
  getPortfolioPhoto,
  listAchievements,
  programStudies,
  stats
};

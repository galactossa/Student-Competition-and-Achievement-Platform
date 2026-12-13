const express = require('express');
const publicController = require('../controllers/publicController');
const validate = require('../middlewares/validate');
const {
  achievementDocumentParamsSchema,
  achievementIdParamsSchema,
  achievementListQuerySchema
} = require('../validators/publicValidator');

const router = express.Router();

router.get('/achievements', validate(achievementListQuerySchema, 'query'), publicController.listAchievements);
router.get(
  '/achievements/:id',
  validate(achievementIdParamsSchema, 'params'),
  publicController.getAchievement
);
router.get(
  '/achievements/:id/documents/:documentType',
  validate(achievementDocumentParamsSchema, 'params'),
  publicController.getAchievementDocument
);
router.get('/stats', publicController.stats);
router.get('/program-studies', publicController.programStudies);

module.exports = router;

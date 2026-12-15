const { z } = require('zod');

const achievementListQuerySchema = z.object({
  limit: z.coerce.number({ error: 'Batas data harus berupa angka.' })
    .int('Batas data harus berupa bilangan bulat.')
    .min(1, 'Batas data minimal 1.')
    .max(50, 'Batas data maksimal 50.')
    .default(6)
});

const achievementIdParamsSchema = z.object({
  id: z.coerce.number({ error: 'ID prestasi harus berupa angka.' })
    .int('ID prestasi harus berupa bilangan bulat.')
    .positive('ID prestasi harus lebih besar dari 0.')
});

const achievementDocumentParamsSchema = achievementIdParamsSchema.extend({
  documentType: z.enum(['certificate', 'evidence'])
});

const publicPortfolioSlugSchema = z.object({
  slug: z.string().trim().min(1).max(100)
});

module.exports = {
  achievementDocumentParamsSchema,
  achievementIdParamsSchema,
  achievementListQuerySchema,
  publicPortfolioSlugSchema
};

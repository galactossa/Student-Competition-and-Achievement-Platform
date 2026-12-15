const { z } = require('zod');

const createGallerySchema = z.object({
  title: z.string({ error: 'Judul foto wajib diisi.' })
    .trim()
    .min(1, 'Judul foto wajib diisi.')
    .max(200, 'Judul foto maksimal 200 karakter.'),
  description: z.preprocess(
    (value) => value === '' || value === null ? undefined : value,
    z.string().trim().max(5000, 'Deskripsi maksimal 5000 karakter.').optional()
  ),
  competition_id: z.preprocess(
    (value) => value === '' || value === null ? undefined : value,
    z.coerce.number().int().positive('Kompetisi tidak valid.').optional()
  )
});

const galleryIdSchema = z.object({
  id: z.coerce.number().int().positive('ID foto tidak valid.')
});

module.exports = { createGallerySchema, galleryIdSchema };

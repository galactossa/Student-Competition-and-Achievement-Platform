const { z } = require('zod');

const optionalText = (max, label) => z.preprocess(
  (value) => value === '' || value === null ? undefined : value,
  z.string().trim().max(max, `${label} maksimal ${max} karakter.`).optional()
);

const optionalUrl = (label) => z.preprocess(
  (value) => value === '' || value === null ? undefined : value,
  z.string().trim().url(`${label} harus berupa URL yang valid.`).max(255).optional()
);

const createSubmissionSchema = z.object({
  competition_id: z.coerce.number().int().positive('Kompetisi tidak valid.'),
  team_id: z.preprocess(
    (value) => value === '' || value === null ? undefined : value,
    z.coerce.number().int().positive('Tim tidak valid.').optional()
  ),
  title: z.string({ error: 'Judul karya wajib diisi.' })
    .trim()
    .min(1, 'Judul karya wajib diisi.')
    .max(200, 'Judul karya maksimal 200 karakter.'),
  description: optionalText(5000, 'Deskripsi'),
  repository_url: optionalUrl('Link repository'),
  demo_url: optionalUrl('Link demo'),
  video_url: optionalUrl('Link video')
}).strict();

const updateSubmissionSchema = z.object({
  title: z.string({ error: 'Judul karya wajib diisi.' })
    .trim()
    .min(1, 'Judul karya wajib diisi.')
    .max(200, 'Judul karya maksimal 200 karakter.'),
  description: optionalText(5000, 'Deskripsi'),
  repository_url: optionalUrl('Link repository'),
  demo_url: optionalUrl('Link demo'),
  video_url: optionalUrl('Link video')
}).strict();

const submissionIdSchema = z.object({
  id: z.coerce.number().int().positive('ID submission tidak valid.')
});

const versionParamsSchema = z.object({
  id: z.coerce.number().int().positive('ID submission tidak valid.'),
  version: z.coerce.number().int().positive('Versi submission tidak valid.')
});

const submissionStatusSchema = z.object({
  status: z.enum(['draft', 'submitted', 'under_review', 'revision', 'final_submission', 'completed'], {
    error: 'Status submission tidak valid.'
  }),
  revision_note: optionalText(5000, 'Catatan revisi')
}).superRefine((value, context) => {
  if (value.status === 'revision' && !value.revision_note) {
    context.addIssue({
      code: 'custom',
      path: ['revision_note'],
      message: 'Catatan revisi wajib diisi.'
    });
  }
});

module.exports = {
  createSubmissionSchema,
  submissionIdSchema,
  submissionStatusSchema,
  updateSubmissionSchema,
  versionParamsSchema
};

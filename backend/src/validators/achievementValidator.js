const { z } = require('zod');

const achievementInputSchema = z.object({
  competition_id: z.coerce.number().int().positive('Kompetisi tidak valid.'),
  result_title: z.string({ error: 'Nama prestasi wajib diisi.' })
    .trim()
    .min(1, 'Nama prestasi wajib diisi.')
    .max(150, 'Nama prestasi maksimal 150 karakter.'),
  level: z.enum(['Lokal', 'Regional', 'Nasional', 'Internasional'], {
    error: 'Tingkat kompetisi tidak valid.'
  }),
  organizer: z.string({ error: 'Penyelenggara wajib diisi.' })
    .trim()
    .min(1, 'Penyelenggara wajib diisi.')
    .max(150, 'Nama penyelenggara maksimal 150 karakter.'),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Tanggal prestasi tidak valid.')
    .refine((value) => {
      const date = new Date(`${value}T00:00:00Z`);
      return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
    }, 'Tanggal prestasi tidak valid.'),
  result_type: z.enum(['winner', 'finalist', 'participation'], {
    error: 'Jenis pencapaian tidak valid.'
  }).default('participation'),
  position: z.preprocess(
    (value) => value === '' || value === null ? undefined : value,
    z.coerce.number().int().min(1).max(3).optional()
  )
}).strict().superRefine((value, context) => {
  if (value.result_type === 'winner' && !value.position) {
    context.addIssue({
      code: 'custom',
      path: ['position'],
      message: 'Pilih peringkat juara 1 sampai 3.'
    });
  }
  if (value.result_type !== 'winner' && value.position) {
    context.addIssue({
      code: 'custom',
      path: ['position'],
      message: 'Peringkat hanya diisi untuk pencapaian juara.'
    });
  }
});

const achievementIdSchema = z.object({
  id: z.coerce.number().int().positive('ID prestasi tidak valid.')
});

const achievementDocumentParamsSchema = z.object({
  id: z.coerce.number().int().positive('ID prestasi tidak valid.'),
  documentType: z.enum(['certificate', 'evidence'], {
    error: 'Jenis dokumen tidak valid.'
  })
});

const achievementVerificationSchema = z.object({
  action: z.enum(['approve', 'revision', 'reject'], {
    error: 'Aksi verifikasi tidak valid.'
  }),
  notes: z.preprocess(
    (value) => value === '' || value === null ? undefined : value,
    z.string().trim().max(5000, 'Catatan maksimal 5000 karakter.').optional()
  )
}).strict().superRefine((value, context) => {
  if (value.action !== 'approve' && !value.notes) {
    context.addIssue({
      code: 'custom',
      path: ['notes'],
      message: 'Catatan wajib diisi untuk revisi atau penolakan.'
    });
  }
});

module.exports = {
  achievementDocumentParamsSchema,
  achievementIdSchema,
  achievementInputSchema,
  achievementVerificationSchema
};

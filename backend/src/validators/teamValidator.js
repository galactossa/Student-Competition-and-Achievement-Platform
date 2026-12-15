const { z } = require('zod');

const createTeamSchema = z.object({
  competition_id: z.coerce.number().int().positive('Kompetisi tidak valid.'),
  name: z.string().trim().min(2, 'Nama tim minimal 2 karakter.').max(150, 'Nama tim maksimal 150 karakter.'),
  leader_id: z.coerce.number().int().positive('Ketua tim tidak valid.')
});

const inviteTeamMemberSchema = z.object({
  nim: z.preprocess(
    (value) => value === '' || value === null ? undefined : value,
    z.string().trim().min(1).max(20).optional()
  ),
  email: z.preprocess(
    (value) => value === '' || value === null ? undefined : value,
    z.string().trim().email('Email undangan tidak valid.').max(150).transform((value) => value.toLowerCase()).optional()
  )
}).refine((value) => Boolean(value.nim) !== Boolean(value.email), {
  path: ['nim'],
  message: 'Masukkan NIM atau email, tetapi bukan keduanya.'
});

const teamIdSchema = z.object({
  id: z.coerce.number().int().positive('ID tim tidak valid.')
});

const teamStatusSchema = z.object({
  status: z.enum(['approved', 'rejected'], { error: 'Status tim tidak valid.' })
});

const teamIdParamSchema = z.object({
  teamId: z.coerce.number().int().positive('ID tim tidak valid.')
});

const userIdParamSchema = z.object({
  userId: z.coerce.number().int().positive('ID anggota tidak valid.')
});

const teamMemberParamSchema = teamIdParamSchema.extend(userIdParamSchema.shape);

const documentIdParamSchema = z.object({
  docId: z.coerce.number().int().positive('ID dokumen tidak valid.')
});

const teamDocumentParamSchema = teamIdParamSchema.extend(documentIdParamSchema.shape);

const updateTeamSchema = z.object({
  name: z.string().trim().min(2, 'Nama tim minimal 2 karakter.').max(150, 'Nama tim maksimal 150 karakter.').optional(),
  description: z.string().trim().max(5000, 'Deskripsi tim maksimal 5000 karakter.').optional()
});

const changeLeaderSchema = z.object({
  new_leader_id: z.coerce.number().int().positive('Ketua tim baru tidak valid.')
});

const teamDocumentSchema = z.object({
  title: z.preprocess(
    (value) => value === '' || value === null ? undefined : value,
    z.string().trim().min(1, 'Nama dokumen tidak boleh kosong.').max(200, 'Nama dokumen maksimal 200 karakter.').optional()
  )
});

module.exports = {
  createTeamSchema,
  inviteTeamMemberSchema,
  teamDocumentSchema,
  teamDocumentParamSchema,
  teamIdParamSchema,
  teamMemberParamSchema,
  teamIdSchema,
  teamStatusSchema,
  updateTeamSchema,
  changeLeaderSchema,
  userIdParamSchema,
  documentIdParamSchema
};

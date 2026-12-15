const { z } = require('zod');

const assignmentIdSchema = z.object({
  id: z.coerce.number().int().positive('ID penugasan mentor tidak valid.')
});

const teamIdSchema = z.object({
  id: z.coerce.number().int().positive('ID tim tidak valid.')
});

const teamIdParamSchema = z.object({
  teamId: z.coerce.number().int().positive('ID tim tidak valid.')
});

const assignMentorSchema = z.object({
  mentor_id: z.coerce.number().int().positive('Mentor tidak valid.'),
  notes: z.string().trim().max(2000, 'Catatan maksimal 2000 karakter.').optional().nullable()
});

const mentorNoteSchema = z.object({
  content: z.string().trim().min(1, 'Catatan tidak boleh kosong.').max(5000, 'Catatan maksimal 5000 karakter.'),
  type: z.enum(['comment', 'progress', 'evaluation'])
});

module.exports = {
  assignmentIdSchema,
  teamIdSchema,
  teamIdParamSchema,
  assignMentorSchema,
  mentorNoteSchema
};

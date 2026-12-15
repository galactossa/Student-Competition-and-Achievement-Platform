const { z } = require('zod');

const createRegistrationSchema = z.object({
  competition_id: z.coerce.number().int().positive('Kompetisi tidak valid.'),
  participation_type: z.literal('individual', {
    error: 'Untuk saat ini pendaftaran hanya tersedia secara individu.'
  })
});

const registrationIdSchema = z.object({
  id: z.coerce.number().int().positive('ID pendaftaran tidak valid.')
});

const registrationStatusSchema = z.object({
  status: z.enum(['registered', 'confirmed', 'participating', 'completed'], {
    error: 'Status pendaftaran tidak valid.'
  })
});

module.exports = {
  createRegistrationSchema,
  registrationIdSchema,
  registrationStatusSchema
};

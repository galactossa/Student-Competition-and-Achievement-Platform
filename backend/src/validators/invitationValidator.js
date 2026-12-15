const { z } = require('zod');

const invitationIdSchema = z.object({
  id: z.coerce.number().int().positive('ID undangan tidak valid.')
});

module.exports = { invitationIdSchema };

const { z } = require('zod');
const PROGRAM_STUDIES = require('../constants/programStudies');

const optionalText = (max, message) => z.preprocess(
  (value) => value === '' || value === null ? null : value,
  z.string().trim().max(max, message).nullable().optional()
);

const optionalBoolean = z.preprocess(
  (value) => value === 'true' ? true : value === 'false' ? false : value,
  z.boolean().optional()
);

const updateStudentProfileSchema = z.object({
  bio: optionalText(2000, 'Bio maksimal 2000 karakter.'),
  phone: z.preprocess(
    (value) => value === '' || value === null ? null : value,
    z.string()
      .trim()
      .regex(/^[+0-9() -]{7,20}$/, 'Nomor telepon tidak valid.')
      .nullable()
      .optional()
  ),
  is_public: optionalBoolean,
  nim: z.preprocess(
    (value) => value === '' || value === null ? undefined : value,
    z.string().regex(/^\d{8,20}$/, 'NIM harus terdiri dari 8 sampai 20 digit.').optional()
  ),
  program_studi: z.preprocess(
    (value) => value === '' || value === null ? undefined : value,
    z.enum(PROGRAM_STUDIES, { error: 'Program studi tidak valid.' }).optional()
  ),
  angkatan: z.preprocess(
    (value) => value === '' || value === null || value === undefined ? undefined : Number(value),
    z.number().int().min(1900).max(2100).optional()
  )
}).strict().refine((data) => (
  data.nim === undefined && data.program_studi === undefined && data.angkatan === undefined
) || (
  data.nim !== undefined && data.program_studi !== undefined && data.angkatan !== undefined
), {
  message: 'NIM, program studi, dan angkatan harus diisi bersamaan.',
  path: ['nim']
});

module.exports = { updateStudentProfileSchema };

const { z } = require('zod');

const roles = [
  'super_admin',
  'admin_pka',
  'mahasiswa',
  'verifier',
  'pimpinan',
  'prodi',
  'pembina',
  'competition_organizer'
];

const idSchema = z.object({
  id: z.coerce.number().int().positive('ID pengguna tidak valid.')
});

const listQuerySchema = z.object({
  q: z.string().trim().max(150, 'Pencarian maksimal 150 karakter.').optional(),
  role: z.enum(roles, { error: 'Peran pengguna tidak valid.' }).optional(),
  page: z.coerce.number().int().min(1, 'Halaman minimal 1.').default(1),
  limit: z.coerce.number().int().min(1).max(50, 'Batas data maksimal 50.').default(10)
});

const roleSchema = z.object({
  role: z.enum(roles, { error: 'Peran pengguna tidak valid.' })
});

const statusSchema = z.object({
  is_active: z.boolean({ error: 'Status aktif harus bernilai benar atau salah.' })
});

module.exports = { idSchema, listQuerySchema, roleSchema, statusSchema };

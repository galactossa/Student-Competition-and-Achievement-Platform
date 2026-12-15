const { Op, ForeignKeyConstraintError } = require('sequelize');
const { Team, User } = require('../models');
const AppError = require('../utils/appError');

const userAttributes = [
  'id',
  'name',
  'email',
  'role',
  'isActive',
  'createdAt',
  'nidn',
  'nip',
  'program_studi',
  'jabatan'
];

function serializeUser(user) {
  const record = user?.toJSON ? user.toJSON() : user;
  return {
    id: record.id,
    name: record.name,
    email: record.email,
    role: record.role,
    is_active: record.isActive,
    created_at: record.createdAt,
    nidn: record.nidn,
    nip: record.nip,
    program_studi: record.program_studi,
    jabatan: record.jabatan
  };
}

async function getUsers(query) {
  const where = {};
  if (query.role) where.role = query.role;
  if (query.q) {
    where[Op.or] = [
      { name: { [Op.like]: `%${query.q}%` } },
      { email: { [Op.like]: `%${query.q}%` } }
    ];
  }
  const { count, rows } = await User.findAndCountAll({
    attributes: userAttributes,
    where,
    order: [['createdAt', 'DESC']],
    limit: query.limit,
    offset: (query.page - 1) * query.limit
  });
  return {
    data: rows.map(serializeUser),
    meta: {
      page: query.page,
      limit: query.limit,
      total: count,
      totalPages: Math.ceil(count / query.limit)
    }
  };
}

async function findUser(id) {
  const user = await User.findByPk(id, { attributes: userAttributes });
  if (!user) throw new AppError('Pengguna tidak ditemukan.', 404);
  return user;
}

async function ensureSuperAdminRemains(user, actorId) {
  if (user.role !== 'super_admin' || !user.isActive) return;
  const activeAdmins = await User.count({ where: { role: 'super_admin', isActive: true } });
  if (activeAdmins <= 1) {
    throw new AppError('Aksi ini akan menonaktifkan satu-satunya Super Admin aktif.', 409);
  }
  if (Number(user.id) === Number(actorId)) {
    throw new AppError('Super Admin tidak dapat mengubah atau menghapus akunnya sendiri.', 409);
  }
}

async function updateRole(id, role, actorId) {
  const user = await findUser(id);
  if (Number(user.id) === Number(actorId)) {
    throw new AppError('Anda tidak dapat mengubah peran akun yang sedang digunakan.', 409);
  }
  if (user.role === 'super_admin' && role !== 'super_admin') {
    await ensureSuperAdminRemains(user, actorId);
  }
  await user.update({ role });
  return serializeUser(user);
}

async function updateStatus(id, isActive, actorId) {
  const user = await findUser(id);
  if (Number(user.id) === Number(actorId) && !isActive) {
    throw new AppError('Anda tidak dapat menonaktifkan akun yang sedang digunakan.', 409);
  }
  if (!isActive) await ensureSuperAdminRemains(user, actorId);
  await user.update({ isActive });
  return serializeUser(user);
}

async function deleteUser(id, actorId) {
  const user = await findUser(id);
  if (Number(user.id) === Number(actorId)) {
    throw new AppError('Anda tidak dapat menghapus akun yang sedang digunakan.', 409);
  }
  await ensureSuperAdminRemains(user, actorId);
  if (await Team.count({ where: { leader_id: user.id } })) {
    throw new AppError('Pengguna tidak dapat dihapus karena masih menjadi ketua tim.', 409);
  }
  try {
    await user.destroy();
  } catch (error) {
    if (error instanceof ForeignKeyConstraintError) {
      throw new AppError('Pengguna tidak dapat dihapus karena masih memiliki data terkait.', 409);
    }
    throw error;
  }
}

module.exports = { deleteUser, getUsers, updateRole, updateStatus };

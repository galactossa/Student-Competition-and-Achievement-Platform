const { Op } = require('sequelize');
const { AuditLog, User } = require('../models');
const AppError = require('../utils/appError');

async function list(query) {
  const page = Math.max(1, Number.parseInt(query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, Number.parseInt(query.limit, 10) || 20));
  const where = {};

  if (query.user_id) {
    const userId = Number(query.user_id);
    if (!Number.isInteger(userId) || userId < 1) throw new AppError('ID pengguna tidak valid.', 422);
    where.user_id = userId;
  }
  if (query.action?.trim()) where.action = query.action.trim();
  if (query.model?.trim()) where.model_type = query.model.trim();
  if (query.from || query.to) {
    where.created_at = {};
    if (query.from) {
      const from = new Date(`${query.from}T00:00:00.000Z`);
      if (Number.isNaN(from.getTime())) throw new AppError('Tanggal awal tidak valid.', 422);
      where.created_at[Op.gte] = from;
    }
    if (query.to) {
      const to = new Date(`${query.to}T23:59:59.999Z`);
      if (Number.isNaN(to.getTime())) throw new AppError('Tanggal akhir tidak valid.', 422);
      where.created_at[Op.lte] = to;
    }
  }

  const result = await AuditLog.findAndCountAll({
    where,
    attributes: ['id', 'user_id', 'action', 'model_type', 'model_id', 'ip_address', 'created_at'],
    include: [{ model: User, as: 'user', attributes: ['id', 'name', 'email'] }],
    order: [['created_at', 'DESC'], ['id', 'DESC']],
    limit,
    offset: (page - 1) * limit,
    distinct: true
  });
  return {
    items: result.rows,
    meta: {
      page,
      limit,
      total: result.count,
      totalPages: Math.ceil(result.count / limit)
    }
  };
}

module.exports = { list };

import api from './axios';

export const auditLogApi = {
  list: (params) => api.get('/admin/audit-logs', { params })
};

import api from './axios';

export const adminUserApi = {
  list: (params) => api.get('/admin/users', { params }),
  updateRole: (id, role) => api.patch(`/admin/users/${id}/role`, { role }),
  updateStatus: (id, is_active) => api.patch(`/admin/users/${id}/status`, { is_active }),
  remove: (id) => api.delete(`/admin/users/${id}`)
};

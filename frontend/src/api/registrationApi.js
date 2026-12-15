import api from './axios';

export const registrationApi = {
  create: (data) => api.post('/registrations', data),
  listMine: () => api.get('/registrations/me'),
  listAll: () => api.get('/registrations'),
  updateStatus: (id, status) => api.patch(`/registrations/${id}/status`, { status })
};

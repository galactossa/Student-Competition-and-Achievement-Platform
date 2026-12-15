import api from './axios';

export const achievementApi = {
  create: (formData) => api.post('/achievements', formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }),
  resubmit: (id, formData) => api.put(`/achievements/${id}`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }),
  listMine: () => api.get('/achievements/me'),
  listCompetitions: () => api.get('/achievements/competitions'),
  listForVerification: () => api.get('/admin/achievements'),
  verify: (id, data) => api.patch(`/admin/achievements/${id}/verify`, data),
  getPrivateDocument: (id, documentType) => api.get(
    `/achievements/${id}/documents/${documentType}`,
    { responseType: 'blob' }
  )
};

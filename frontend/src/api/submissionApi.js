import api from './axios';

export const submissionApi = {
  create: (formData) => api.post('/submissions', formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }),
  update: (id, formData) => api.put(`/submissions/${id}`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }),
  listMine: () => api.get('/submissions/me'),
  listAdmin: () => api.get('/admin/submissions'),
  updateStatus: (id, data) => api.patch(`/admin/submissions/${id}/status`, data),
  downloadVersion: (id, version) => api.get(
    `/submissions/${id}/versions/${version}/file`,
    { responseType: 'blob' }
  )
};

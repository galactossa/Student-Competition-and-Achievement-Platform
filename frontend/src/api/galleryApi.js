import api from './axios';

export const galleryApi = {
  listPublic: () => api.get('/public/gallery'),
  listAdmin: () => api.get('/admin/gallery'),
  create: (formData) => api.post('/admin/gallery', formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }),
  remove: (id) => api.delete(`/admin/gallery/${id}`)
};

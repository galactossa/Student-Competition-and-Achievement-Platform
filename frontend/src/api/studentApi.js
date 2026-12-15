import api from './axios';

export const studentApi = {
  updateProfile: (formData) => api.put('/students/me', formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }),
  getMyPhoto: () => api.get('/students/me/photo', { responseType: 'blob' })
};

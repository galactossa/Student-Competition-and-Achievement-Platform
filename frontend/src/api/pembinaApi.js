import api from './axios';

export const pembinaApi = {
  getProfile: () => api.get('/pembina/profile')
};

import api from './axios';

export const analyticsApi = {
  getOverview: () => api.get('/analytics')
};

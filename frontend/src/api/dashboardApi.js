import api from './axios';

export const dashboardApi = {
  getStudent: () => api.get('/dashboard/student'),
  getAdmin: () => api.get('/dashboard/admin'),
  getReadonly: () => api.get('/dashboard/readonly')
};

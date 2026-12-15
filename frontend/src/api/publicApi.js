import api from './axios';

export const publicApi = {
  listPublicCompetitions: (params) => api.get('/public/competitions', { params }),
  getPublicCompetitionDetail: (slug) => api.get(`/public/competitions/${encodeURIComponent(slug)}`),
  getPublicCategories: () => api.get('/public/competition-categories'),
  listPublicAchievements: (params) => api.get('/public/achievements', { params }),
  getPublicAchievementDetail: (id) => api.get(`/public/achievements/${encodeURIComponent(id)}`),
  getPublicPortfolio: (slug) => api.get(`/public/portfolio/${encodeURIComponent(slug)}`),
  getPublicStats: () => api.get('/public/stats'),
  getProgramStudies: () => api.get('/public/program-studies')
};

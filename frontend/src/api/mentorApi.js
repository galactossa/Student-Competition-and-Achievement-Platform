import api from './axios';

export const mentorApi = {
  listPendingTeams: () => api.get('/admin/teams/pending-mentor'),
  listAssignments: () => api.get('/admin/teams/mentor-assignments'),
  listMentors: () => api.get('/admin/users/mentors'),
  assign: (teamId, data) => api.post(`/admin/teams/${teamId}/assign-mentor`, data),
  removeAssignment: (id) => api.delete(`/admin/mentor-assignments/${id}`),
  listTeams: () => api.get('/mentor/teams'),
  listNotes: (teamId) => api.get(`/mentor/teams/${teamId}/notes`),
  createNote: (teamId, data) => api.post(`/mentor/teams/${teamId}/notes`, data)
};

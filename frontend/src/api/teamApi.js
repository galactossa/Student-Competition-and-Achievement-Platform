import api from './axios';

export const teamApi = {
  create: (data) => api.post('/teams', data),
  listMine: () => api.get('/teams/me'),
  invite: (teamId, data) => api.post(`/teams/${teamId}/invite`, data),
  submitForApproval: (teamId) => api.patch(`/teams/${teamId}/submit`),
  removeMember: (teamId, userId) => api.delete(`/teams/${teamId}/members/${userId}`),
  changeLeader: (teamId, new_leader_id) => api.patch(`/teams/${teamId}/leader`, { new_leader_id }),
  updateTeam: (teamId, data) => api.patch(`/teams/${teamId}`, data, { headers: { 'Content-Type': 'multipart/form-data' } }),
  listDocuments: (teamId) => api.get(`/teams/${teamId}/documents`),
  addDocument: (teamId, data) => api.post(`/teams/${teamId}/documents`, data, { headers: { 'Content-Type': 'multipart/form-data' } }),
  deleteDocument: (teamId, docId) => api.delete(`/teams/${teamId}/documents/${docId}`),
  downloadDocument: (teamId, docId) => api.get(`/teams/${teamId}/documents/${docId}/file`, { responseType: 'blob' }),
  listAdmin: () => api.get('/admin/teams'),
  updateStatus: (id, status) => api.patch(`/admin/teams/${id}/status`, { status }),
  listMyInvitations: () => api.get('/invitations/me'),
  listAdminInvitations: () => api.get('/admin/invitations'),
  respondToInvitation: (id, decision) => api.patch(`/invitations/${id}/${decision}`)
};

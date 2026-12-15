import api from './axios';

export const calendarApi = {
  listEvents: () => api.get('/calendar/events'),
  listCompetitions: () => api.get('/calendar/competitions'),
  createEvent: (data) => api.post('/calendar/events', data),
  deleteEvent: (id) => api.delete(`/calendar/events/${id}`),
  listPublicCompetitions: () => api.get('/public/competitions/calendar')
};

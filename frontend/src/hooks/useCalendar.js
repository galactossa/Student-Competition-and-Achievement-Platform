import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { calendarApi } from '../api/calendarApi';

export function useCalendarEvents() {
  return useQuery({
    queryKey: ['calendarEvents'],
    queryFn: async () => (await calendarApi.listEvents()).data.data
  });
}

export function useCalendarCompetitions(enabled = true) {
  return useQuery({
    queryKey: ['calendarCompetitions'],
    queryFn: async () => (await calendarApi.listCompetitions()).data.data,
    enabled
  });
}

function useRefreshCalendar() {
  const queryClient = useQueryClient();
  return () => {
    queryClient.invalidateQueries({ queryKey: ['calendarEvents'] });
    queryClient.invalidateQueries({ queryKey: ['calendarCompetitions'] });
  };
}

export function useCreateCalendarEvent() {
  const refreshCalendar = useRefreshCalendar();
  return useMutation({
    mutationFn: calendarApi.createEvent,
    onSuccess: refreshCalendar,
    onError: (error) => toast.error(error.response?.data?.message || 'Event gagal ditambahkan ke kalender.')
  });
}

export function useDeleteCalendarEvent() {
  const refreshCalendar = useRefreshCalendar();
  return useMutation({
    mutationFn: calendarApi.deleteEvent,
    onSuccess: refreshCalendar,
    onError: (error) => toast.error(error.response?.data?.message || 'Event kalender gagal dihapus.')
  });
}

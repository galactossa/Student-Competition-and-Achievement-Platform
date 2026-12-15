import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { mentorApi } from '../api/mentorApi';

export function usePendingMentorTeams() {
  return useQuery({
    queryKey: ['pendingMentorTeams'],
    queryFn: async () => (await mentorApi.listPendingTeams()).data.data
  });
}

export function useMentorAssignments() {
  return useQuery({
    queryKey: ['mentorAssignments'],
    queryFn: async () => (await mentorApi.listAssignments()).data.data
  });
}

export function useAvailableMentors() {
  return useQuery({
    queryKey: ['availableMentors'],
    queryFn: async () => (await mentorApi.listMentors()).data.data
  });
}

export function useMentorTeams() {
  return useQuery({
    queryKey: ['mentorTeams'],
    queryFn: async () => (await mentorApi.listTeams()).data.data
  });
}

export function useMentorNotes(teamId) {
  return useQuery({
    queryKey: ['mentorNotes', teamId],
    queryFn: async () => (await mentorApi.listNotes(teamId)).data.data,
    enabled: Boolean(teamId)
  });
}

export function useAssignMentor() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ teamId, data }) => mentorApi.assign(teamId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['pendingMentorTeams'] });
      queryClient.invalidateQueries({ queryKey: ['mentorAssignments'] });
      queryClient.invalidateQueries({ queryKey: ['mentorTeams'] });
      queryClient.invalidateQueries({ queryKey: ['myTeams'] });
      toast.success('Mentor berhasil ditugaskan.');
    },
    onError: (error) => toast.error(error.response?.data?.message || 'Mentor gagal ditugaskan.')
  });
}

export function useRemoveMentorAssignment() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: mentorApi.removeAssignment,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['pendingMentorTeams'] });
      queryClient.invalidateQueries({ queryKey: ['mentorAssignments'] });
      queryClient.invalidateQueries({ queryKey: ['mentorTeams'] });
      queryClient.invalidateQueries({ queryKey: ['myTeams'] });
      toast.success('Penugasan mentor berhasil dihapus.');
    },
    onError: (error) => toast.error(error.response?.data?.message || 'Penugasan mentor gagal dihapus.')
  });
}

export function useCreateMentorNote(teamId) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data) => mentorApi.createNote(teamId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['mentorNotes', teamId] });
      queryClient.invalidateQueries({ queryKey: ['mentorTeams'] });
      queryClient.invalidateQueries({ queryKey: ['myTeams'] });
      toast.success('Catatan bimbingan berhasil disimpan.');
    },
    onError: (error) => toast.error(error.response?.data?.message || 'Catatan bimbingan gagal disimpan.')
  });
}

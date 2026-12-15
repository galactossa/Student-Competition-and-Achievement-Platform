import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { submissionApi } from '../api/submissionApi';

export function useMySubmissions() {
  return useQuery({
    queryKey: ['mySubmissions'],
    queryFn: async () => (await submissionApi.listMine()).data.data
  });
}

export function useAdminSubmissions() {
  return useQuery({
    queryKey: ['adminSubmissions'],
    queryFn: async () => (await submissionApi.listAdmin()).data.data
  });
}

function useSaveSubmission(mutationFn, successMessage) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['mySubmissions'] });
      queryClient.invalidateQueries({ queryKey: ['adminSubmissions'] });
      toast.success(successMessage);
    },
    onError: (error) => toast.error(error.response?.data?.message || 'Karya gagal disimpan.')
  });
}

export function useCreateSubmission() {
  return useSaveSubmission(submissionApi.create, 'Karya berhasil diunggah.');
}

export function useUpdateSubmission() {
  return useSaveSubmission(({ id, formData }) => submissionApi.update(id, formData), 'Versi karya berhasil diunggah.');
}

export function useUpdateSubmissionStatus() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status, revision_note }) => submissionApi.updateStatus(id, {
      status,
      ...(status === 'revision' ? { revision_note } : {})
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['adminSubmissions'] });
      queryClient.invalidateQueries({ queryKey: ['mySubmissions'] });
      toast.success('Status submission berhasil diperbarui.');
    },
    onError: (error) => toast.error(error.response?.data?.message || 'Status submission gagal diperbarui.')
  });
}

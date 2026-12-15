import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { registrationApi } from '../api/registrationApi';

export function useMyRegistrations(enabled = true) {
  return useQuery({
    queryKey: ['myRegistrations'],
    queryFn: async () => (await registrationApi.listMine()).data.data,
    enabled
  });
}

export function useAdminRegistrations() {
  return useQuery({
    queryKey: ['registrations'],
    queryFn: async () => (await registrationApi.listAll()).data.data
  });
}

export function useRegisterForCompetition() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: registrationApi.create,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['myRegistrations'] });
      queryClient.invalidateQueries({ queryKey: ['registrations'] });
      toast.success('Berhasil mendaftar kompetisi');
    },
    onError: (error) => toast.error(error.response?.data?.message || 'Pendaftaran kompetisi gagal.')
  });
}

export function useUpdateRegistrationStatus() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status }) => registrationApi.updateStatus(id, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['registrations'] });
      queryClient.invalidateQueries({ queryKey: ['myRegistrations'] });
      toast.success('Status pendaftaran berhasil diperbarui.');
    },
    onError: (error) => toast.error(error.response?.data?.message || 'Status pendaftaran gagal diperbarui.')
  });
}

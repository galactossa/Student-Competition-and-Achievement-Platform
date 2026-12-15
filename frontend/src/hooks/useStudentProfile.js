import { useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { studentApi } from '../api/studentApi';

export function useUpdateStudentProfile() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (formData) => (await studentApi.updateProfile(formData)).data.data,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['studentDashboard'] });
      toast.success('Profil berhasil diperbarui.');
    },
    onError: (error) => toast.error(error.response?.data?.message || 'Profil gagal diperbarui.')
  });
}

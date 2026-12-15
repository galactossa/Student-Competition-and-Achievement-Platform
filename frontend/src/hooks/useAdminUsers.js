import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { adminUserApi } from '../api/adminUserApi';

export function useAdminUsers(params) {
  return useQuery({
    queryKey: ['adminUsers', params],
    queryFn: async () => (await adminUserApi.list(params)).data,
    placeholderData: keepPreviousData
  });
}

function useUserMutation(mutationFn, successMessage) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['adminUsers'] });
      toast.success(successMessage);
    },
    onError: (error) => toast.error(error.response?.data?.message || 'Perubahan pengguna gagal disimpan.')
  });
}

export function useUpdateUserRole() {
  return useUserMutation(({ id, role }) => adminUserApi.updateRole(id, role), 'Peran pengguna berhasil diperbarui.');
}

export function useUpdateUserStatus() {
  return useUserMutation(({ id, is_active }) => adminUserApi.updateStatus(id, is_active), 'Status pengguna berhasil diperbarui.');
}

export function useDeleteUser() {
  return useUserMutation((id) => adminUserApi.remove(id), 'Pengguna berhasil dihapus.');
}

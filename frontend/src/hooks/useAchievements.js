import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { achievementApi } from '../api/achievementApi';

export function useMyAchievements() {
  return useQuery({
    queryKey: ['myAchievements'],
    queryFn: async () => (await achievementApi.listMine()).data.data
  });
}

export function useAchievementCompetitions() {
  return useQuery({
    queryKey: ['achievementCompetitions'],
    queryFn: async () => (await achievementApi.listCompetitions()).data.data
  });
}

export function useAchievementsForVerification() {
  return useQuery({
    queryKey: ['adminAchievements'],
    queryFn: async () => (await achievementApi.listForVerification()).data.data
  });
}

function useAchievementClaim(mutationFn, successMessage) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['myAchievements'] });
      queryClient.invalidateQueries({ queryKey: ['adminAchievements'] });
      queryClient.invalidateQueries({ queryKey: ['publicAchievements'] });
      queryClient.invalidateQueries({ queryKey: ['publicStats'] });
      toast.success(successMessage);
    },
    onError: (error) => toast.error(error.response?.data?.message || 'Klaim prestasi gagal diproses.')
  });
}

export function useCreateAchievement() {
  return useAchievementClaim(achievementApi.create, 'Klaim prestasi berhasil diajukan.');
}

export function useResubmitAchievement() {
  return useAchievementClaim(
    ({ id, formData }) => achievementApi.resubmit(id, formData),
    'Perbaikan klaim prestasi berhasil diajukan.'
  );
}

export function useVerifyAchievement() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, action, notes }) => achievementApi.verify(id, { action, notes }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['adminAchievements'] });
      queryClient.invalidateQueries({ queryKey: ['myAchievements'] });
      queryClient.invalidateQueries({ queryKey: ['publicAchievements'] });
      queryClient.invalidateQueries({ queryKey: ['publicStats'] });
      toast.success('Keputusan verifikasi prestasi berhasil disimpan.');
    },
    onError: (error) => toast.error(error.response?.data?.message || 'Verifikasi prestasi gagal disimpan.')
  });
}

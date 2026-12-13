import { useQuery } from '@tanstack/react-query';
import { publicApi } from '../api/publicApi';

export function usePublicStats() {
  return useQuery({
    queryKey: ['publicStats'],
    queryFn: async () => (await publicApi.getPublicStats()).data.data
  });
}

export function usePublicProgramStudies() {
  return useQuery({
    queryKey: ['publicProgramStudies'],
    queryFn: async () => (await publicApi.getProgramStudies()).data.data
  });
}

export function useRecentAchievements(limit = 3) {
  return useQuery({
    queryKey: ['publicAchievements', limit],
    queryFn: async () => (await publicApi.listPublicAchievements({ limit })).data.data
  });
}

export function usePublicAchievementDetail(id) {
  return useQuery({
    queryKey: ['publicAchievement', id],
    queryFn: async () => (await publicApi.getPublicAchievementDetail(id)).data.data,
    enabled: Boolean(id)
  });
}

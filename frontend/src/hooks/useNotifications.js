import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { notificationApi } from '../api/notificationApi';

const pollingInterval = 30_000;

export function useNotifications() {
  return useQuery({
    queryKey: ['notifications'],
    queryFn: async () => (await notificationApi.list()).data.data,
    refetchInterval: pollingInterval
  });
}

export function useUnreadNotificationCount() {
  return useQuery({
    queryKey: ['notificationUnreadCount'],
    queryFn: async () => (await notificationApi.unreadCount()).data.data.unread_count,
    refetchInterval: pollingInterval
  });
}

function useRefreshNotifications() {
  const queryClient = useQueryClient();
  return () => {
    queryClient.invalidateQueries({ queryKey: ['notifications'] });
    queryClient.invalidateQueries({ queryKey: ['notificationUnreadCount'] });
  };
}

export function useMarkNotificationRead() {
  const refreshNotifications = useRefreshNotifications();
  return useMutation({
    mutationFn: notificationApi.markAsRead,
    onSuccess: refreshNotifications,
    onError: (error) => toast.error(error.response?.data?.message || 'Notifikasi gagal diperbarui.')
  });
}

export function useMarkAllNotificationsRead() {
  const refreshNotifications = useRefreshNotifications();
  return useMutation({
    mutationFn: notificationApi.markAllAsRead,
    onSuccess: refreshNotifications,
    onError: (error) => toast.error(error.response?.data?.message || 'Notifikasi gagal diperbarui.')
  });
}

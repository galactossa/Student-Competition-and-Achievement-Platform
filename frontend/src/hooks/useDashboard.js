import { useQuery } from '@tanstack/react-query';
import { dashboardApi } from '../api/dashboardApi';

export function useStudentDashboard() {
  return useQuery({
    queryKey: ['studentDashboard'],
    queryFn: async () => (await dashboardApi.getStudent()).data.data
  });
}

export function useAdminDashboard(readonly = false) {
  return useQuery({
    queryKey: ['adminDashboard', readonly ? 'readonly' : 'admin'],
    queryFn: async () => (await (readonly
      ? dashboardApi.getReadonly()
      : dashboardApi.getAdmin())).data.data
  });
}

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { galleryApi } from '../api/galleryApi';

export function usePublicGallery() {
  return useQuery({
    queryKey: ['publicGallery'],
    queryFn: async () => (await galleryApi.listPublic()).data.data
  });
}

export function useAdminGallery() {
  return useQuery({
    queryKey: ['adminGallery'],
    queryFn: async () => (await galleryApi.listAdmin()).data.data
  });
}

export function useCreateGallery() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: galleryApi.create,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['adminGallery'] });
      queryClient.invalidateQueries({ queryKey: ['publicGallery'] });
      toast.success('Foto galeri berhasil diunggah.');
    },
    onError: (error) => toast.error(error.response?.data?.message || 'Foto galeri gagal diunggah.')
  });
}

export function useDeleteGallery() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: galleryApi.remove,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['adminGallery'] });
      queryClient.invalidateQueries({ queryKey: ['publicGallery'] });
      toast.success('Foto galeri berhasil dihapus.');
    },
    onError: (error) => toast.error(error.response?.data?.message || 'Foto galeri gagal dihapus.')
  });
}

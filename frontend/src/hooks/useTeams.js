import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { teamApi } from '../api/teamApi';

export function useMyTeams() {
  return useQuery({
    queryKey: ['myTeams'],
    queryFn: async () => (await teamApi.listMine()).data.data
  });
}

export function useMyInvitations() {
  return useQuery({
    queryKey: ['myInvitations'],
    queryFn: async () => (await teamApi.listMyInvitations()).data.data
  });
}

export function useAdminTeams() {
  return useQuery({
    queryKey: ['adminTeams'],
    queryFn: async () => (await teamApi.listAdmin()).data.data
  });
}

export function useCreateTeam() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data) => (await teamApi.create(data)).data.data,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['myTeams'] });
      toast.success('Tim berhasil dibuat.');
    },
    onError: (error) => toast.error(error.response?.data?.message || 'Tim gagal dibuat.')
  });
}

export function useInviteTeamMember() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ teamId, data }) => teamApi.invite(teamId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['myTeams'] });
      queryClient.invalidateQueries({ queryKey: ['myInvitations'] });
      queryClient.invalidateQueries({ queryKey: ['adminInvitations'] });
      toast.success('Undangan anggota berhasil dikirim.');
    },
    onError: (error) => toast.error(error.response?.data?.message || 'Undangan anggota gagal dikirim.')
  });
}

export function useRespondToInvitation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, decision }) => teamApi.respondToInvitation(id, decision),
    onSuccess: (_response, variables) => {
      queryClient.invalidateQueries({ queryKey: ['myInvitations'] });
      queryClient.invalidateQueries({ queryKey: ['myTeams'] });
      queryClient.invalidateQueries({ queryKey: ['adminTeams'] });
      toast.success(variables.decision === 'accept' ? 'Undangan berhasil diterima.' : 'Undangan berhasil ditolak.');
    },
    onError: (error) => toast.error(error.response?.data?.message || 'Undangan gagal diproses.')
  });
}

export function useUpdateTeamStatus() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status }) => teamApi.updateStatus(id, status),
    onSuccess: (_response, variables) => {
      queryClient.invalidateQueries({ queryKey: ['adminTeams'] });
      queryClient.invalidateQueries({ queryKey: ['myTeams'] });
      queryClient.invalidateQueries({ queryKey: ['registrations'] });
      queryClient.invalidateQueries({ queryKey: ['myRegistrations'] });
      toast.success(variables.status === 'approved' ? 'Tim berhasil disetujui.' : 'Tim ditolak.');
    },
    onError: (error) => toast.error(error.response?.data?.message || 'Status tim gagal diperbarui.')
  });
}

function useTeamMutation(mutationFn, successMessage) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['myTeams'] });
      queryClient.invalidateQueries({ queryKey: ['adminTeams'] });
      queryClient.invalidateQueries({ queryKey: ['teamDocuments'] });
      toast.success(successMessage);
    },
    onError: (error) => toast.error(error.response?.data?.message || 'Perubahan tim gagal disimpan.')
  });
}

export function useSubmitTeamForApproval() {
  return useTeamMutation((teamId) => teamApi.submitForApproval(teamId), 'Tim berhasil diajukan untuk persetujuan.');
}

export function useRemoveTeamMember() {
  return useTeamMutation(({ teamId, userId }) => teamApi.removeMember(teamId, userId), 'Anggota berhasil dihapus dari tim.');
}

export function useChangeTeamLeader() {
  return useTeamMutation(({ teamId, new_leader_id }) => teamApi.changeLeader(teamId, new_leader_id), 'Ketua tim berhasil diganti.');
}

export function useUpdateTeam() {
  return useTeamMutation(({ teamId, data }) => teamApi.updateTeam(teamId, data), 'Profil tim berhasil diperbarui.');
}

export function useTeamDocuments(teamId) {
  return useQuery({
    queryKey: ['teamDocuments', teamId],
    queryFn: async () => (await teamApi.listDocuments(teamId)).data.data,
    enabled: Boolean(teamId)
  });
}

export function useAddTeamDocument(teamId) {
  return useTeamMutation((data) => teamApi.addDocument(teamId, data), 'Dokumen tim berhasil diunggah.');
}

export function useDeleteTeamDocument(teamId) {
  return useTeamMutation((docId) => teamApi.deleteDocument(teamId, docId), 'Dokumen tim berhasil dihapus.');
}

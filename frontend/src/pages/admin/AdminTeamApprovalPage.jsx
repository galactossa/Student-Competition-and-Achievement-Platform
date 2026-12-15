import { useAdminTeams, useUpdateTeamStatus } from '../../hooks/useTeams';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import Spinner from '../../components/ui/Spinner';
import { formatStatus } from '../../utils/formatStatus';

const pendingStatuses = ['pending_approval'];

export default function AdminTeamApprovalPage() {
  const teamsQuery = useAdminTeams();
  const updateStatus = useUpdateTeamStatus();
  const teams = teamsQuery.data?.filter((team) => pendingStatuses.includes(team.status)) || [];

  if (teamsQuery.isPending) return <Spinner label="Memuat tim untuk disetujui..." />;
  if (teamsQuery.isError) {
    return <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">Daftar tim gagal dimuat.</p>;
  }

  function decide(team, status) {
    if (status === 'rejected' && !window.confirm(`Tolak tim "${team.name}"?`)) return;
    updateStatus.mutate({ id: team.id, status });
  }

  return (
    <div className="space-y-6">
      <header>
        <p className="text-sm font-semibold text-indigo-600">Administrasi</p>
        <h1 className="mt-1 text-2xl font-bold text-slate-900">Persetujuan Tim</h1>
        <p className="mt-2 text-sm text-slate-600">Tinjau tim yang telah diajukan sebelum mengesahkan pendaftaran kompetisi.</p>
      </header>
      {teams.length === 0 ? (
        <Card className="py-12 text-center text-sm text-slate-500">Tidak ada tim yang menunggu persetujuan.</Card>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
          <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th scope="col" className="px-4 py-3">Tim</th>
                <th scope="col" className="px-4 py-3">Kompetisi</th>
                <th scope="col" className="px-4 py-3">Ketua</th>
                <th scope="col" className="px-4 py-3">Anggota</th>
                <th scope="col" className="px-4 py-3">Status</th>
                <th scope="col" className="px-4 py-3 text-right">Keputusan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {teams.map((team) => (
                <tr key={team.id}>
                  <td className="px-4 py-4">
                    <p className="font-semibold text-slate-900">{team.name}</p>
                    <p className="mt-1 font-mono text-xs text-slate-500">{team.team_code}</p>
                  </td>
                  <td className="px-4 py-4 text-slate-700">{team.competition?.name || '—'}</td>
                  <td className="px-4 py-4">
                    <p className="font-medium text-slate-800">{team.leader?.name || '—'}</p>
                    <p className="mt-1 text-xs text-slate-500">{team.leader?.student?.nim || ''}</p>
                  </td>
                  <td className="px-4 py-4">
                    <p className="text-slate-700">{team.members?.length || 0}/4 orang</p>
                    <p className="mt-1 max-w-xs text-xs text-slate-500">
                      {team.members?.map((member) => member.name).join(', ') || '—'}
                    </p>
                  </td>
                  <td className="px-4 py-4 text-slate-700">{formatStatus(team.status)}</td>
                  <td className="px-4 py-4">
                    <div className="flex justify-end gap-2">
                      <Button type="button" size="sm" disabled={updateStatus.isPending} onClick={() => decide(team, 'approved')}>
                        Setujui
                      </Button>
                      <Button type="button" size="sm" variant="danger" disabled={updateStatus.isPending} onClick={() => decide(team, 'rejected')}>
                        Tolak
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

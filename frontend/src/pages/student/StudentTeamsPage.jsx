import { Link } from 'react-router-dom';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import Spinner from '../../components/ui/Spinner';
import { useMyTeams } from '../../hooks/useTeams';
import { formatStatus } from '../../utils/formatStatus';

const teamStatusLabels = {
  draft: 'Draf',
  pending_approval: 'Menunggu persetujuan',
  approved: 'Disetujui',
  rejected: 'Ditolak'
};

const teamStatusStyles = {
  draft: 'bg-slate-100 text-slate-700',
  pending_approval: 'bg-amber-100 text-amber-800',
  approved: 'bg-emerald-100 text-emerald-800',
  rejected: 'bg-rose-100 text-rose-800'
};

export default function StudentTeamsPage() {
  const teamsQuery = useMyTeams();

  if (teamsQuery.isPending) return <Spinner label="Memuat tim..." />;
  if (teamsQuery.isError) {
    return <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">Daftar tim gagal dimuat.</p>;
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-indigo-600">Tim Kompetisi</p>
          <h1 className="mt-1 text-2xl font-bold text-slate-900">Tim Saya</h1>
          <p className="mt-2 text-sm text-slate-600">Daftar tim yang Anda pimpin atau ikuti.</p>
        </div>
        <Link to="/competitions"><Button type="button">Pilih Kompetisi</Button></Link>
      </header>
      {teamsQuery.data.length === 0 ? (
        <Card className="py-12 text-center">
          <p className="font-semibold text-slate-800">Anda belum tergabung dalam tim.</p>
          <p className="mt-2 text-sm text-slate-500">Pilih kompetisi dan buat tim dari halaman detailnya.</p>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {teamsQuery.data.map((team) => (
            <Card key={team.id} className="space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="truncate text-lg font-bold text-slate-900">{team.name}</h2>
                  <p className="mt-1 font-mono text-xs text-slate-500">{team.team_code}</p>
                </div>
                <span className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${teamStatusStyles[team.status] || 'bg-slate-100 text-slate-700'}`}>
                  {teamStatusLabels[team.status] || formatStatus(team.status)}
                </span>
              </div>
              <p className="text-sm text-slate-600">
                Kompetisi: <span className="font-medium text-slate-800">{team.competition?.name || '—'}</span>
                <span className="mx-2">·</span>
                Peran: <span className="font-medium capitalize text-slate-800">{team.my_role === 'leader' ? 'Ketua' : 'Anggota'}</span>
              </p>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Anggota ({team.members?.length || 0}/4)</p>
                <ul className="mt-2 flex flex-wrap gap-2">
                  {team.members?.map((member) => (
                    <li key={member.id} className="rounded-full bg-slate-100 px-3 py-1 text-xs text-slate-700">
                      {member.name}{member.TeamMember?.role === 'leader' ? ' (Ketua)' : ''}
                    </li>
                  ))}
                </ul>
              </div>
              <Link className="inline-flex text-sm font-semibold text-indigo-700 hover:underline" to={`/student/teams/${team.id}`}>
                Lihat detail tim
              </Link>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

import { useQuery } from '@tanstack/react-query';
import { pembinaApi } from '../../api/pembinaApi';
import Card from '../../components/ui/Card';
import Spinner from '../../components/ui/Spinner';
import { formatStatus } from '../../utils/formatStatus';
import ProfileEditForm from '../../components/profile/ProfileEditForm';

const profileFields = [
  ['nidn', 'NIDN'],
  ['nip', 'NIP'],
  ['program_studi', 'Program Studi'],
  ['jabatan', 'Jabatan']
];

export default function PembinaProfilePage() {
  const query = useQuery({
    queryKey: ['pembinaProfile'],
    queryFn: async () => (await pembinaApi.getProfile()).data.data
  });

  if (query.isPending) return <Spinner label="Memuat profil pembina..." />;
  if (query.isError) return <p role="alert" className="rounded-xl bg-rose-50 p-4 text-sm text-rose-700">Profil pembina gagal dimuat.</p>;
  const profile = query.data;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <header>
        <p className="text-sm font-semibold text-indigo-600">Akun Pembina</p>
        <h1 className="mt-1 text-2xl font-bold text-slate-900">Profil Pembina</h1>
      </header>
      <Card>
        <h2 className="mb-4 text-lg font-bold text-slate-900">Data Diri</h2>
        <p className="mb-4 text-sm text-slate-600">Email akun tidak dapat diubah. Lengkapi informasi pembina untuk memudahkan koordinasi.</p>
        <ProfileEditForm initialValues={profile} onSaved={query.refetch} />
      </Card>
      <Card>
        <h2 className="mb-4 text-lg font-bold text-slate-900">Informasi Akun</h2>
        <dl className="grid gap-5 sm:grid-cols-2">
          <div><dt className="text-sm text-slate-500">Nama</dt><dd className="mt-1 font-semibold text-slate-900">{profile.name}</dd></div>
          <div><dt className="text-sm text-slate-500">Email</dt><dd className="mt-1 font-semibold text-slate-900">{profile.email}</dd></div>
          {profileFields.map(([field, label]) => (
            <div key={field}><dt className="text-sm text-slate-500">{label}</dt><dd className="mt-1 font-semibold text-slate-900">{profile[field] || 'Belum diisi'}</dd></div>
          ))}
        </dl>
      </Card>
      <section className="space-y-3">
        <h2 className="text-lg font-bold text-slate-900">Tim Bimbingan ({profile.teams.length})</h2>
        {profile.teams.length ? profile.teams.map((team) => (
          <Card key={team.id} className="flex flex-wrap items-center justify-between gap-3">
            <div><p className="font-semibold text-slate-900">{team.name}</p><p className="text-sm text-slate-500">{team.competition?.name || 'Kompetisi'} · {team.team_code}</p></div>
            <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">{formatStatus(team.status)}</span>
          </Card>
        )) : <Card className="py-8 text-center text-sm text-slate-500">Belum ada tim yang ditugaskan kepada Anda.</Card>}
      </section>
    </div>
  );
}

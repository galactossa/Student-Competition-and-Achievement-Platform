import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import useAuth from '../../hooks/useAuth';
import { useCreateTeam, useInviteTeamMember } from '../../hooks/useTeams';

export default function StudentCreateTeamPage() {
  const [searchParams] = useSearchParams();
  const { user } = useAuth();
  const createTeam = useCreateTeam();
  const inviteMember = useInviteTeamMember();
  const [team, setTeam] = useState(null);
  const [memberIdentifier, setMemberIdentifier] = useState('');
  const competitionId = Number(searchParams.get('competition_id'));

  function submitTeam(event) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    createTeam.mutate({
      competition_id: competitionId,
      name: String(formData.get('name') || '').trim(),
      leader_id: Number(user.id)
    }, {
      onSuccess: setTeam
    });
  }

  function submitInvitation(event) {
    event.preventDefault();
    const identifier = memberIdentifier.trim();
    const data = identifier.includes('@') ? { email: identifier } : { nim: identifier };
    inviteMember.mutate({ teamId: team.id, data }, {
      onSuccess: () => setMemberIdentifier('')
    });
  }

  if (!Number.isInteger(competitionId) || competitionId < 1) {
    return (
      <Card className="mx-auto max-w-2xl py-10 text-center">
        <h1 className="text-xl font-bold text-slate-900">Kompetisi belum dipilih</h1>
        <p className="mt-2 text-sm text-slate-600">Buka halaman detail kompetisi untuk membuat tim.</p>
        <Link to="/competitions" className="mt-4 inline-block font-semibold text-indigo-600 hover:underline">Jelajahi kompetisi</Link>
      </Card>
    );
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <header>
        <p className="text-sm font-semibold text-indigo-600">Tim Kompetisi</p>
        <h1 className="mt-1 text-2xl font-bold text-slate-900">Buat Tim</h1>
        <p className="mt-2 text-sm text-slate-600">Buat tim untuk kompetisi #{competitionId}. Maksimal 4 orang termasuk ketua.</p>
      </header>

      {!team ? (
        <Card>
          <form className="space-y-4" onSubmit={submitTeam}>
            <label className="block text-sm font-medium text-slate-700">
              Nama Tim
              <input
                name="name"
                required
                minLength="2"
                maxLength="150"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
              />
            </label>
            <Button type="submit" loading={createTeam.isPending}>Buat Tim</Button>
          </form>
        </Card>
      ) : (
        <>
          <Card className="border border-emerald-200 bg-emerald-50">
            <p className="text-sm font-semibold text-emerald-800">Tim berhasil dibuat dengan status Draft.</p>
            <p className="mt-2 text-sm text-emerald-800">
              Kode tim: <strong className="font-mono">{team.team_code}</strong>
            </p>
            <Link to="/student/teams" className="mt-3 inline-block text-sm font-semibold text-emerald-800 underline">
              Lihat Tim Saya
            </Link>
          </Card>
          <Card>
            <h2 className="text-lg font-bold text-slate-900">Invite Anggota</h2>
            <p className="mt-1 text-sm text-slate-600">Masukkan NIM atau email mahasiswa. Undangan berlaku selama 7 hari.</p>
            <form className="mt-4 flex flex-col gap-3 sm:flex-row" onSubmit={submitInvitation}>
              <input
                type="text"
                value={memberIdentifier}
                onChange={(event) => setMemberIdentifier(event.target.value)}
                placeholder="NIM atau email"
                required
                className="min-w-0 flex-1 rounded-lg border border-slate-300 px-3 py-2 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
              />
              <Button type="submit" loading={inviteMember.isPending}>Kirim Undangan</Button>
            </form>
          </Card>
        </>
      )}
    </div>
  );
}

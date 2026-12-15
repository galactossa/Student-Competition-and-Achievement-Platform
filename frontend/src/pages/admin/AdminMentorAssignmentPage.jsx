import { useState } from 'react';
import { useAssignMentor, useAvailableMentors, useMentorAssignments, usePendingMentorTeams, useRemoveMentorAssignment } from '../../hooks/useMentors';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import Select from '../../components/ui/Select';
import Spinner from '../../components/ui/Spinner';
import Textarea from '../../components/ui/Textarea';
import { formatStatus } from '../../utils/formatStatus';

export default function AdminMentorAssignmentPage() {
  const pendingQuery = usePendingMentorTeams();
  const assignmentsQuery = useMentorAssignments();
  const mentorsQuery = useAvailableMentors();
  const assignMentor = useAssignMentor();
  const removeAssignment = useRemoveMentorAssignment();
  const [selectedTeam, setSelectedTeam] = useState(null);
  const [mentorId, setMentorId] = useState('');
  const [notes, setNotes] = useState('');

  if (pendingQuery.isPending || assignmentsQuery.isPending || mentorsQuery.isPending) {
    return <Spinner label="Memuat data penugasan mentor..." />;
  }
  if (pendingQuery.isError || assignmentsQuery.isError || mentorsQuery.isError) {
    return <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">Data penugasan mentor gagal dimuat.</p>;
  }

  const pendingTeams = pendingQuery.data;
  const assignments = assignmentsQuery.data;
  const mentors = mentorsQuery.data;

  function openAssign(team) {
    setSelectedTeam(team);
    setMentorId('');
    setNotes('');
  }

  function submitAssignment(event) {
    event.preventDefault();
    if (!selectedTeam || !mentorId) return;
    assignMentor.mutate({
      teamId: selectedTeam.id,
      data: { mentor_id: Number(mentorId), notes: notes.trim() || undefined }
    }, { onSuccess: () => setSelectedTeam(null) });
  }

  return (
    <div className="space-y-6">
      <header>
        <p className="text-sm font-semibold text-indigo-600">Administrasi</p>
        <h1 className="mt-1 text-2xl font-bold text-slate-900">Penugasan Mentor</h1>
        <p className="mt-2 text-sm text-slate-600">Tentukan satu mentor untuk setiap tim dan pantau penugasan yang berjalan.</p>
      </header>

      {selectedTeam && (
        <Card>
          <form className="grid gap-4 md:grid-cols-2" onSubmit={submitAssignment}>
            <div className="md:col-span-2">
              <h2 className="font-semibold text-slate-900">Tentukan mentor untuk {selectedTeam.name}</h2>
            </div>
            <Select label="Mentor" name="mentor" value={mentorId} onChange={(event) => setMentorId(event.target.value)} required>
              <option value="">Pilih mentor</option>
              {mentors.map((mentor) => (
                <option key={mentor.id} value={mentor.id}>{mentor.name} · {mentor.role}</option>
              ))}
            </Select>
            <Textarea label="Catatan penugasan (opsional)" name="notes" value={notes} onChange={(event) => setNotes(event.target.value)} maxLength={2000} rows={2} />
            <div className="flex gap-2 md:col-span-2">
              <Button type="submit" loading={assignMentor.isPending} disabled={!mentorId}>Simpan Penugasan</Button>
              <Button type="button" variant="secondary" onClick={() => setSelectedTeam(null)}>Batal</Button>
            </div>
          </form>
        </Card>
      )}

      <section className="space-y-3">
        <h2 className="text-lg font-bold text-slate-900">Tim belum memiliki mentor</h2>
        {pendingTeams.length === 0 ? (
          <Card className="py-8 text-center text-sm text-slate-500">Semua tim telah memiliki mentor.</Card>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr><th className="px-4 py-3">Tim</th><th className="px-4 py-3">Kompetisi</th><th className="px-4 py-3">Ketua</th><th className="px-4 py-3">Status</th><th className="px-4 py-3 text-right">Aksi</th></tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {pendingTeams.map((team) => (
                  <tr key={team.id}>
                    <td className="px-4 py-3"><p className="font-semibold">{team.name}</p><p className="font-mono text-xs text-slate-500">{team.team_code}</p></td>
                    <td className="px-4 py-3">{team.competition?.name || '—'}</td>
                    <td className="px-4 py-3">{team.leader?.name || '—'}</td>
                    <td className="px-4 py-3">{formatStatus(team.status)}</td>
                    <td className="px-4 py-3 text-right"><Button type="button" size="sm" onClick={() => openAssign(team)}>Tentukan Mentor</Button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-bold text-slate-900">Tim dengan mentor</h2>
        {assignments.length === 0 ? (
          <Card className="py-8 text-center text-sm text-slate-500">Belum ada penugasan mentor.</Card>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr><th className="px-4 py-3">Tim</th><th className="px-4 py-3">Kompetisi</th><th className="px-4 py-3">Mentor</th><th className="px-4 py-3">Ditugaskan</th><th className="px-4 py-3 text-right">Aksi</th></tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {assignments.map((assignment) => (
                  <tr key={assignment.id}>
                    <td className="px-4 py-3 font-semibold">{assignment.team?.name || 'Tim dihapus'}</td>
                    <td className="px-4 py-3">{assignment.team?.competition?.name || '—'}</td>
                    <td className="px-4 py-3">{assignment.mentor?.name || '—'}<p className="text-xs text-slate-500">{assignment.mentor?.email}</p></td>
                    <td className="px-4 py-3">{new Date(assignment.assigned_at).toLocaleDateString('id-ID')}</td>
                    <td className="px-4 py-3 text-right">
                      <Button type="button" size="sm" variant="danger" loading={removeAssignment.isPending} onClick={() => {
                        if (window.confirm(`Hapus penugasan mentor untuk tim "${assignment.team?.name}"?`)) removeAssignment.mutate(assignment.id);
                      }}>Hapus</Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

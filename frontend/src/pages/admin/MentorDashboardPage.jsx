import { Link, useParams } from 'react-router-dom';
import { useState } from 'react';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import Select from '../../components/ui/Select';
import Spinner from '../../components/ui/Spinner';
import Textarea from '../../components/ui/Textarea';
import { formatStatus } from '../../utils/formatStatus';
import { useCreateMentorNote, useMentorNotes, useMentorTeams } from '../../hooks/useMentors';

const noteTypes = {
  comment: 'Komentar',
  progress: 'Progress',
  evaluation: 'Evaluasi'
};

const submissionStatuses = {
  draft: 'Draf',
  submitted: 'Dikirim',
  under_review: 'Dalam peninjauan',
  revision: 'Perlu revisi',
  final_submission: 'Final',
  completed: 'Selesai'
};

function TeamMonitoring({ assignment, basePath }) {
  const { team } = assignment;
  const notesQuery = useMentorNotes(team.id);
  const createNote = useCreateMentorNote(team.id);
  const [content, setContent] = useState('');
  const [type, setType] = useState('comment');

  function submitNote(event) {
    event.preventDefault();
    const trimmed = content.trim();
    if (!trimmed) return;
    createNote.mutate({ content: trimmed, type }, { onSuccess: () => setContent('') });
  }

  return (
    <div className="space-y-5">
      <Link to={basePath} className="text-sm font-semibold text-indigo-700 hover:underline">← Kembali ke Tim Bimbingan</Link>
      <header>
        <p className="text-sm font-semibold text-indigo-600">Monitoring Tim</p>
        <h1 className="mt-1 text-2xl font-bold text-slate-900">{team.name}</h1>
        <p className="mt-1 text-sm text-slate-600">{team.team_code} · {team.competition?.name || 'Kompetisi'}</p>
      </header>
      <div className="grid gap-5 lg:grid-cols-2">
        <Card className="space-y-4">
          <h2 className="font-bold text-slate-900">Anggota Tim</h2>
          <ul className="space-y-2">
            {team.members?.map((member) => (
              <li key={member.id} className="flex justify-between gap-3 text-sm">
                <span className="font-medium text-slate-800">{member.name}</span>
                <span className="capitalize text-slate-500">{member.TeamMember?.role === 'leader' ? 'Ketua' : 'Anggota'}</span>
              </li>
            ))}
          </ul>
        </Card>
        <Card className="space-y-4">
          <h2 className="font-bold text-slate-900">Progress Submission</h2>
          {team.submissions?.length ? team.submissions.map((submission) => (
            <div key={submission.id} className="rounded-lg bg-slate-50 p-3">
              <p className="font-semibold text-slate-800">{submission.title}</p>
              <p className="mt-1 text-sm text-slate-600">{submissionStatuses[submission.status] || formatStatus(submission.status)} · Versi {submission.current_version}</p>
              <p className="mt-1 text-xs text-slate-500">Diperbarui {new Date(submission.updated_at).toLocaleDateString('id-ID')}</p>
            </div>
          )) : <p className="text-sm text-slate-500">Tim belum mengunggah submission.</p>}
        </Card>
      </div>

      <Card>
        <form className="grid gap-4 md:grid-cols-[1fr_2fr_auto] md:items-end" onSubmit={submitNote}>
          <Select label="Jenis catatan" name="type" value={type} onChange={(event) => setType(event.target.value)}>
            {Object.entries(noteTypes).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </Select>
          <Textarea label="Catatan atau evaluasi" name="content" value={content} onChange={(event) => setContent(event.target.value)} rows={3} maxLength={5000} required />
          <Button type="submit" loading={createNote.isPending} disabled={!content.trim()}>Simpan Catatan</Button>
        </form>
      </Card>

      <section className="space-y-3">
        <h2 className="text-lg font-bold text-slate-900">Riwayat Catatan</h2>
        {notesQuery.isPending ? <Spinner label="Memuat riwayat catatan..." /> : notesQuery.isError ? (
          <p role="alert" className="text-sm text-rose-700">Riwayat catatan gagal dimuat.</p>
        ) : notesQuery.data.length === 0 ? (
          <Card className="py-8 text-center text-sm text-slate-500">Belum ada catatan untuk tim ini.</Card>
        ) : (
          <div className="space-y-3">
            {notesQuery.data.map((note) => (
              <Card key={note.id}>
                <div className="flex flex-wrap justify-between gap-2">
                  <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">{noteTypes[note.type]}</span>
                  <span className="text-xs text-slate-500">{new Date(note.created_at).toLocaleString('id-ID')}</span>
                </div>
                <p className="mt-3 whitespace-pre-wrap text-sm text-slate-700">{note.content}</p>
                <p className="mt-2 text-xs text-slate-500">Oleh {note.author?.name || 'Mentor'}</p>
              </Card>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

export default function MentorDashboardPage({ basePath = '/admin/mentor/teams' }) {
  const { teamId } = useParams();
  const teamsQuery = useMentorTeams();

  if (teamsQuery.isPending) return <Spinner label="Memuat tim bimbingan..." />;
  if (teamsQuery.isError) {
    return <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">Daftar tim bimbingan gagal dimuat.</p>;
  }

  const assignments = teamsQuery.data;
  if (teamId) {
    const assignment = assignments.find(({ team }) => String(team.id) === teamId);
    return assignment
      ? <TeamMonitoring assignment={assignment} basePath={basePath} />
      : <Card className="py-12 text-center text-sm text-slate-600">Tim ini tidak ditemukan dalam daftar bimbingan Anda.</Card>;
  }

  return (
    <div className="space-y-6">
      <header>
        <p className="text-sm font-semibold text-indigo-600">Mentor</p>
        <h1 className="mt-1 text-2xl font-bold text-slate-900">Tim Bimbingan</h1>
        <p className="mt-2 text-sm text-slate-600">Pantau progress submission, anggota, serta catatan evaluasi tim yang Anda bimbing.</p>
      </header>
      {assignments.length === 0 ? (
        <Card className="py-12 text-center text-sm text-slate-500">Belum ada tim yang ditugaskan kepada Anda.</Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {assignments.map(({ id, team }) => (
            <Card key={id} className="space-y-4">
              <div>
                <h2 className="text-lg font-bold text-slate-900">{team.name}</h2>
                <p className="mt-1 font-mono text-xs text-slate-500">{team.team_code}</p>
                <p className="mt-2 text-sm text-slate-600">{team.competition?.name || 'Kompetisi'} · {team.members?.length || 0} anggota</p>
              </div>
              <p className="text-sm text-slate-600">
                Submission: {team.submissions?.length
                  ? team.submissions.map((submission) => submissionStatuses[submission.status] || formatStatus(submission.status)).join(', ')
                  : 'Belum ada'}
              </p>
              <Link to={`${basePath}/${team.id}`}><Button type="button">Lihat Detail & Catatan</Button></Link>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

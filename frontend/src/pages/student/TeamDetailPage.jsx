import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import Card from '../../components/ui/Card';
import Spinner from '../../components/ui/Spinner';
import Button from '../../components/ui/Button';
import { teamApi } from '../../api/teamApi';
import { getMediaUrl } from '../../utils/mediaUrl';
import { formatDate } from '../../utils/formatDate';
import { formatStatus } from '../../utils/formatStatus';
import useAuth from '../../hooks/useAuth';
import {
  useAddTeamDocument,
  useChangeTeamLeader,
  useDeleteTeamDocument,
  useMyTeams,
  useRemoveTeamMember,
  useSubmitTeamForApproval,
  useTeamDocuments,
  useUpdateTeam
} from '../../hooks/useTeams';

const noteTypes = {
  comment: 'Komentar',
  progress: 'Perkembangan',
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

const teamStatusLabels = {
  draft: 'Draf',
  pending_approval: 'Menunggu persetujuan',
  approved: 'Disetujui',
  rejected: 'Ditolak'
};

function documentSize(size) {
  return `${(Number(size || 0) / 1024 / 1024).toFixed(2)} MB`;
}

export default function TeamDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const teamsQuery = useMyTeams();
  const documentsQuery = useTeamDocuments(id);
  const submitTeam = useSubmitTeamForApproval();
  const removeMember = useRemoveTeamMember();
  const changeLeader = useChangeTeamLeader();
  const updateTeam = useUpdateTeam();
  const addDocument = useAddTeamDocument(id);
  const deleteDocument = useDeleteTeamDocument(id);
  const [editOpen, setEditOpen] = useState(false);

  if (teamsQuery.isPending) return <Spinner label="Memuat detail tim..." />;
  if (teamsQuery.isError) return <p role="alert" className="text-sm text-rose-700">Detail tim gagal dimuat.</p>;
  const team = teamsQuery.data.find((item) => String(item.id) === id);
  if (!team) return <Card className="py-10 text-center text-sm text-slate-600">Tim tidak ditemukan atau Anda bukan anggotanya.</Card>;

  const isLeader = team.my_role === 'leader';
  const assignment = team.mentorAssignments?.[0];
  const notes = assignment?.mentorNotes || [];

  async function saveTeam(event) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const logo = event.currentTarget.elements.logo.files?.[0];
    if (logo && (logo.size > 1024 * 1024 || !['image/jpeg', 'image/png'].includes(logo.type))) {
      toast.error('Logo tim harus berformat JPG atau PNG dengan ukuran maksimal 1 MB.');
      return;
    }
    try {
      await updateTeam.mutateAsync({ teamId: team.id, data: formData });
      setEditOpen(false);
    } catch {
      return;
    }
  }

  async function uploadDocument(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const file = form.elements.document.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024 || !['application/pdf', 'image/jpeg', 'image/png'].includes(file.type)) {
      toast.error('Dokumen harus berformat PDF, JPG, atau PNG dengan ukuran maksimal 5 MB.');
      return;
    }
    const formData = new FormData(form);
    try {
      await addDocument.mutateAsync(formData);
      form.reset();
    } catch {
      return;
    }
  }

  async function downloadDocument(document) {
    try {
      const { data } = await teamApi.downloadDocument(team.id, document.id);
      const url = URL.createObjectURL(data);
      const link = window.document.createElement('a');
      link.href = url;
      link.download = document.file_name;
      link.click();
      URL.revokeObjectURL(url);
    } catch {
      toast.error('Dokumen tim gagal diunduh.');
    }
  }

  return (
    <div className="space-y-6">
      <Link to="/student/teams" className="text-sm font-semibold text-indigo-700 hover:underline">← Kembali ke Tim Saya</Link>
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-center gap-4">
          {team.logo_url
            ? <img src={getMediaUrl(team.logo_url)} alt={`Logo ${team.name}`} className="h-16 w-16 rounded-xl object-cover" />
            : null}
          <div>
            <p className="text-sm font-semibold text-indigo-600">Detail Tim</p>
            <h1 className="mt-1 text-2xl font-bold text-slate-900">{team.name}</h1>
            <p className="mt-1 text-sm text-slate-600">{team.team_code} · {team.competition?.name || 'Kompetisi'}</p>
          </div>
        </div>
        {isLeader && (
          <div className="flex flex-wrap gap-2">
            {['draft', 'rejected'].includes(team.status) && (
              <Button
                type="button"
                loading={submitTeam.isPending}
                onClick={() => submitTeam.mutate(team.id)}
              >
                Ajukan Persetujuan
              </Button>
            )}
            <Button type="button" variant="secondary" onClick={() => setEditOpen((open) => !open)}>
              {editOpen ? 'Tutup Edit' : 'Edit Profil Tim'}
            </Button>
          </div>
        )}
      </header>

      <div className="flex flex-wrap items-center gap-3">
        <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
          Status: {teamStatusLabels[team.status] || formatStatus(team.status)}
        </span>
        {team.status === 'approved' && <p className="text-xs text-slate-500">Perubahan anggota atau ketua akan meminta persetujuan ulang Admin PKA.</p>}
        {team.status === 'rejected' && team.notes && <p className="text-sm text-rose-700">Catatan Admin: {team.notes}</p>}
      </div>

      {editOpen && isLeader && (
        <Card>
          <form className="grid gap-4" onSubmit={saveTeam}>
            <h2 className="font-bold text-slate-900">Edit Profil Tim</h2>
            <label className="text-sm font-medium text-slate-700">
              Nama tim
              <input name="name" required minLength="2" maxLength="150" defaultValue={team.name} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2" />
            </label>
            <label className="text-sm font-medium text-slate-700">
              Deskripsi
              <textarea name="description" rows="3" maxLength="5000" defaultValue={team.description || ''} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2" />
            </label>
            <label className="text-sm font-medium text-slate-700">
              Logo tim (JPG/PNG, maksimal 1 MB)
              <input name="logo" type="file" accept="image/jpeg,image/png,.jpg,.jpeg,.png" className="mt-1 block w-full text-sm" />
            </label>
            <div><Button type="submit" loading={updateTeam.isPending}>Simpan Perubahan</Button></div>
          </form>
        </Card>
      )}

      {team.description && <Card><h2 className="font-bold text-slate-900">Deskripsi Tim</h2><p className="mt-2 whitespace-pre-wrap text-sm text-slate-700">{team.description}</p></Card>}

      <div className="grid gap-5 lg:grid-cols-2">
        <Card className="space-y-3">
          <h2 className="font-bold text-slate-900">Mentor</h2>
          {assignment?.mentor
            ? <div><p className="font-semibold text-slate-800">{assignment.mentor.name}</p><p className="text-sm text-slate-500">{assignment.mentor.email}</p></div>
            : <p className="text-sm text-slate-500">Belum ada mentor yang ditugaskan.</p>}
        </Card>
        <Card className="space-y-3">
          <h2 className="font-bold text-slate-900">Anggota Tim ({team.members?.length || 0}/4)</h2>
          {team.members?.map((member) => {
            const memberIsLeader = member.TeamMember?.role === 'leader';
            const isSelf = Number(member.id) === Number(user?.id);
            return (
              <div key={member.id} className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2 last:border-0">
                <p className="text-sm text-slate-700">{member.name} <span className="text-slate-500">({memberIsLeader ? 'Ketua' : 'Anggota'})</span></p>
                {isLeader && !isSelf && !memberIsLeader && (
                  <div className="flex gap-2">
                    <Button
                      type="button"
                      size="sm"
                      variant="secondary"
                      loading={changeLeader.isPending}
                      onClick={() => {
                        if (window.confirm(`Jadikan ${member.name} sebagai ketua tim?`)) {
                          changeLeader.mutate({ teamId: team.id, new_leader_id: member.id });
                        }
                      }}
                    >
                      Jadikan Ketua
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="danger"
                      loading={removeMember.isPending}
                      onClick={() => {
                        if (window.confirm(`Hapus ${member.name} dari tim?`)) {
                          removeMember.mutate({ teamId: team.id, userId: member.id });
                        }
                      }}
                    >
                      Hapus
                    </Button>
                  </div>
                )}
              </div>
            );
          })}
        </Card>
      </div>

      <Card className="space-y-3">
        <h2 className="font-bold text-slate-900">Progress Submission</h2>
        {team.submissions?.length
          ? team.submissions.map((submission) => (
            <div key={submission.id} className="rounded-lg bg-slate-50 p-3">
              <p className="font-semibold text-slate-800">{submission.title}</p>
              <p className="mt-1 text-sm text-slate-600">{submissionStatuses[submission.status] || formatStatus(submission.status)} · Versi {submission.current_version}</p>
            </div>
          ))
          : <p className="text-sm text-slate-500">Belum ada submission.</p>}
      </Card>

      <section className="space-y-3">
        <h2 className="text-lg font-bold text-slate-900">Dokumen Tim</h2>
        <Card>
          <form className="flex flex-wrap items-end gap-3" onSubmit={uploadDocument}>
            <label className="min-w-60 flex-1 text-sm font-medium text-slate-700">
              Pilih dokumen (PDF/JPG/PNG, maksimal 5 MB)
              <input name="document" type="file" required accept="application/pdf,image/jpeg,image/png,.pdf,.jpg,.jpeg,.png" className="mt-1 block w-full text-sm" />
            </label>
            <label className="min-w-48 flex-1 text-sm font-medium text-slate-700">
              Nama dokumen (opsional)
              <input name="title" maxLength="200" className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2" />
            </label>
            <Button type="submit" loading={addDocument.isPending}>Unggah Dokumen</Button>
          </form>
        </Card>
        {documentsQuery.isPending ? <Spinner label="Memuat dokumen tim..." /> : documentsQuery.isError ? (
          <p role="alert" className="text-sm text-rose-700">Daftar dokumen tim gagal dimuat.</p>
        ) : documentsQuery.data.length === 0 ? (
          <Card className="py-8 text-center text-sm text-slate-500">Belum ada dokumen tim.</Card>
        ) : (
          <Card className="divide-y divide-slate-100">
            {documentsQuery.data.map((document) => {
              const canDelete = isLeader || Number(document.uploaded_by) === Number(user?.id);
              return (
                <div key={document.id} className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                  <div><p className="font-semibold text-slate-800">{document.file_name}</p><p className="text-xs text-slate-500">{document.uploader?.name || 'Pengguna'} · {documentSize(document.size)}</p></div>
                  <div className="flex gap-2">
                    <Button type="button" size="sm" variant="secondary" onClick={() => downloadDocument(document)}>Unduh</Button>
                    {canDelete && <Button
                      type="button"
                      size="sm"
                      variant="danger"
                      loading={deleteDocument.isPending}
                      onClick={() => {
                        if (window.confirm(`Hapus dokumen "${document.file_name}"?`)) deleteDocument.mutate(document.id);
                      }}
                    >Hapus</Button>}
                  </div>
                </div>
              );
            })}
          </Card>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-bold text-slate-900">Catatan Mentor</h2>
        {notes.length === 0 ? (
          <Card className="py-8 text-center text-sm text-slate-500">Belum ada catatan atau evaluasi mentor.</Card>
        ) : notes.map((note) => (
          <Card key={note.id}>
            <div className="flex flex-wrap justify-between gap-2">
              <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">{noteTypes[note.type]}</span>
              <span className="text-xs text-slate-500">{formatDate(note.created_at || note.createdAt, { dateStyle: 'medium', timeStyle: 'short' })}</span>
            </div>
            <p className="mt-3 whitespace-pre-wrap text-sm text-slate-700">{note.content}</p>
            <p className="mt-2 text-xs text-slate-500">Oleh {note.author?.name || assignment?.mentor?.name || 'Mentor'}</p>
          </Card>
        ))}
      </section>
    </div>
  );
}

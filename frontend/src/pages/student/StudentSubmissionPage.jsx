import { useState } from 'react';
import { ExternalLink, FileUp, History } from 'lucide-react';
import toast from 'react-hot-toast';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Spinner from '../../components/ui/Spinner';
import { submissionApi } from '../../api/submissionApi';
import { useMyRegistrations } from '../../hooks/useRegistrations';
import { useMyTeams } from '../../hooks/useTeams';
import { useCreateSubmission, useMySubmissions, useUpdateSubmission } from '../../hooks/useSubmissions';
import { formatDate } from '../../utils/formatDate';
import { formatStatus } from '../../utils/formatStatus';

function deadlinePassed(competition) {
  return competition.submission_deadline
    ? new Date(competition.submission_deadline).getTime() < Date.now()
    : false;
}

const eligibleIndividualRegistrationStatuses = ['confirmed', 'participating'];

function UploadForm({ entry, submission, onClose }) {
  const createSubmission = useCreateSubmission();
  const updateSubmission = useUpdateSubmission();
  const mutation = submission ? updateSubmission : createSubmission;

  function submit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const formData = new window.FormData(form);
    formData.set('competition_id', entry.competition.id);
    if (entry.team) formData.set('team_id', entry.team.id);
    const file = form.elements.file.files[0];
    if (!file || !file.size) {
      form.elements.file.setCustomValidity('Pilih file karya yang akan diunggah.');
      form.elements.file.reportValidity();
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      form.elements.file.setCustomValidity('Ukuran file maksimal 10 MB.');
      form.elements.file.reportValidity();
      return;
    }
    form.elements.file.setCustomValidity('');
    formData.set('file', file);
    const options = { onSuccess: () => { form.reset(); onClose(); } };
    if (submission) {
      updateSubmission.mutate({ id: submission.id, formData }, options);
    } else {
      createSubmission.mutate(formData, options);
    }
  }

  return (
    <form className="mt-4 space-y-3 rounded-xl border border-indigo-100 bg-indigo-50/50 p-4" onSubmit={submit}>
      <label className="block text-sm font-medium text-slate-700">
        Judul karya
        <input name="title" type="text" maxLength="200" required defaultValue={submission?.title || ''} className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2" />
      </label>
      <label className="block text-sm font-medium text-slate-700">
        Deskripsi
        <textarea name="description" rows="3" maxLength="5000" defaultValue={submission?.description || ''} className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2" />
      </label>
      <div className="grid gap-3 md:grid-cols-3">
        <label className="block text-sm font-medium text-slate-700">
          Link repository
          <input name="repository_url" type="url" maxLength="255" defaultValue={submission?.versions?.at(-1)?.repository_url || ''} className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2" />
        </label>
        <label className="block text-sm font-medium text-slate-700">
          Link demo
          <input name="demo_url" type="url" maxLength="255" defaultValue={submission?.versions?.at(-1)?.demo_url || ''} className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2" />
        </label>
        <label className="block text-sm font-medium text-slate-700">
          Link video
          <input name="video_url" type="url" maxLength="255" defaultValue={submission?.versions?.at(-1)?.video_url || ''} className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2" />
        </label>
      </div>
      <label className="block text-sm font-medium text-slate-700">
        File karya (PDF/ZIP, maks. 10 MB)
        <input
          name="file"
          type="file"
          accept=".pdf,.zip,application/pdf,application/zip"
          required
          onChange={(event) => event.currentTarget.setCustomValidity('')}
          className="mt-1 block w-full rounded-lg border border-slate-300 bg-white p-2 text-sm file:mr-3 file:rounded-md file:border-0 file:bg-indigo-50 file:px-3 file:py-1.5 file:font-semibold file:text-indigo-700"
        />
      </label>
      <div className="flex justify-end gap-2">
        <Button type="button" variant="secondary" disabled={mutation.isPending} onClick={onClose}>Batal</Button>
        <Button type="submit" loading={mutation.isPending}><FileUp size={17} /> {submission ? 'Unggah Versi Baru' : 'Unggah Karya'}</Button>
      </div>
    </form>
  );
}

export default function StudentSubmissionPage() {
  const [openEntry, setOpenEntry] = useState(null);
  const registrationsQuery = useMyRegistrations();
  const teamsQuery = useMyTeams();
  const submissionsQuery = useMySubmissions();

  async function openFile(submissionId, version) {
    try {
      const response = await submissionApi.downloadVersion(submissionId, version);
      const fileUrl = URL.createObjectURL(response.data);
      const link = document.createElement('a');
      link.href = fileUrl;
      link.target = '_blank';
      link.rel = 'noopener';
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(fileUrl), 60_000);
    } catch (error) {
      toast.error(error.response?.data?.message || 'File submission gagal dibuka.');
    }
  }

  if (registrationsQuery.isPending || teamsQuery.isPending || submissionsQuery.isPending) {
    return <Spinner label="Memuat pengumpulan karya..." />;
  }
  if (registrationsQuery.isError || teamsQuery.isError || submissionsQuery.isError) {
    return <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">Data pengumpulan gagal dimuat. Silakan coba beberapa saat lagi.</p>;
  }

  const submissions = submissionsQuery.data;
  const individualEntries = registrationsQuery.data
    .filter((registration) => registration.participation_type === 'individual' && registration.competition)
    .map((registration) => ({
      key: `individual-${registration.competition_id}`,
      competition: registration.competition,
      registration,
      submission: submissions.find((item) => Number(item.competition_id) === Number(registration.competition_id)
        && Number(item.user_id) === Number(registration.user_id)),
      canUpload: eligibleIndividualRegistrationStatuses.includes(registration.status)
        && registration.competition.status === 'submission'
        && !deadlinePassed(registration.competition)
    }));
  const teamEntries = teamsQuery.data
    .filter((team) => team.competition)
    .map((team) => ({
      key: `team-${team.id}`,
      competition: team.competition,
      team,
      submission: submissions.find((item) => Number(item.team_id) === Number(team.id)),
      canUpload: team.status === 'approved'
        && team.competition.status === 'submission'
        && !deadlinePassed(team.competition)
    }));
  const entries = [...individualEntries, ...teamEntries];

  return (
    <div className="space-y-6">
      <header>
        <p className="text-sm font-semibold text-indigo-600">Mahasiswa</p>
        <h1 className="mt-1 text-2xl font-bold text-slate-900">Pengumpulan Karya</h1>
        <p className="mt-2 text-sm text-slate-600">Unggah karya untuk kompetisi yang Anda ikuti dan pantau riwayat versinya.</p>
      </header>
      {entries.length === 0 ? (
        <Card className="py-12 text-center">
          <p className="text-lg font-semibold text-slate-800">Belum ada kompetisi yang diikuti</p>
          <p className="mt-2 text-sm text-slate-500">Kompetisi yang Anda ikuti akan tampil di sini.</p>
        </Card>
      ) : entries.map((entry) => {
        const submission = entry.submission;
        const canManageTeam = !entry.team || entry.team.my_role === 'leader';
        const isFormOpen = openEntry === entry.key;
        return (
          <Card key={entry.key} className="space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-indigo-600">
                  {entry.team ? `Tim · ${entry.team.name}` : 'Individu'}
                </p>
                <h2 className="mt-1 text-lg font-bold text-slate-900">{entry.competition.name}</h2>
                {entry.team && <p className="mt-1 text-sm text-slate-500">Status tim: {formatStatus(entry.team.status)}</p>}
                {submission && <p className="mt-1 text-sm text-slate-600">Karya: {submission.title} · Status: {formatStatus(submission.status)}</p>}
              </div>
              {entry.canUpload && canManageTeam ? (
                <Button onClick={() => setOpenEntry(isFormOpen ? null : entry.key)}>
                  <FileUp size={17} /> {submission ? 'Unggah Versi Baru' : 'Upload Karya'}
                </Button>
              ) : (
                <span className="rounded-full bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-600">
                  {entry.team && entry.team.status !== 'approved'
                    ? entry.team.status === 'rejected'
                      ? 'Tim belum disetujui oleh Admin PKA.'
                      : 'Menunggu Persetujuan Admin'
                    : entry.registration && !eligibleIndividualRegistrationStatuses.includes(entry.registration.status)
                      ? 'Menunggu konfirmasi pendaftaran'
                      : !canManageTeam
                        ? 'Hanya ketua tim yang dapat mengunggah'
                        : deadlinePassed(entry.competition)
                          ? 'Deadline pengumpulan terlewat'
                          : 'Pengumpulan belum dibuka'}
                </span>
              )}
            </div>

            {isFormOpen && entry.canUpload && canManageTeam && (
              <UploadForm
                entry={entry}
                submission={submission}
                onClose={() => setOpenEntry(null)}
              />
            )}
            {submission?.versions?.length > 0 && (
              <section className="border-t border-slate-100 pt-4">
                <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-800"><History size={16} /> Riwayat versi</h3>
                <ol className="mt-3 space-y-2">
                  {submission.versions.map((version) => (
                    <li key={version.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-slate-50 px-3 py-2 text-sm">
                      <div>
                        <p className="font-medium text-slate-700">
                          v{version.version} · {formatDate(version.created_at, { dateStyle: 'medium', timeStyle: 'short' })}
                        </p>
                        {version.notes && <p className="mt-1 text-xs text-amber-800">Catatan revisi: {version.notes}</p>}
                      </div>
                      <button type="button" onClick={() => openFile(submission.id, version.version)} className="inline-flex items-center gap-1 font-semibold text-indigo-700 hover:text-indigo-900">
                        Buka file <ExternalLink size={14} />
                      </button>
                    </li>
                  ))}
                </ol>
              </section>
            )}
          </Card>
        );
      })}
    </div>
  );
}

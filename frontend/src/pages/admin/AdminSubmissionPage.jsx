import { useState } from 'react';
import { ExternalLink } from 'lucide-react';
import toast from 'react-hot-toast';
import Button from '../../components/ui/Button';
import Spinner from '../../components/ui/Spinner';
import { submissionApi } from '../../api/submissionApi';
import { useAdminSubmissions, useUpdateSubmissionStatus } from '../../hooks/useSubmissions';
import { formatDate } from '../../utils/formatDate';

const statuses = [
  ['draft', 'Draft'],
  ['submitted', 'Submitted'],
  ['under_review', 'Under Review'],
  ['revision', 'Revision'],
  ['final_submission', 'Final'],
  ['completed', 'Completed']
];

export default function AdminSubmissionPage() {
  const [selectedStatuses, setSelectedStatuses] = useState({});
  const [revisionNotes, setRevisionNotes] = useState({});
  const submissionsQuery = useAdminSubmissions();
  const updateStatus = useUpdateSubmissionStatus();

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

  if (submissionsQuery.isPending) return <Spinner label="Memuat submission..." />;
  if (submissionsQuery.isError) {
    return <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">Daftar submission gagal dimuat. Silakan coba beberapa saat lagi.</p>;
  }

  return (
    <div className="space-y-6">
      <header>
        <p className="text-sm font-semibold text-indigo-600">Administrasi</p>
        <h1 className="mt-1 text-2xl font-bold text-slate-900">Manajemen Pengumpulan</h1>
        <p className="mt-2 text-sm text-slate-600">Tinjau karya, lampiran, dan status submission mahasiswa.</p>
      </header>
      {submissionsQuery.data.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">Belum ada karya yang dikumpulkan.</div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
          <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th scope="col" className="px-4 py-3">Karya</th>
                <th scope="col" className="px-4 py-3">Tim / Mahasiswa</th>
                <th scope="col" className="px-4 py-3">Kompetisi</th>
                <th scope="col" className="px-4 py-3">Tanggal unggah</th>
                <th scope="col" className="px-4 py-3">Status & aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {submissionsQuery.data.map((submission) => {
                const latestVersion = submission.versions?.at(-1);
                const status = selectedStatuses[submission.id] || submission.status;
                const note = revisionNotes[submission.id] ?? (latestVersion?.notes || '');
                return (
                  <tr key={submission.id} className="align-top">
                    <td className="max-w-xs px-4 py-4">
                      <p className="font-semibold text-slate-900">{submission.title}</p>
                      <p className="mt-1 text-xs text-slate-500">Versi {submission.current_version}</p>
                      {submission.versions?.map((version) => (
                        <div key={version.id} className="mt-2">
                          <button type="button" onClick={() => openFile(submission.id, version.version)} className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-700 hover:text-indigo-900">
                            Buka file v{version.version} <ExternalLink size={13} />
                          </button>
                          {[version.repository_url, version.demo_url, version.video_url].filter(Boolean).map((url) => (
                            <a key={url} href={url} target="_blank" rel="noreferrer" className="ml-2 inline-flex items-center gap-1 text-xs text-indigo-700 hover:underline">
                              Link <ExternalLink size={12} />
                            </a>
                          ))}
                        </div>
                      ))}
                    </td>
                    <td className="px-4 py-4 text-slate-700">
                      <p className="font-medium">{submission.team?.name || submission.user?.name || '—'}</p>
                      {submission.team?.team_code && <p className="mt-1 text-xs text-slate-500">{submission.team.team_code}</p>}
                      {submission.team?.leader?.name && <p className="mt-1 text-xs text-slate-500">Ketua: {submission.team.leader.name}</p>}
                    </td>
                    <td className="px-4 py-4 text-slate-700">{submission.competition?.name || '—'}</td>
                    <td className="whitespace-nowrap px-4 py-4 text-slate-600">
                      {formatDate(latestVersion?.created_at || submission.created_at, { dateStyle: 'medium', timeStyle: 'short' })}
                    </td>
                    <td className="min-w-60 px-4 py-4">
                      <label className="sr-only" htmlFor={`submission-status-${submission.id}`}>Status karya {submission.title}</label>
                      <select
                        id={`submission-status-${submission.id}`}
                        value={status}
                        onChange={(event) => setSelectedStatuses((current) => ({ ...current, [submission.id]: event.target.value }))}
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
                      >
                        {statuses.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                      </select>
                      {status === 'revision' && (
                        <label className="mt-2 block text-xs font-medium text-slate-600">
                          Catatan revisi
                          <textarea
                            rows="2"
                            maxLength="5000"
                            value={note}
                            onChange={(event) => setRevisionNotes((current) => ({ ...current, [submission.id]: event.target.value }))}
                            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                          />
                        </label>
                      )}
                      <Button
                        size="sm"
                        className="mt-2 w-full"
                        disabled={updateStatus.isPending || (status === 'revision' && !note.trim())}
                        onClick={() => updateStatus.mutate({ id: submission.id, status, revision_note: note })}
                      >
                        Simpan status
                      </Button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

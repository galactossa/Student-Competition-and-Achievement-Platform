import { useState } from 'react';
import { Award, FilePlus2, RefreshCw } from 'lucide-react';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import Modal from '../../components/ui/Modal';
import Spinner from '../../components/ui/Spinner';
import {
  useAchievementCompetitions,
  useCreateAchievement,
  useMyAchievements,
  useResubmitAchievement
} from '../../hooks/useAchievements';
import { useMyRegistrations } from '../../hooks/useRegistrations';
import { formatDate } from '../../utils/formatDate';
import { formatStatus } from '../../utils/formatStatus';

const achievementStatusLabels = {
  draft: 'Draf',
  submitted: 'Menunggu Verifikasi',
  under_verification: 'Dalam Verifikasi',
  revision_required: 'Perlu revisi',
  verified: 'Terverifikasi',
  rejected: 'Ditolak'
};
const achievementStatusStyles = {
  draft: 'bg-slate-100 text-slate-700',
  submitted: 'bg-amber-100 text-amber-800',
  under_verification: 'bg-amber-100 text-amber-800',
  revision_required: 'bg-orange-100 text-orange-800',
  verified: 'bg-emerald-100 text-emerald-800',
  rejected: 'bg-rose-100 text-rose-800'
};

function ClaimForm({ achievement, onClose }) {
  const competitionsQuery = useAchievementCompetitions();
  const registrationsQuery = useMyRegistrations();
  const createAchievement = useCreateAchievement();
  const resubmitAchievement = useResubmitAchievement();
  const mutation = achievement ? resubmitAchievement : createAchievement;
  const eligibleStatuses = ['confirmed', 'participating', 'completed'];
  const registeredCompetitionIds = new Set((registrationsQuery.data || [])
    .filter((registration) => eligibleStatuses.includes(registration.status))
    .map((registration) => Number(registration.competition_id)));
  const competitionOptions = (competitionsQuery.data || []).filter((competition) => (
    registeredCompetitionIds.has(Number(competition.id))
  ));
  const initialResultType = achievement?.result?.result_type || 'participation';
  const [resultType, setResultType] = useState(initialResultType);

  function submit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const formData = new window.FormData(form);
    const competitionId = achievement?.competition_id || form.elements.competition_id.value;
    formData.set('competition_id', competitionId);

    const certificate = form.elements.certificate_file.files[0];
    const evidence = form.elements.evidence_file.files[0];
    if (!certificate || !certificate.size) {
      form.elements.certificate_file.setCustomValidity('Sertifikat wajib diunggah.');
      form.elements.certificate_file.reportValidity();
      return;
    }
    if (!achievement && (!evidence || !evidence.size)) {
      form.elements.evidence_file.setCustomValidity('Bukti pendukung wajib diunggah.');
      form.elements.evidence_file.reportValidity();
      return;
    }
    const files = [certificate, ...(evidence?.size ? [evidence] : [])];
    if (files.some((file) => file.size > 5 * 1024 * 1024)) {
      const input = files.find((file) => file.size > 5 * 1024 * 1024) === certificate
        ? form.elements.certificate_file
        : form.elements.evidence_file;
      input.setCustomValidity('Ukuran setiap dokumen maksimal 5 MB.');
      input.reportValidity();
      return;
    }
    form.elements.certificate_file.setCustomValidity('');
    form.elements.evidence_file.setCustomValidity('');
    formData.set('certificate_file', certificate);
    if (evidence?.size) formData.set('evidence_file', evidence);
    else formData.delete('evidence_file');

    const options = { onSuccess: () => { form.reset(); onClose(); } };
    if (achievement) resubmitAchievement.mutate({ id: achievement.id, formData }, options);
    else createAchievement.mutate(formData, options);
  }

  return (
    <Modal
      open
      onClose={() => { if (!mutation.isPending) onClose(); }}
      title={achievement ? 'Perbaiki Klaim Prestasi' : 'Klaim Prestasi Baru'}
      size="max-w-2xl"
    >
      <form className="space-y-4" onSubmit={submit}>
        <label className="block text-sm font-medium text-slate-700">
          Kompetisi
          <select
            name="competition_id"
            required
            disabled={Boolean(achievement) || competitionsQuery.isPending || registrationsQuery.isPending}
            defaultValue={achievement?.competition_id || ''}
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2"
          >
            <option value="" disabled>Pilih kompetisi</option>
            {achievement && !competitionOptions.some((competition) => Number(competition.id) === Number(achievement.competition_id)) && (
              <option key={achievement.competition_id} value={achievement.competition_id}>{achievement.competition?.name || 'Kompetisi saat ini'}</option>
            )}
            {competitionOptions.map((competition) => (
              <option key={competition.id} value={competition.id}>{competition.name}</option>
            ))}
          </select>
          {(competitionsQuery.isError || registrationsQuery.isError) && <span role="alert" className="mt-1 block text-xs text-rose-600">Daftar kompetisi atau pendaftaran gagal dimuat.</span>}
          {!achievement && !competitionsQuery.isPending && !registrationsQuery.isPending && competitionOptions.length === 0 && (
            <span className="mt-1 block text-xs text-slate-500">Belum ada kompetisi yang memenuhi syarat klaim.</span>
          )}
        </label>
        <label className="block text-sm font-medium text-slate-700">
          Nama prestasi / hasil
          <input
            name="result_title"
            type="text"
            maxLength="150"
            required
            defaultValue={achievement?.result?.title || ''}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
          />
        </label>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block text-sm font-medium text-slate-700">
            Tingkat kompetisi
            <select name="level" required defaultValue={achievement?.level || ''} className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2">
              <option value="" disabled>Pilih tingkat</option>
              {['Lokal', 'Regional', 'Nasional', 'Internasional'].map((level) => <option key={level} value={level}>{level}</option>)}
            </select>
          </label>
          <label className="block text-sm font-medium text-slate-700">
            Penyelenggara
            <input name="organizer" type="text" maxLength="150" required defaultValue={achievement?.organizer || ''} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2" />
          </label>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block text-sm font-medium text-slate-700">
            Tanggal prestasi
            <input name="date" type="date" required defaultValue={achievement?.date || achievement?.result?.date || ''} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2" />
          </label>
          <label className="block text-sm font-medium text-slate-700">
            Hasil
            <select name="result_type" value={resultType} onChange={(event) => setResultType(event.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2">
              <option value="participation">Peserta</option>
              <option value="finalist">Finalis</option>
              <option value="winner">Juara</option>
            </select>
          </label>
        </div>
        {resultType === 'winner' && (
          <label className="block text-sm font-medium text-slate-700">
            Posisi juara
            <select name="position" required defaultValue={achievement?.result?.position || ''} className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2">
              <option value="" disabled>Pilih posisi juara</option>
              <option value="1">Juara 1</option>
              <option value="2">Juara 2</option>
              <option value="3">Juara 3</option>
            </select>
            <span className="mt-1 block text-xs text-slate-500">Poin SKKM dihitung otomatis dari tingkat dan posisi ini.</span>
          </label>
        )}
        <label className="block text-sm font-medium text-slate-700">
          Sertifikat (JPG/PNG/PDF, maks. 5 MB)
          <input
            name="certificate_file"
            type="file"
            accept=".jpg,.jpeg,.png,.pdf,image/jpeg,image/png,application/pdf"
            required
            onChange={(event) => event.currentTarget.setCustomValidity('')}
            className="mt-1 block w-full rounded-lg border border-slate-300 p-2 text-sm file:mr-3 file:rounded-md file:border-0 file:bg-indigo-50 file:px-3 file:py-1.5 file:font-semibold file:text-indigo-700"
          />
        </label>
        <label className="block text-sm font-medium text-slate-700">
          Bukti pendukung (JPG/PNG/PDF, maks. 5 MB){achievement ? ' · opsional saat revisi' : ''}
          <input
            name="evidence_file"
            type="file"
            accept=".jpg,.jpeg,.png,.pdf,image/jpeg,image/png,application/pdf"
            required={!achievement}
            onChange={(event) => event.currentTarget.setCustomValidity('')}
            className="mt-1 block w-full rounded-lg border border-slate-300 p-2 text-sm file:mr-3 file:rounded-md file:border-0 file:bg-indigo-50 file:px-3 file:py-1.5 file:font-semibold file:text-indigo-700"
          />
        </label>
        {(competitionsQuery.isPending || registrationsQuery.isPending) && <Spinner label="Memuat daftar kompetisi..." />}
        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="secondary" disabled={mutation.isPending} onClick={onClose}>Batal</Button>
          <Button type="submit" loading={mutation.isPending}>
            {achievement ? <RefreshCw size={17} /> : <FilePlus2 size={17} />}
            {achievement ? 'Kirim Perbaikan' : 'Ajukan Klaim'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

export default function StudentAchievementPage() {
  const [claimOpen, setClaimOpen] = useState(false);
  const [revisionAchievement, setRevisionAchievement] = useState(null);
  const achievementsQuery = useMyAchievements();

  function closeForm() {
    setClaimOpen(false);
    setRevisionAchievement(null);
  }

  if (achievementsQuery.isPending) return <Spinner label="Memuat prestasi..." />;
  if (achievementsQuery.isError) {
    return <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">Daftar prestasi gagal dimuat. Silakan coba beberapa saat lagi.</p>;
  }

  const achievements = achievementsQuery.data;
  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-indigo-600">Mahasiswa</p>
          <h1 className="mt-1 text-2xl font-bold text-slate-900">Prestasi Saya</h1>
          <p className="mt-2 text-sm text-slate-600">Ajukan klaim prestasi dan pantau proses verifikasinya.</p>
        </div>
        <Button onClick={() => setClaimOpen(true)}><Award size={18} /> Klaim Prestasi Baru</Button>
      </header>
      {achievements.length === 0 ? (
        <Card className="py-12 text-center">
          <p className="text-lg font-semibold text-slate-800">Belum ada klaim prestasi</p>
          <p className="mt-2 text-sm text-slate-500">Klaim yang Anda ajukan akan tampil di halaman ini.</p>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {achievements.map((achievement) => {
            const latestVerification = achievement.verifications?.[0];
            const statusClass = achievementStatusStyles[achievement.status] || achievementStatusStyles.draft;
            return (
              <Card key={achievement.id} className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="font-bold text-slate-900">{achievement.result?.title || 'Prestasi'}</h2>
                    <p className="mt-1 text-sm text-slate-600">{achievement.competition?.name || 'Kompetisi'}</p>
                  </div>
                  <span className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${statusClass}`}>
                    {achievementStatusLabels[achievement.status] || formatStatus(achievement.status)}
                  </span>
                </div>
                <dl className="grid grid-cols-2 gap-3 text-sm">
                  <div><dt className="text-xs text-slate-500">Tingkat</dt><dd className="font-medium text-slate-800">{achievement.level}</dd></div>
                  <div><dt className="text-xs text-slate-500">Tanggal</dt><dd className="font-medium text-slate-800">{formatDate(achievement.date)}</dd></div>
                </dl>
                {latestVerification?.notes && (
                  <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900">
                    Catatan admin: {latestVerification.notes}
                  </p>
                )}
                {achievement.status === 'revision_required' && (
                  <Button size="sm" onClick={() => setRevisionAchievement(achievement)}>
                    <RefreshCw size={16} /> Unggah Ulang Sertifikat
                  </Button>
                )}
                {achievement.status === 'verified' && (
                  <p className="text-sm font-semibold text-emerald-700">{achievement.skkm_points} poin SKKM</p>
                )}
              </Card>
            );
          })}
        </div>
      )}
      {claimOpen && <ClaimForm onClose={closeForm} />}
      {revisionAchievement && <ClaimForm achievement={revisionAchievement} onClose={closeForm} />}
    </div>
  );
}

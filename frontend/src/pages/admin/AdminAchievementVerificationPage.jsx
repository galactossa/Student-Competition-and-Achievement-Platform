import { useEffect, useState } from 'react';
import { Eye } from 'lucide-react';
import toast from 'react-hot-toast';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import Spinner from '../../components/ui/Spinner';
import { achievementApi } from '../../api/achievementApi';
import { useAchievementsForVerification, useVerifyAchievement } from '../../hooks/useAchievements';
import { formatDate } from '../../utils/formatDate';
import { formatStatus } from '../../utils/formatStatus';

function PrivateAchievementDocument({ achievementId, documentType, label }) {
  const [document, setDocument] = useState(null);
  const [loadError, setLoadError] = useState(false);

  useEffect(() => {
    let active = true;
    let objectUrl;
    setDocument(null);
    setLoadError(false);
    achievementApi.getPrivateDocument(achievementId, documentType)
      .then((response) => {
        objectUrl = URL.createObjectURL(response.data);
        if (active) {
          setDocument({
            url: objectUrl,
            mimeType: response.headers['content-type'] || response.data.type
          });
        } else {
          URL.revokeObjectURL(objectUrl);
        }
      })
      .catch(() => {
        if (active) setLoadError(true);
      });
    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [achievementId, documentType]);

  if (loadError) return <p className="rounded-lg bg-rose-50 p-3 text-sm text-rose-700">{label} tidak dapat dimuat.</p>;
  if (!document) return <p className="rounded-lg bg-slate-50 p-3 text-sm text-slate-500">Memuat {label.toLowerCase()}...</p>;
  if (document.mimeType?.startsWith('image/')) {
    return <img src={document.url} alt={label} className="max-h-80 w-full rounded-lg bg-slate-100 object-contain" />;
  }
  return (
    <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
      <a href={document.url} target="_blank" rel="noreferrer" className="text-sm font-semibold text-indigo-700 hover:underline">
        Buka {label} di tab baru
      </a>
    </div>
  );
}

export default function AdminAchievementVerificationPage() {
  const [selectedAchievement, setSelectedAchievement] = useState(null);
  const [notes, setNotes] = useState('');
  const achievementsQuery = useAchievementsForVerification();
  const verifyAchievement = useVerifyAchievement();

  function openDetails(achievement) {
    setSelectedAchievement(achievement);
    setNotes('');
  }

  function closeDetails() {
    if (!verifyAchievement.isPending) setSelectedAchievement(null);
  }

  function decide(action) {
    verifyAchievement.mutate({
      id: selectedAchievement.id,
      action,
      notes: notes.trim()
    }, {
      onSuccess: () => setSelectedAchievement(null)
    });
  }

  if (achievementsQuery.isPending) return <Spinner label="Memuat klaim prestasi..." />;
  if (achievementsQuery.isError) {
    return <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">Daftar klaim prestasi gagal dimuat. Silakan coba lagi.</p>;
  }

  const achievements = achievementsQuery.data;
  return (
    <div className="space-y-6">
      <header>
        <p className="text-sm font-semibold text-indigo-600">Administrasi</p>
        <h1 className="mt-1 text-2xl font-bold text-slate-900">Verifikasi Prestasi</h1>
        <p className="mt-2 text-sm text-slate-600">Periksa klaim dan dokumen pendukung sebelum menetapkan hasil verifikasi.</p>
      </header>
      {achievements.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">Tidak ada klaim prestasi yang menunggu verifikasi.</div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
          <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th scope="col" className="px-4 py-3">Mahasiswa</th>
                <th scope="col" className="px-4 py-3">Prestasi</th>
                <th scope="col" className="px-4 py-3">Kompetisi</th>
                <th scope="col" className="px-4 py-3">Tanggal klaim</th>
                <th scope="col" className="px-4 py-3 text-right">Detail</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {achievements.map((achievement) => (
                <tr key={achievement.id}>
                  <td className="px-4 py-4">
                    <p className="font-semibold text-slate-900">{achievement.user?.name || 'Mahasiswa'}</p>
                    <p className="mt-1 text-xs text-slate-500">
                      {[achievement.user?.student?.nim, achievement.user?.student?.program_studi].filter(Boolean).join(' · ') || achievement.user?.email}
                    </p>
                  </td>
                  <td className="px-4 py-4">
                    <p className="font-medium text-slate-800">{achievement.result?.title || 'Prestasi'}</p>
                    <p className="mt-1 text-xs text-slate-500">{achievement.level}</p>
                  </td>
                  <td className="px-4 py-4 text-slate-700">{achievement.competition?.name || '—'}</td>
                  <td className="whitespace-nowrap px-4 py-4 text-slate-600">
                    {formatDate(achievement.submitted_at, { dateStyle: 'medium', timeStyle: 'short' })}
                  </td>
                  <td className="px-4 py-4 text-right">
                    <Button size="sm" variant="secondary" onClick={() => openDetails(achievement)}>
                      <Eye size={16} /> Lihat Detail
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {selectedAchievement && (
        <Modal open onClose={closeDetails} title="Detail Klaim Prestasi" size="max-w-4xl">
          <div className="grid gap-6 lg:grid-cols-2">
            <dl className="space-y-3 text-sm">
              <div><dt className="text-xs font-semibold uppercase text-slate-500">Mahasiswa</dt><dd className="mt-1 font-semibold text-slate-900">{selectedAchievement.user?.name}</dd></div>
              <div><dt className="text-xs font-semibold uppercase text-slate-500">NIM / Program Studi</dt><dd className="mt-1 text-slate-800">{[selectedAchievement.user?.student?.nim, selectedAchievement.user?.student?.program_studi].filter(Boolean).join(' · ') || '—'}</dd></div>
              <div><dt className="text-xs font-semibold uppercase text-slate-500">Prestasi</dt><dd className="mt-1 font-semibold text-slate-900">{selectedAchievement.result?.title}</dd></div>
              <div><dt className="text-xs font-semibold uppercase text-slate-500">Kompetisi</dt><dd className="mt-1 text-slate-800">{selectedAchievement.competition?.name}</dd></div>
              <div><dt className="text-xs font-semibold uppercase text-slate-500">Tingkat / Hasil</dt><dd className="mt-1 text-slate-800">{selectedAchievement.level} · {formatStatus(selectedAchievement.result?.result_type)}{selectedAchievement.result?.position ? `, posisi ${selectedAchievement.result.position}` : ''}</dd></div>
              <div><dt className="text-xs font-semibold uppercase text-slate-500">Penyelenggara / Tanggal</dt><dd className="mt-1 text-slate-800">{selectedAchievement.organizer} · {formatDate(selectedAchievement.date)}</dd></div>
            </dl>
            <div className="space-y-5">
              <section>
                <h3 className="mb-2 text-sm font-semibold text-slate-800">Sertifikat</h3>
                <PrivateAchievementDocument achievementId={selectedAchievement.id} documentType="certificate" label="Sertifikat" />
              </section>
              <section>
                <h3 className="mb-2 text-sm font-semibold text-slate-800">Bukti pendukung</h3>
                <PrivateAchievementDocument achievementId={selectedAchievement.id} documentType="evidence" label="Bukti pendukung" />
              </section>
            </div>
          </div>
          <label className="mt-6 block text-sm font-medium text-slate-700">
            Catatan verifikasi
            <textarea value={notes} onChange={(event) => setNotes(event.target.value)} maxLength="5000" rows="3" className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2" />
          </label>
          <div className="mt-4 flex flex-wrap justify-end gap-2">
            <Button variant="danger" disabled={verifyAchievement.isPending || !notes.trim()} onClick={() => decide('reject')}>Tolak</Button>
            <Button variant="secondary" disabled={verifyAchievement.isPending || !notes.trim()} onClick={() => decide('revision')}>Minta Revisi</Button>
            <Button loading={verifyAchievement.isPending} onClick={() => decide('approve')}>Setujui</Button>
          </div>
        </Modal>
      )}
    </div>
  );
}

import { useState } from 'react';
import { Award, FileText, GraduationCap, Medal } from 'lucide-react';
import { Link } from 'react-router-dom';
import CompetitionPageHero from '../../components/competition/CompetitionPageHero';
import Card from '../../components/ui/Card';
import Spinner from '../../components/ui/Spinner';
import { useRecentAchievements } from '../../hooks/usePublicLandingData';
import { getAchievementMedal } from '../../utils/achievement';
import { formatDate } from '../../utils/formatDate';
import { getMediaUrl } from '../../utils/mediaUrl';

function AchievementCard({ achievement }) {
  const [imageFailed, setImageFailed] = useState(false);
  const medal = getAchievementMedal(achievement.result_title);
  const isPdf = achievement.certificate_mime_type === 'application/pdf' ||
    /\.pdf(?:$|[?#])/i.test(achievement.certificate_url || '');

  return (
    <Card className="flex h-full min-w-0 flex-col !overflow-hidden !rounded-xl !p-0 shadow-sm">
      <div className="relative flex aspect-[4/3] items-center justify-center overflow-hidden bg-slate-100">
        {achievement.certificate_url && !imageFailed
          ? isPdf
            ? <div className="flex flex-col items-center gap-2 text-orange-600" role="img" aria-label="Sertifikat PDF">
              <FileText size={42} aria-hidden="true" />
              <span className="text-sm font-semibold">Sertifikat PDF</span>
            </div>
            : <img
            src={getMediaUrl(achievement.certificate_url)}
            alt={`Sertifikat ${achievement.result_title || 'prestasi'} - ${achievement.student_name || 'mahasiswa'}`}
            onError={() => setImageFailed(true)}
            className="h-full w-full object-contain"
          />
          : <div className="flex flex-col items-center gap-2 text-slate-400" role="img" aria-label="Tanpa dokumen sertifikat publik">
            <Award size={40} aria-hidden="true" />
            <span className="text-xs font-medium">Tanpa dokumen sertifikat publik</span>
          </div>}
        <span className={`absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold shadow-sm ${medal.style}`}>
          <Medal size={14} aria-hidden="true" />
          {medal.label}
        </span>
      </div>
      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-center gap-3">
          {achievement.photo_url && (
            <img
              src={getMediaUrl(achievement.photo_url)}
              alt=""
              className="h-11 w-11 rounded-full bg-slate-100 object-cover"
              onError={(event) => { event.currentTarget.hidden = true; }}
            />
          )}
          <div className="min-w-0">
            <h2 className="truncate font-bold text-slate-900">{achievement.student_name || 'Mahasiswa'}</h2>
            <p className="truncate text-sm text-slate-500">{achievement.program_studi || 'Program studi belum diisi'}</p>
          </div>
        </div>
        <p className="mt-4 line-clamp-2 text-sm font-semibold text-slate-800">
          {achievement.competition_name || 'Kompetisi'}
        </p>
        <p className="mt-1 text-sm text-slate-500">{achievement.level || 'Tingkat belum diisi'}</p>
        <p className="mt-3 text-xs text-slate-400">{formatDate(achievement.date)}</p>
        <Link
          to={`/achievements/${achievement.id}`}
          className="mt-5 inline-flex w-full items-center justify-center rounded-lg bg-slate-100 px-4 py-2.5 text-sm font-semibold text-slate-800 transition hover:bg-orange-100 hover:text-orange-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-orange-500"
        >
          Lihat Detail
        </Link>
      </div>
    </Card>
  );
}

export default function AchievementListPage() {
  const achievementsQuery = useRecentAchievements(50);
  const achievements = achievementsQuery.data || [];

  return (
    <div className="min-h-screen bg-[#1A233A] pb-16">
      <CompetitionPageHero
        title="Prestasi Mahasiswa"
        description="Rayakan pencapaian mahasiswa yang telah diverifikasi."
      />
      <section aria-label="Daftar prestasi mahasiswa" className="mx-auto max-w-7xl px-4 pt-10 sm:px-6 lg:px-8">
        {achievementsQuery.isError ? (
          <Card className="text-center">
            <p role="alert" className="text-rose-700">Daftar prestasi gagal dimuat. Periksa koneksi lalu coba lagi.</p>
            <button type="button" onClick={() => achievementsQuery.refetch()} className="mt-3 font-semibold text-orange-600 hover:underline">
              Coba lagi
            </button>
          </Card>
        ) : achievementsQuery.isPending ? (
          <Spinner label="Memuat prestasi mahasiswa..." />
        ) : achievements.length === 0 ? (
          <Card className="flex min-h-56 flex-col items-center justify-center text-center">
            <GraduationCap size={38} className="text-slate-400" aria-hidden="true" />
            <h2 className="mt-3 font-bold text-slate-800">Belum ada prestasi terverifikasi.</h2>
            <p className="mt-1 text-sm text-slate-500">Prestasi mahasiswa akan tampil di sini setelah diverifikasi.</p>
          </Card>
        ) : (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {achievements.map((achievement) => (
              <AchievementCard key={achievement.id} achievement={achievement} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

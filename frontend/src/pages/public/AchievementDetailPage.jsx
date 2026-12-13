import { useEffect, useState } from 'react';
import { Award, CalendarDays, ChevronLeft, ChevronRight, GraduationCap, Medal, Trophy } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import CompetitionPageHero from '../../components/competition/CompetitionPageHero';
import Card from '../../components/ui/Card';
import Spinner from '../../components/ui/Spinner';
import { usePublicAchievementDetail } from '../../hooks/usePublicLandingData';
import { getAchievementMedal } from '../../utils/achievement';
import { formatDate } from '../../utils/formatDate';
import { getMediaUrl } from '../../utils/mediaUrl';

const mockImages = [
  {
    src: 'https://images.unsplash.com/photo-1523240795612-9a054b0db644?auto=format&fit=crop&w=1200&q=85',
    alt: 'Foto kegiatan lomba mahasiswa'
  },
  {
    src: 'https://images.unsplash.com/photo-1517486808906-6ca8b3f04846?auto=format&fit=crop&w=1200&q=85',
    alt: 'Mahasiswa merayakan pencapaian'
  }
];

function CertificatePreview({ url, evidenceUrl, mimeType, evidenceMimeType, images, awardTitle }) {
  const [imageFailed, setImageFailed] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);
  const hasImageArray = Array.isArray(images);
  const suppliedImages = hasImageArray ? images : [];
  const documents = hasImageArray
    ? suppliedImages.map((image) => typeof image === 'string' ? { url: image } : image)
      .filter((image) => image && typeof (image.url || image.src) === 'string')
      .map((image) => ({
        ...image,
        url: image.url || image.src,
        mimeType: image.mimeType || image.mime_type,
        alt: image.alt || `Foto prestasi ${awardTitle || ''}`
      }))
    : [
      { url, mimeType, alt: `Sertifikat ${awardTitle || 'prestasi'}` },
      { url: evidenceUrl, mimeType: evidenceMimeType, alt: `Bukti prestasi ${awardTitle || ''}` }
    ].filter((image) => image.url);
  const imageDocuments = documents.filter((image) => (
    image.mimeType?.startsWith('image/') || /\.(?:jpe?g|png|webp)(?:$|[?#])/i.test(image.url)
  ));
  const slides = imageDocuments.length
    ? imageDocuments
    : !hasImageArray && (url || evidenceUrl)
      ? mockImages
      : [];
  const currentImage = slides[currentIndex];
  const originalUrl = url || evidenceUrl;

  useEffect(() => {
    setCurrentIndex(0);
    setImageFailed(false);
  }, [url, evidenceUrl, images]);

  function nextSlide() {
    setImageFailed(false);
    setCurrentIndex((index) => (index + 1) % slides.length);
  }

  function prevSlide() {
    setImageFailed(false);
    setCurrentIndex((index) => (index - 1 + slides.length) % slides.length);
  }

  return (
    <div className="rounded-xl border border-slate-200 bg-slate-100 p-3">
      {slides.length > 0 && !imageFailed ? (
        <>
          <div className="relative">
            <div className="aspect-video w-full overflow-hidden rounded-lg bg-slate-200">
              <img
                src={getMediaUrl(currentImage.src || currentImage.url)}
                alt={currentImage.alt || `Foto prestasi ${awardTitle || ''}`}
                onError={() => setImageFailed(true)}
                className="h-full w-full object-contain"
              />
            </div>
            {slides.length > 1 && (
              <>
                <button
                  type="button"
                  aria-label="Foto sebelumnya"
                  onClick={prevSlide}
                  className="absolute -left-6 top-1/2 -translate-y-1/2 rounded-full bg-gray-800 p-2 text-white shadow hover:bg-gray-700"
                >
                  <ChevronLeft size={24} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  aria-label="Foto berikutnya"
                  onClick={nextSlide}
                  className="absolute -right-6 top-1/2 -translate-y-1/2 rounded-full bg-gray-800 p-2 text-white shadow hover:bg-gray-700"
                >
                  <ChevronRight size={24} aria-hidden="true" />
                </button>
              </>
            )}
          </div>
          {slides.length > 1 && (
            <div className="flex justify-center gap-2 py-3" aria-label="Posisi foto">
              {slides.map((slide, index) => (
                <button
                  key={slide.src || slide.url || index}
                  type="button"
                  aria-label={`Tampilkan foto ${index + 1}`}
                  aria-current={currentIndex === index ? 'true' : undefined}
                  onClick={() => { setCurrentIndex(index); setImageFailed(false); }}
                  className={`h-2.5 w-2.5 rounded-full ${currentIndex === index ? 'bg-orange-500' : 'bg-slate-400'}`}
                />
              ))}
            </div>
          )}
        </>
      ) : (
        <div className="flex aspect-video flex-col items-center justify-center rounded-lg bg-slate-200 px-6 text-center text-slate-500">
          <Award size={48} className="text-orange-400" aria-hidden="true" />
          <p className="mt-3 font-semibold">Sertifikat Tidak Tersedia</p>
          <p className="mt-1 text-sm">Dokumen sertifikat belum dapat ditampilkan.</p>
        </div>
      )}
      {originalUrl ? (
        <a
          href={getMediaUrl(originalUrl)}
          target="_blank"
          rel="noreferrer"
          className="block rounded-lg border-t border-slate-200 bg-white px-4 py-3 text-center text-sm font-semibold text-orange-700 hover:bg-orange-50"
        >
          Buka sertifikat asli
        </a>
      ) : (
        <button type="button" disabled className="block w-full rounded-lg border-t border-slate-200 bg-white px-4 py-3 text-center text-sm font-semibold text-slate-400">
          Sertifikat asli belum tersedia
        </button>
      )}
    </div>
  );
}

export default function AchievementDetailPage() {
  const { id } = useParams();
  const achievementQuery = usePublicAchievementDetail(id);
  const achievement = achievementQuery.data;
  const medal = achievement ? getAchievementMedal(achievement.result_title) : null;
  const title = achievement?.competition_name || 'Detail Prestasi';
  const achievementTitle = achievement?.result_title && achievement?.competition_name
    ? `${achievement.result_title} - ${achievement.competition_name}`
    : achievement?.result_title || achievement?.competition_name || 'Prestasi Mahasiswa';

  return (
    <div className="min-h-screen bg-[#1A233A] pb-16">
      <CompetitionPageHero
        title={title}
        breadcrumb={[
          { label: 'Home', to: '/' },
          { label: 'Student Achievements', to: '/achievements' },
          { label: 'Detail Prestasi' }
        ]}
      />

      <section aria-label="Detail prestasi mahasiswa" className="mx-auto max-w-7xl px-4 pt-10 sm:px-6 lg:px-8">
        {achievementQuery.isPending ? (
          <Card><Spinner label="Memuat detail prestasi..." /></Card>
        ) : achievementQuery.isError ? (
          <Card className="text-center">
            <h2 className="text-lg font-bold text-slate-900">
              {achievementQuery.error?.response?.status === 404 ? 'Prestasi tidak ditemukan.' : 'Detail prestasi gagal dimuat.'}
            </h2>
            <p role="alert" className="mt-2 text-sm text-slate-600">
              {achievementQuery.error?.response?.status === 404
                ? 'Prestasi mungkin tidak tersedia untuk publik atau tautannya tidak valid.'
                : 'Periksa koneksi lalu coba lagi.'}
            </p>
            {achievementQuery.error?.response?.status !== 404 && (
              <button type="button" onClick={() => achievementQuery.refetch()} className="mt-4 font-semibold text-orange-600 hover:underline">
                Coba lagi
              </button>
            )}
            <Link to="/achievements" className="mt-5 inline-flex font-semibold text-orange-700 hover:underline">Kembali ke daftar prestasi</Link>
          </Card>
        ) : achievement && (
          <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-5 lg:gap-8">
            <Card className="lg:col-span-3">
              <p className="text-sm font-bold uppercase tracking-[0.14em] text-orange-600">Prestasi terverifikasi</p>
              <h2 className="mt-2 text-2xl font-extrabold leading-tight text-slate-900 sm:text-3xl">
                {achievementTitle}
              </h2>
              {medal && (
                <span className={`mt-4 inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-sm font-bold ${medal.style}`}>
                  <Medal size={16} aria-hidden="true" /> {medal.label}
                </span>
              )}
              <p className="mt-5 leading-7 text-slate-600">
                Prestasi ini diraih dalam {achievement.competition_name || 'kompetisi'} yang diselenggarakan oleh {achievement.organizer || 'penyelenggara'}.
                Bukti sertifikat dapat dilihat pada panel di samping.
              </p>

              <dl className="mt-8 grid grid-cols-1 gap-5 border-t border-slate-200 pt-6 sm:grid-cols-2">
                <div className="flex items-start gap-3">
                  <GraduationCap size={20} className="mt-0.5 shrink-0 text-orange-500" aria-hidden="true" />
                  <div>
                    <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">Mahasiswa</dt>
                    <dd className="mt-1 font-semibold text-slate-900">{achievement.student_name || 'Tidak tersedia'}</dd>
                    <dd className="text-sm text-slate-600">{achievement.program_studi || 'Program studi tidak tersedia'}</dd>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Trophy size={20} className="mt-0.5 shrink-0 text-orange-500" aria-hidden="true" />
                  <div>
                    <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">Kompetisi</dt>
                    <dd className="mt-1 font-semibold text-slate-900">{achievement.competition_name || 'Tidak tersedia'}</dd>
                    <dd className="text-sm text-slate-600">{achievement.level || 'Tingkat tidak tersedia'}</dd>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <CalendarDays size={20} className="mt-0.5 shrink-0 text-orange-500" aria-hidden="true" />
                  <div>
                    <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">Tanggal prestasi</dt>
                    <dd className="mt-1 font-semibold text-slate-900">{formatDate(achievement.date)}</dd>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Award size={20} className="mt-0.5 shrink-0 text-orange-500" aria-hidden="true" />
                  <div>
                    <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">Penyelenggara</dt>
                    <dd className="mt-1 font-semibold text-slate-900">{achievement.organizer || 'Tidak tersedia'}</dd>
                    <dd className="text-sm text-slate-600">{achievement.skkm_points || 0} poin SKKM</dd>
                  </div>
                </div>
              </dl>
              <Link to="/achievements" className="mt-8 inline-flex text-sm font-semibold text-orange-700 hover:underline">
                Kembali ke daftar prestasi
              </Link>
            </Card>

            <Card className="lg:sticky lg:top-24 lg:col-span-2">
              <h2 className="mb-4 text-lg font-bold text-slate-900">Sertifikat Prestasi</h2>
              <CertificatePreview
                url={achievement.certificate_url}
                evidenceUrl={achievement.evidence_url}
                mimeType={achievement.certificate_mime_type}
                evidenceMimeType={achievement.evidence_mime_type}
                images={achievement.images}
                awardTitle={achievement.result_title}
              />
            </Card>
          </div>
        )}
      </section>
    </div>
  );
}

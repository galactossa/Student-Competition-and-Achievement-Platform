import { useState } from "react";
import { ArrowRight, Award, GraduationCap, Medal, Trophy } from "lucide-react";
import { Link } from "react-router-dom";
import Card from "../../components/ui/Card";
import CompetitionCard from "../../components/competition/CompetitionCard";
import Spinner from "../../components/ui/Spinner";
import { usePublicCompetitions } from "../../hooks/usePublicCompetitions";
import {
  usePublicStats,
  useRecentAchievements,
} from "../../hooks/usePublicLandingData";
import { getMediaUrl } from "../../utils/mediaUrl";
import { formatDate } from "../../utils/formatDate";
import { APP_NAME } from "../../utils/constants";
import { getAchievementMedal } from "../../utils/achievement";
import { usePublicGallery } from "../../hooks/useGallery";

function StatCard({ icon: Icon, label, value, loading }) {
  return (
    <Card className="flex min-w-0 flex-col items-center !rounded-xl p-5 text-center shadow-lg sm:p-6">
      <span className="flex h-12 w-12 items-center justify-center rounded-full bg-orange-50 text-orange-500">
        <Icon size={24} aria-hidden="true" />
      </span>
      <p className="mt-3 text-sm font-medium text-slate-500">{label}</p>
      {loading ? (
        <div className="mt-2 h-8 w-20 animate-pulse rounded bg-slate-200" />
      ) : (
        <p className={`mt-1 text-3xl font-extrabold tracking-tight text-slate-900 ${typeof value === 'string' ? 'text-xl sm:text-2xl' : ''}`}>
          {typeof value === 'string' ? value : Number(value || 0).toLocaleString("id-ID")}
        </p>
      )}
    </Card>
  );
}

function AchievementCard({ achievement }) {
  const [photoFailed, setPhotoFailed] = useState(false);
  const medal = getAchievementMedal(achievement.result_title);

  return (
    <Card className="flex h-full min-w-0 flex-col items-center !rounded-xl border-slate-200 p-6 text-center shadow-sm">
      {achievement.photo_url && !photoFailed ? (
        <img
          onError={() => setPhotoFailed(true)}
          src={getMediaUrl(achievement.photo_url)}
          alt={`Foto ${achievement.student_name || "mahasiswa"}`}
          className="h-20 w-20 rounded-full border-4 border-orange-100 bg-slate-100 object-cover"
        />
      ) : (
        <div
          className="flex h-20 w-20 items-center justify-center rounded-full border-4 border-orange-100 bg-orange-50 text-orange-500"
          role="img"
          aria-label="Foto mahasiswa tidak tersedia"
        >
          <GraduationCap size={30} aria-hidden="true" />
        </div>
      )}
      <h3 className="mt-4 font-bold text-slate-900">
        {achievement.student_name || "Mahasiswa"}
      </h3>
      <p className="mt-1 text-sm text-slate-500">
        {achievement.program_studi || "Mahasiswa"}
      </p>
      <p className="mt-4 line-clamp-2 text-sm font-semibold text-slate-800">
        {achievement.competition_name || "Kompetisi"}
      </p>
      <span
        className={`mt-3 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${medal.style}`}
      >
        <Medal size={14} aria-hidden="true" />
        {medal.label}
      </span>
      <span className="mt-auto pt-4 text-xs text-slate-400">
        {formatDate(achievement.date)}
      </span>
      <Link
        to={`/achievements/${achievement.id}`}
        className="mt-3 text-sm font-semibold text-orange-700 hover:underline"
      >
        Lihat Detail
      </Link>
    </Card>
  );
}

function SectionError({ message }) {
  return (
    <p
      role="alert"
      className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700"
    >
      {message}
    </p>
  );
}

export default function LandingPage() {
  const statsQuery = usePublicStats();
  const competitionsQuery = usePublicCompetitions({
    limit: 3,
    sort: "newest",
    page: 1,
  });
  const achievementsQuery = useRecentAchievements(3);
  const galleryQuery = usePublicGallery();

  return (
    <div className="bg-[#1A233A]">
      <section
        className="relative isolate flex min-h-[70vh] items-center justify-center overflow-hidden rounded-b-[3rem] bg-cover bg-center px-4 py-28 text-center text-white sm:px-6"
        style={{ backgroundImage: "url('/kampus-bg.jpg')" }}
      >
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-10 bg-slate-950/60"
        />
        <div className="mx-auto max-w-4xl">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-4 py-2 text-xs font-semibold uppercase tracking-[0.16em] text-white/90 backdrop-blur-sm sm:text-sm">
            <Trophy size={16} aria-hidden="true" /> Platform kompetisi dan
            prestasi mahasiswa
          </span>
          <h1 className="mt-7 text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl md:text-6xl lg:text-7xl">
            Temukan Kompetisi, Raih Prestasi, dan Bangun Portofolio
          </h1>
          <p className="mx-auto mt-6 max-w-3xl text-base leading-7 text-white/80 sm:text-lg sm:leading-8">
            Jelajahi kesempatan kompetisi, rayakan pencapaian, dan bangun rekam
            jejak prestasimu bersama Student Competition &amp; Achievement
            Platform
          </p>
          <div className="mt-9 flex flex-wrap justify-center gap-3">
            <Link
              to="/competitions"
              className="inline-flex items-center justify-center gap-2 rounded-full bg-orange-500 px-6 py-3 text-sm font-bold text-white shadow-lg transition hover:bg-orange-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-slate-900 sm:text-base"
            >
              Cari Kompetisi <ArrowRight size={18} aria-hidden="true" />
            </Link>
            <a
              href="#achievements"
              className="inline-flex items-center justify-center rounded-full border border-white/70 bg-white/5 px-6 py-3 text-sm font-bold text-white transition hover:bg-white/15 focus:outline-none focus-visible:ring-2 focus-visible:ring-white sm:text-base"
            >
              Lihat Prestasi
            </a>
          </div>
        </div>
      </section>

      <section className="bg-[#1A233A] pb-16">
        <div
          aria-label={`Statistik ${APP_NAME}`}
          className="relative z-10 mx-auto -mt-16 grid max-w-7xl grid-cols-1 gap-5 px-4 sm:px-6 md:grid-cols-2 lg:grid-cols-4 lg:px-8"
        >
          {statsQuery.isError ? (
            <div className="md:col-span-3">
              <SectionError message="Statistik belum dapat dimuat." />
            </div>
          ) : (
            <>
              <StatCard
                icon={Trophy}
                label="Total Kompetisi"
                value={statsQuery.data?.total_competitions}
                loading={statsQuery.isPending}
              />
              <StatCard
                icon={Trophy}
                label="Kompetisi Aktif"
                value={statsQuery.data?.active_competitions}
                loading={statsQuery.isPending}
              />
              <StatCard
                icon={Award}
                label="Total Prestasi"
                value={statsQuery.data?.total_achievements}
                loading={statsQuery.isPending}
              />
              <StatCard
                icon={GraduationCap}
                label="Prodi Teraktif"
                value={statsQuery.data?.most_active_program_study || '—'}
                loading={statsQuery.isPending}
              />
            </>
          )}
        </div>

        <div className="mx-auto max-w-7xl px-4 pt-14 sm:px-6 lg:px-8 lg:pt-16">
          <header className="mb-8 text-center">
            <p className="text-sm font-semibold uppercase tracking-[0.16em] text-orange-300">
              Kompetisi pilihan
            </p>
            <h2 className="mt-2 text-2xl font-extrabold text-white sm:text-3xl">
              Sorotan Kompetisi dan Prestasi Mahasiswa
            </h2>
            <p className="mx-auto mt-3 max-w-2xl text-sm leading-6 text-slate-300">
              Jelajahi kesempatan terbaru dan temukan kompetisi yang membuka
              jalan menuju pencapaian berikutnya
            </p>
          </header>

          {competitionsQuery.isError ? (
            <SectionError message="Kompetisi terbaru gagal dimuat. Silakan coba beberapa saat lagi." />
          ) : competitionsQuery.isPending ? (
            <Spinner label="Memuat kompetisi terbaru..." />
          ) : competitionsQuery.data.data.length ? (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {competitionsQuery.data.data.slice(0, 3).map((competition) => (
                <CompetitionCard
                  key={competition.id}
                  competition={competition}
                  buttonVariant="secondary"
                />
              ))}
            </div>
          ) : (
            <Card className="text-center text-slate-600">
              Belum ada kompetisi yang dipublikasikan.
            </Card>
          )}

          <div className="mt-8 text-center">
            <Link
              to="/competitions"
              className="inline-flex items-center justify-center gap-2 rounded-full border border-orange-400 px-5 py-2.5 text-sm font-semibold text-orange-200 transition hover:bg-orange-500 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-orange-300"
            >
              Lihat Semua Kompetisi <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      <section
        id="achievements"
        className="scroll-mt-24 bg-white py-14 lg:py-16"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <header className="mb-8 text-center">
            <p className="text-sm font-semibold uppercase tracking-[0.16em] text-orange-600">
              Prestasi mahasiswa
            </p>
            <h2 className="mt-2 text-2xl font-extrabold text-slate-900 sm:text-3xl">
              Membangun Budaya Berprestasi
            </h2>
            <p className="mx-auto mt-3 max-w-2xl text-sm leading-6 text-slate-600">
              Apresiasi untuk kerja keras dan pencapaian mahasiswa yang telah
              terverifikasi
            </p>
          </header>

          {achievementsQuery.isError ? (
            <SectionError message="Prestasi terbaru gagal dimuat. Silakan coba beberapa saat lagi." />
          ) : achievementsQuery.isPending ? (
            <Spinner label="Memuat prestasi terbaru..." />
          ) : achievementsQuery.data.length ? (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {achievementsQuery.data.slice(0, 3).map((achievement) => (
                <AchievementCard
                  key={achievement.id}
                  achievement={achievement}
                />
              ))}
            </div>
          ) : (
            <Card className="text-center text-slate-600">
              Prestasi terverifikasi akan ditampilkan di sini
            </Card>
          )}
          {achievementsQuery.data?.length > 0 && (
            <div className="mt-8 text-center">
              <Link
                to="/achievements"
                className="inline-flex items-center justify-center rounded-full border border-orange-500 px-5 py-2.5 text-sm font-semibold text-orange-700 transition hover:bg-orange-500 hover:text-white"
              >
                Lihat Semua Prestasi
              </Link>
            </div>
          )}
        </div>
      </section>

      <section id="gallery" className="bg-white py-14 lg:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <header className="mb-8 text-center">
            <p className="text-sm font-semibold uppercase tracking-[0.16em] text-orange-600">GALERI</p>
            <h2 className="mt-2 text-2xl font-extrabold text-slate-900 sm:text-3xl">
              Momen Keseruan dan Perjuangan Mahasiswa
            </h2>
          </header>
          {galleryQuery.isError ? (
            <SectionError message="Galeri kegiatan gagal dimuat. Silakan coba beberapa saat lagi." />
          ) : galleryQuery.isPending ? (
            <Spinner label="Memuat galeri kegiatan..." />
          ) : galleryQuery.data.length > 0 ? (
            <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
              {galleryQuery.data.slice(0, 4).map((item) => (
                <figure key={item.id} className="overflow-hidden rounded-lg">
                  <img
                    src={getMediaUrl(item.image_url)}
                    alt={item.title}
                    loading="lazy"
                    className="aspect-square w-full object-cover"
                  />
                  <figcaption className="mt-2 text-sm font-medium text-slate-800">{item.title}</figcaption>
                </figure>
              ))}
            </div>
          ) : (
            <Card className="text-center text-slate-600">Belum ada foto dokumentasi kegiatan.</Card>
          )}
          <div className="mt-8 text-center">
            <Link
              to="/gallery"
              className="inline-flex items-center gap-2 rounded-full border border-orange-500 px-5 py-2.5 text-sm font-semibold text-orange-700 transition hover:bg-orange-500 hover:text-white"
            >
              Lihat Semua Galeri <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}

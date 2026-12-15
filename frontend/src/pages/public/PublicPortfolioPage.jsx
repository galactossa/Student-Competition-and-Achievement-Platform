import { useState } from 'react';
import { Award, Medal, Trophy } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { publicApi } from '../../api/publicApi';
import Card from '../../components/ui/Card';
import Spinner from '../../components/ui/Spinner';
import { useQuery } from '@tanstack/react-query';
import { formatDate } from '../../utils/formatDate';
import { getMediaUrl } from '../../utils/mediaUrl';

export default function PublicPortfolioPage() {
  const { slug } = useParams();
  const portfolio = useQuery({
    queryKey: ['publicPortfolio', slug],
    queryFn: async () => (await publicApi.getPublicPortfolio(slug)).data.data,
    enabled: Boolean(slug)
  });
  const [photoFailed, setPhotoFailed] = useState(false);

  if (portfolio.isPending) return <div className="mx-auto max-w-5xl px-4 py-16"><Card><Spinner label="Memuat portofolio..." /></Card></div>;
  if (portfolio.isError) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20">
        <Card className="text-center">
          <h1 className="text-2xl font-bold text-slate-900">{portfolio.error?.response?.status === 404 ? 'Portofolio tidak tersedia' : 'Portofolio gagal dimuat'}</h1>
          <p role="alert" className="mt-3 text-slate-600">
            {portfolio.error?.response?.status === 404
              ? 'Portofolio ini tidak tersedia. Jika ini portofolio Anda, masuk ke akun mahasiswa, buka Edit Profil, lalu aktifkan Jadikan Profil Publik dan simpan perubahan.'
              : 'Periksa koneksi lalu coba lagi.'}
          </p>
          <Link to="/" className="mt-6 inline-block font-semibold text-indigo-700 hover:underline">Kembali ke beranda</Link>
        </Card>
      </div>
    );
  }

  const { profile, medals, achievements } = portfolio.data;
  const medalCards = [
    ['Emas', medals.gold, '🥇'],
    ['Perak', medals.silver, '🥈'],
    ['Perunggu', medals.bronze, '🥉']
  ];

  return (
    <div className="min-h-screen bg-slate-50 pb-16">
      <section className="bg-[#1A233A] px-4 py-14 text-white sm:px-6">
        <div className="mx-auto flex max-w-5xl flex-col items-center gap-5 text-center sm:flex-row sm:text-left">
          {profile.photo_url && !photoFailed
            ? <img src={getMediaUrl(profile.photo_url)} alt={`Foto ${profile.name}`} onError={() => setPhotoFailed(true)} className="h-28 w-28 rounded-full border-4 border-white/20 object-cover" />
            : <span className="flex h-28 w-28 items-center justify-center rounded-full border-4 border-white/20 bg-white/10"><Trophy size={38} /></span>}
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.16em] text-orange-300">Portofolio Prestasi</p>
            <h1 className="mt-2 text-3xl font-extrabold">{profile.name}</h1>
            <p className="mt-1 text-slate-300">{profile.program_studi}</p>
            {profile.bio && <p className="mt-3 max-w-2xl whitespace-pre-line text-sm leading-6 text-slate-200">{profile.bio}</p>}
          </div>
        </div>
      </section>

      <main className="mx-auto max-w-5xl space-y-8 px-4 pt-8 sm:px-6">
        <section aria-label="Statistik medali" className="grid gap-4 sm:grid-cols-3">
          {medalCards.map(([label, count, emoji]) => (
            <Card key={label} className="flex items-center justify-center gap-3 text-center">
              <span className="text-3xl" aria-hidden="true">{emoji}</span>
              <div><p className="text-sm text-slate-500">{label}</p><p className="text-2xl font-bold text-slate-900">{count}</p></div>
            </Card>
          ))}
        </section>

        <section>
          <div className="mb-4 flex items-center gap-2"><Award className="text-orange-500" /><h2 className="text-xl font-bold text-slate-900">Prestasi Terverifikasi</h2></div>
          {achievements.length === 0 ? (
            <Card className="py-10 text-center text-slate-500">Belum ada prestasi terverifikasi untuk ditampilkan.</Card>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {achievements.map((achievement) => (
                <Card key={achievement.id} className="flex flex-col gap-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="font-bold text-slate-900">{achievement.title}</h3>
                      <p className="mt-1 text-sm text-slate-600">{achievement.competition_name || 'Kompetisi'}</p>
                    </div>
                    <Medal size={20} className="shrink-0 text-orange-500" aria-label="Prestasi terverifikasi" />
                  </div>
                  <div className="mt-auto flex flex-wrap justify-between gap-2 border-t border-slate-100 pt-3 text-sm text-slate-500">
                    <span>{achievement.level}{achievement.position ? ` · Juara ${achievement.position}` : ''}</span>
                    <time dateTime={achievement.date}>{formatDate(achievement.date, { dateStyle: 'medium' })}</time>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}

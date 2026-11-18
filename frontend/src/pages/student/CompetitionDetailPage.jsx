import { useRef, useState } from 'react';
import { CalendarDays, Download, FileText, MapPin, Trophy } from 'lucide-react';
import toast from 'react-hot-toast';
import { Link, useNavigate, useParams } from 'react-router-dom';
import CompetitionPageHero from '../../components/competition/CompetitionPageHero';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import Input from '../../components/ui/Input';
import Spinner from '../../components/ui/Spinner';
import Textarea from '../../components/ui/Textarea';
import useAuth from '../../hooks/useAuth';
import { usePublicCompetitionDetail } from '../../hooks/usePublicCompetitions';
import { formatDate } from '../../utils/formatDate';
import { getMediaUrl } from '../../utils/mediaUrl';

function priceText(price) {
  return Number(price || 0) === 0 ? 'Gratis' : `Rp ${Number(price).toLocaleString('id-ID')}`;
}

export default function CompetitionDetailPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { user, student, loading: authLoading } = useAuth();
  const query = usePublicCompetitionDetail(slug);
  const [posterFailed, setPosterFailed] = useState(false);
  const [registrationFormOpen, setRegistrationFormOpen] = useState(false);
  const registrationFormRef = useRef(null);

  if (query.isPending) return <Spinner fullScreen label="Memuat detail kompetisi..." />;
  if (query.isError) {
    return (
      <div className="min-h-screen bg-[#1A233A] px-4 py-12">
        <Card className="mx-auto max-w-2xl text-center">
          <h1 className="text-xl font-bold text-slate-900">Kompetisi tidak ditemukan</h1>
          <p role="alert" className="mt-2 text-slate-600">Detail kompetisi gagal dimuat atau kompetisi tidak lagi tersedia.</p>
          <Link to="/competitions" className="mt-4 inline-block font-semibold text-orange-600 hover:underline">Kembali ke Explore</Link>
        </Card>
      </div>
    );
  }

  const competition = query.data;
  const posterUrl = getMediaUrl(competition.poster_url);
  const isStudent = user?.role === 'mahasiswa';
  const isAdmin = Boolean(user) && !isStudent;

  function handleRegister() {
    if (!user) {
      toast('Silakan login untuk mendaftar');
      navigate(`/login?redirect=${encodeURIComponent(`/competitions/${slug}`)}`);
      return;
    }
    if (!isStudent) return;

    const shouldOpen = !registrationFormOpen;
    setRegistrationFormOpen(shouldOpen);
    if (shouldOpen) {
      window.requestAnimationFrame?.(() => registrationFormRef.current?.scrollIntoView?.({ behavior: 'smooth', block: 'center' }));
    }
  }

  function handleRegistrationSubmit(event) {
    event.preventDefault();
    toast.error('Pendaftaran belum dikirim karena layanan pendaftaran online belum tersedia.');
  }

  return (
    <div className="min-h-screen bg-[#1A233A] pb-16">
      <CompetitionPageHero title={competition.name} breadcrumb />

      <div className="mx-auto grid max-w-7xl grid-cols-1 items-start gap-6 px-4 pt-8 sm:px-6 lg:grid-cols-[minmax(0,1fr)_340px] lg:px-8 lg:pt-10">
        <div className="min-w-0 space-y-6">
          <Card className="!rounded-xl p-6 sm:p-8">
            <div className="flex flex-wrap items-center gap-2">
              <Badge>{competition.level}</Badge>
              <span className="rounded-full bg-orange-50 px-3 py-1 text-xs font-semibold text-orange-700">{competition.category?.name || 'Tanpa kategori'}</span>
            </div>
            <h2 className="mt-4 text-2xl font-extrabold text-slate-900 sm:text-3xl">{competition.name}</h2>
            <p className="mt-2 text-sm text-slate-500">
              Diselenggarakan oleh <span className="font-semibold text-slate-700">{competition.organizer}</span>
            </p>

            <section className="mt-7 border-t border-slate-100 pt-6">
              <h3 className="text-lg font-bold text-slate-900">Deskripsi</h3>
              <p className="mt-2 whitespace-pre-line text-sm leading-7 text-slate-600">{competition.description || 'Deskripsi kompetisi belum tersedia.'}</p>
            </section>
            <section className="mt-6 border-t border-slate-100 pt-6">
              <h3 className="text-lg font-bold text-slate-900">Persyaratan</h3>
              <p className="mt-2 whitespace-pre-line text-sm leading-7 text-slate-600">{competition.requirements || 'Persyaratan belum tersedia.'}</p>
            </section>
            <section className="mt-6 border-t border-slate-100 pt-6">
              <h3 className="flex items-center gap-2 text-lg font-bold text-slate-900"><Trophy size={19} className="text-orange-500" /> Hadiah</h3>
              <p className="mt-2 whitespace-pre-line text-sm leading-7 text-slate-600">{competition.prize || 'Informasi hadiah belum tersedia.'}</p>
            </section>
          </Card>

          {registrationFormOpen && isStudent && (
            <div ref={registrationFormRef} className="scroll-mt-24">
              <Card className="!rounded-xl p-6 sm:p-8">
                <div className="mb-6">
                  <p className="text-sm font-semibold text-orange-600">Pendaftaran kompetisi</p>
                  <h2 className="mt-1 text-xl font-bold text-slate-900">Lengkapi Data Pendaftaran</h2>
                  <p className="mt-2 rounded-lg bg-amber-50 p-3 text-sm leading-5 text-amber-800" role="status">
                    Formulir ini belum terhubung ke layanan pendaftaran. Data belum akan tersimpan.
                  </p>
                </div>
                <form className="space-y-5" onSubmit={handleRegistrationSubmit}>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <Input label="Nama Lengkap" name="name" autoComplete="name" defaultValue={user.name || ''} required />
                    <Input label="Email" name="email" type="email" autoComplete="email" defaultValue={user.email || ''} required />
                    <Input label="NIM" name="nim" defaultValue={student?.nim || ''} required />
                    <Input label="Program Studi" name="program_studi" defaultValue={student?.program_studi || ''} required />
                  </div>
                  <div>
                    <label htmlFor="supporting-document" className="mb-2 block text-sm font-medium text-slate-700">Dokumen Pendukung</label>
                    <div className="flex items-center gap-3 rounded-xl border border-dashed border-slate-300 p-4">
                      <FileText size={20} className="shrink-0 text-orange-500" aria-hidden="true" />
                      <input
                        id="supporting-document"
                        name="supporting_document"
                        type="file"
                        accept=".pdf,.jpg,.jpeg,.png"
                        required
                        className="min-w-0 flex-1 text-sm text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-orange-50 file:px-3 file:py-2 file:text-sm file:font-semibold file:text-orange-700 hover:file:bg-orange-100"
                      />
                    </div>
                    <p className="mt-1.5 text-xs text-slate-500">PDF, JPG, atau PNG.</p>
                  </div>
                  <Textarea label="Catatan tambahan (opsional)" name="notes" rows={3} placeholder="Tambahkan informasi yang perlu diketahui panitia." />
                  <Button type="submit" className="w-full !bg-orange-500 !text-white hover:!bg-orange-600">
                    Kirim Pendaftaran
                  </Button>
                </form>
              </Card>
            </div>
          )}
        </div>

        <aside className="lg:sticky lg:top-24">
          <Card className="!rounded-xl p-5">
            {posterUrl && !posterFailed
              ? <img
                onError={() => setPosterFailed(true)}
                src={posterUrl}
                alt={`Poster ${competition.name}`}
                className="aspect-[3/4] w-full rounded-lg bg-slate-100 object-cover"
              />
              : <div className="flex aspect-[3/4] w-full items-center justify-center rounded-lg bg-slate-100 text-sm text-slate-500" role="img" aria-label="Poster tidak tersedia">
                Poster tidak tersedia
              </div>}

            <h2 className="mt-5 text-lg font-bold text-slate-900">Informasi Pendaftaran</h2>
            <dl className="mt-4 space-y-4 text-sm">
              <div>
                <dt className="flex items-center gap-2 text-slate-500"><CalendarDays size={16} /> Deadline pendaftaran</dt>
                <dd className="mt-1 font-semibold text-slate-900">{formatDate(competition.registration_deadline, { dateStyle: 'long' })}</dd>
              </div>
              <div>
                <dt className="text-slate-500">Biaya pendaftaran</dt>
                <dd className="mt-1 font-semibold text-orange-700">{priceText(competition.price)}</dd>
              </div>
              <div>
                <dt className="text-slate-500">Mode & lokasi</dt>
                <dd className="mt-1 flex items-center gap-1.5 font-semibold capitalize text-slate-900">
                  {competition.mode || '—'}{competition.location ? <> · <MapPin size={14} /> {competition.location}</> : null}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Jadwal kompetisi</dt>
                <dd className="mt-1 font-semibold text-slate-900">
                  {formatDate(competition.start_date, { dateStyle: 'medium' })} – {formatDate(competition.end_date, { dateStyle: 'medium' })}
                </dd>
              </div>
            </dl>
            <Button
              type="button"
              className="mt-6 w-full !rounded-lg !bg-orange-500 !text-white hover:!bg-orange-600"
              disabled={authLoading || isAdmin}
              onClick={handleRegister}
            >
              {authLoading ? 'Memuat...' : isAdmin ? 'Khusus Mahasiswa' : registrationFormOpen ? 'Tutup Formulir' : 'Daftar Sekarang'}
            </Button>
            {competition.guidebook_url && (
              <a href={getMediaUrl(competition.guidebook_url)} target="_blank" rel="noreferrer" className="mt-3 block">
                <Button type="button" variant="secondary" className="w-full"><Download size={17} /> Download Guidebook</Button>
              </a>
            )}
            {competition.registration_url && (
              <a href={competition.registration_url} target="_blank" rel="noreferrer" className="mt-4 block text-center text-sm font-semibold text-orange-700 hover:underline">
                Buka situs pendaftaran resmi
              </a>
            )}
          </Card>
        </aside>
      </div>
    </div>
  );
}

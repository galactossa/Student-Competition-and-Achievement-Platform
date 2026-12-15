import { useState } from 'react';
import { CalendarDays, Download, MapPin, Trophy } from 'lucide-react';
import toast from 'react-hot-toast';
import { Link, useNavigate, useParams } from 'react-router-dom';
import CompetitionPageHero from '../../components/competition/CompetitionPageHero';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import Spinner from '../../components/ui/Spinner';
import useAuth from '../../hooks/useAuth';
import { usePublicCompetitionDetail } from '../../hooks/usePublicCompetitions';
import { useMyRegistrations, useRegisterForCompetition } from '../../hooks/useRegistrations';
import { useCalendarCompetitions, useCreateCalendarEvent } from '../../hooks/useCalendar';
import { formatDate } from '../../utils/formatDate';
import { getMediaUrl } from '../../utils/mediaUrl';

function priceText(price) {
  return Number(price || 0) === 0 ? 'Gratis' : `Rp ${Number(price).toLocaleString('id-ID')}`;
}

export default function CompetitionDetailPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const query = usePublicCompetitionDetail(slug);
  const [posterFailed, setPosterFailed] = useState(false);
  const [participationType, setParticipationType] = useState('individual');
  const isStudent = user?.role === 'mahasiswa';
  const registrationsQuery = useMyRegistrations(isStudent && !authLoading);
  const registerMutation = useRegisterForCompetition();
  const calendarCompetitionsQuery = useCalendarCompetitions(isStudent && !authLoading);
  const addCalendarEvent = useCreateCalendarEvent();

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
  const isAdmin = Boolean(user) && !isStudent;
  const existingRegistration = registrationsQuery.data?.find(
    (registration) => Number(registration.competition_id) === Number(competition.id)
  );
  const isRegistered = participationType === 'team'
    ? existingRegistration?.participation_type === 'team'
    : Boolean(existingRegistration);
  const calendarCompetition = calendarCompetitionsQuery.data?.find(
    (item) => Number(item.id) === Number(competition.id)
  );
  const isAddedToCalendar = Boolean(calendarCompetition?.is_added);
  const calendarEvent = [
    ['registration', 'registration_deadline', 'Deadline pendaftaran'],
    ['submission', 'submission_deadline', 'Deadline pengumpulan'],
    ['result', 'result_date', 'Pengumuman hasil']
  ].find(([, field]) => competition[field]);

  function handleRegister() {
    if (!user) {
      toast('Silakan login untuk mendaftar');
      navigate(`/login?redirect=${encodeURIComponent(`/competitions/${slug}`)}`);
      return;
    }
    if (!isStudent) return;
    if (participationType === 'team') {
      navigate(`/student/teams/create?competition_id=${competition.id}`);
      return;
    }
    registerMutation.mutate({
      competition_id: competition.id,
      participation_type: 'individual'
    });
  }

  function handleAddToCalendar() {
    if (!user) {
      toast('Silakan login untuk menambahkan kalender');
      navigate(`/login?redirect=${encodeURIComponent(`/competitions/${slug}`)}`);
      return;
    }
    if (!isStudent || !calendarEvent || isAddedToCalendar) return;
    const [eventType, dateField, titlePrefix] = calendarEvent;
    addCalendarEvent.mutate({
      competition_id: competition.id,
      event_type: eventType,
      title: `${titlePrefix}: ${competition.name}`,
      event_date: competition[dateField],
      notes: null
    });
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
              <p className="mt-2 whitespace-pre-line text-sm leading-7 text-slate-600">{competition.description || 'Penyelenggara belum mengisi deskripsi kompetisi.'}</p>
            </section>
            <section className="mt-6 border-t border-slate-100 pt-6">
              <h3 className="text-lg font-bold text-slate-900">Persyaratan</h3>
              <p className="mt-2 whitespace-pre-line text-sm leading-7 text-slate-600">{competition.requirements || 'Penyelenggara belum mengisi persyaratan kompetisi.'}</p>
            </section>
            <section className="mt-6 border-t border-slate-100 pt-6">
              <h3 className="flex items-center gap-2 text-lg font-bold text-slate-900"><Trophy size={19} className="text-orange-500" /> Hadiah</h3>
              <p className="mt-2 whitespace-pre-line text-sm leading-7 text-slate-600">{competition.prize || 'Informasi hadiah belum diisi oleh penyelenggara.'}</p>
            </section>
          </Card>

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
            {isStudent && (
              <label className="mt-5 block text-sm font-medium text-slate-700">
                Tipe Partisipasi
                <select
                  value={participationType}
                  onChange={(event) => setParticipationType(event.target.value)}
                  disabled={registerMutation.isPending || registrationsQuery.isPending}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-100"
                >
                  <option value="individual">Individu</option>
                  <option value="team">Tim</option>
                </select>
              </label>
            )}
            <Button
              type="button"
              className="mt-6 w-full !rounded-lg !bg-orange-500 !text-white hover:!bg-orange-600"
              disabled={
                authLoading ||
                isAdmin ||
                registerMutation.isPending ||
                (isStudent && registrationsQuery.isPending) ||
                isRegistered
              }
              onClick={handleRegister}
            >
              {authLoading || (isStudent && registrationsQuery.isPending)
                ? 'Memuat...'
                : isAdmin
                  ? 'Khusus Mahasiswa'
                  : isRegistered
                    ? 'Terdaftar'
                    : registerMutation.isPending
                      ? 'Mendaftarkan...'
                      : participationType === 'team'
                        ? 'Buat Tim'
                        : 'Daftar Kompetisi'}
            </Button>
            {isStudent && (
              <Button
                type="button"
                variant="secondary"
                className="mt-3 w-full !rounded-lg"
                disabled={
                  authLoading ||
                  calendarCompetitionsQuery.isPending ||
                  addCalendarEvent.isPending ||
                  isAddedToCalendar ||
                  !calendarEvent
                }
                loading={addCalendarEvent.isPending}
                onClick={handleAddToCalendar}
              >
                <CalendarDays size={17} />
                {calendarCompetitionsQuery.isPending
                  ? 'Memeriksa Kalender...'
                  : isAddedToCalendar
                    ? 'Sudah di Kalender Saya'
                    : !calendarEvent
                      ? 'Tanggal belum ditentukan'
                      : 'Tambah ke Kalender Saya'}
              </Button>
            )}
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

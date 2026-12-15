import { useEffect, useState } from 'react';
import { Award, CalendarClock, ClipboardList, Compass, Users } from 'lucide-react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { authApi } from '../../api/authApi';
import Badge from '../../components/ui/Badge';
import Card from '../../components/ui/Card';
import useAuth from '../../hooks/useAuth';
import { useStudentDashboard } from '../../hooks/useDashboard';
import { APP_NAME } from '../../utils/constants';
import { formatDate } from '../../utils/formatDate';

export default function StudentDashboardPage() {
  const { user, student } = useAuth();
  const dashboard = useStudentDashboard();
  const [pingMessage, setPingMessage] = useState('Memeriksa akses mahasiswa...');

  useEffect(() => {
    let active = true;
    authApi.pingMahasiswa()
      .then(({ data }) => {
        if (active) setPingMessage(data.message || 'Akses mahasiswa: OK');
      })
      .catch(() => {
        if (active) setPingMessage('Akses mahasiswa gagal diperiksa.');
        toast.error('Tidak dapat memverifikasi akses mahasiswa.');
      });
    return () => { active = false; };
  }, []);

  const statCards = [
    { label: 'Lomba Diikuti', value: dashboard.data?.total_competitions, icon: ClipboardList },
    { label: 'Tim Aktif', value: dashboard.data?.active_teams, icon: Users },
    { label: 'Prestasi Terverifikasi', value: dashboard.data?.verified_achievements, icon: Award }
  ];

  return (
    <div className="space-y-7">
      <div>
        <p className="text-sm font-semibold text-indigo-600">Ringkasan mahasiswa</p>
        <h1 className="mt-1 text-2xl font-bold text-slate-900 md:text-3xl">Selamat datang, {user?.name}</h1>
        <p className="mt-2 text-slate-600">Pantau kompetisi, tim, dan pencapaian Anda di {APP_NAME}.</p>
      </div>
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3" aria-label="Statistik mahasiswa">
        {statCards.map(({ label, value, icon: Icon }) => (
          <Card key={label} className="flex items-center gap-4">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600"><Icon size={21} /></span>
            <div>
              <p className="text-sm text-slate-500">{label}</p>
              {dashboard.isPending
                ? <div className="mt-2 h-7 w-12 animate-pulse rounded bg-slate-200" />
                : <p className="mt-1 text-2xl font-bold text-slate-900">{value ?? '—'}</p>}
            </div>
          </Card>
        ))}
      </section>
      {dashboard.isError && <p role="alert" className="rounded-lg bg-rose-50 p-3 text-sm text-rose-700">Statistik mahasiswa gagal dimuat. Muat ulang halaman untuk mencoba kembali.</p>}
      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <div className="flex items-center gap-3"><span className="rounded-lg bg-indigo-50 p-2 text-indigo-600"><Compass size={20} /></span><h2 className="text-lg font-bold">Jelajahi Kompetisi</h2></div>
          <p className="mt-3 text-sm text-slate-600">Jelajahi kompetisi yang sesuai dengan minat dan program studi Anda.</p>
          <Link className="mt-5 inline-flex rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700" to="/competitions">Jelajahi Kompetisi</Link>
        </Card>
        <Card>
          <h2 className="text-lg font-bold">Akun Anda</h2>
          <dl className="mt-4 grid grid-cols-2 gap-4 text-sm">
            <div><dt className="text-slate-500">NIM</dt><dd className="mt-1 font-medium">{student?.nim || 'Belum diisi'}</dd></div>
            <div><dt className="text-slate-500">Program studi</dt><dd className="mt-1 font-medium">{student?.program_studi || 'Belum diisi'}</dd></div>
            <div><dt className="text-slate-500">Angkatan</dt><dd className="mt-1 font-medium">{student?.angkatan || 'Belum diisi'}</dd></div>
            <div><dt className="text-slate-500">Peran</dt><dd className="mt-1"><Badge role={user?.role} /></dd></div>
          </dl>
        </Card>
      </div>
      <Card>
        <div className="flex items-center gap-3"><CalendarClock size={20} className="text-indigo-600" /><h2 className="text-lg font-bold">Deadline Terdekat</h2></div>
        {dashboard.isPending ? (
          <div className="mt-4 h-12 animate-pulse rounded bg-slate-100" />
        ) : dashboard.data?.upcoming_deadline ? (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="font-semibold text-slate-800">{dashboard.data.upcoming_deadline.competition_name}</p>
              <p className="text-sm capitalize text-slate-500">{dashboard.data.upcoming_deadline.type === 'registration' ? 'Pendaftaran' : 'Pengumpulan karya'}</p>
            </div>
            <p className="text-sm font-semibold text-indigo-700">{formatDate(dashboard.data.upcoming_deadline.deadline, { dateStyle: 'medium', timeStyle: 'short' })}</p>
          </div>
        ) : (
          <p className="mt-3 text-sm text-slate-500">{dashboard.isError ? 'Deadline belum dapat dimuat.' : 'Belum ada deadline mendatang.'}</p>
        )}
      </Card>
      <Card>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div><h2 className="text-lg font-bold">Status Akses</h2><p className="mt-1 text-sm text-slate-600">Endpoint khusus mahasiswa untuk demonstrasi RBAC.</p></div>
          <Badge variant={pingMessage.includes('gagal') ? 'warning' : 'success'}>{pingMessage}</Badge>
        </div>
        <p className="mt-3 text-xs text-slate-500">GET /api/auth/ping/mahasiswa</p>
      </Card>
    </div>
  );
}

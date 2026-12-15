import Card from '../../components/ui/Card';
import Spinner from '../../components/ui/Spinner';
import { useMyRegistrations } from '../../hooks/useRegistrations';
import { formatDate } from '../../utils/formatDate';
import { formatStatus } from '../../utils/formatStatus';

const registrationStatusLabels = {
  draft: 'Draf',
  registered: 'Terdaftar',
  confirmed: 'Dikonfirmasi',
  participating: 'Sedang berlangsung',
  completed: 'Selesai'
};

export default function StudentRegistrationsPage() {
  const registrationsQuery = useMyRegistrations();

  if (registrationsQuery.isPending) return <Spinner label="Memuat pendaftaran..." />;

  if (registrationsQuery.isError) {
    return (
      <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
        Daftar pendaftaran gagal dimuat. Silakan coba beberapa saat lagi.
      </p>
    );
  }

  const registrations = registrationsQuery.data;

  return (
    <div className="space-y-6">
      <header>
        <p className="text-sm font-semibold text-indigo-600">Pendaftaran</p>
        <h1 className="mt-1 text-2xl font-bold text-slate-900">Lomba Saya</h1>
        <p className="mt-2 text-sm text-slate-600">Pantau kompetisi yang telah Anda daftarkan.</p>
      </header>
      {registrations.length === 0 ? (
        <Card className="py-12 text-center">
          <p className="text-lg font-semibold text-slate-800">Belum ada pendaftaran</p>
          <p className="mt-2 text-sm text-slate-500">Kompetisi yang Anda ikuti akan tampil di sini.</p>
        </Card>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
          <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th scope="col" className="px-4 py-3">Judul Lomba</th>
                <th scope="col" className="px-4 py-3">Tanggal Daftar</th>
                <th scope="col" className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {registrations.map((registration) => (
                <tr key={registration.id}>
                  <td className="px-4 py-4">
                    <p className="font-semibold text-slate-900">{registration.competition?.name || 'Kompetisi'}</p>
                    <p className="mt-1 text-xs capitalize text-slate-500">{registration.participation_type === 'individual' ? 'Individu' : 'Tim'}</p>
                  </td>
                  <td className="whitespace-nowrap px-4 py-4 text-slate-600">
                    {formatDate(registration.registered_at, { dateStyle: 'medium', timeStyle: 'short' })}
                  </td>
                  <td className="px-4 py-4">
                    <span className="inline-flex rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
                      {registrationStatusLabels[registration.status] || formatStatus(registration.status)}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

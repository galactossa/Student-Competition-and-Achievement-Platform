import { useAdminRegistrations, useUpdateRegistrationStatus } from '../../hooks/useRegistrations';
import Spinner from '../../components/ui/Spinner';
import { formatDate } from '../../utils/formatDate';
import { formatStatus } from '../../utils/formatStatus';

const statusLabels = {
  draft: 'Draf',
  registered: 'Terdaftar',
  confirmed: 'Dikonfirmasi',
  participating: 'Sedang berlangsung',
  completed: 'Selesai'
};

const editableStatuses = ['registered', 'confirmed', 'participating', 'completed'];

export default function AdminRegistrationPage() {
  const registrationsQuery = useAdminRegistrations();
  const updateStatus = useUpdateRegistrationStatus();

  function changeStatus(registrationId, status) {
    updateStatus.mutate({ id: registrationId, status });
  }

  if (registrationsQuery.isPending) return <Spinner label="Memuat data peserta..." />;

  if (registrationsQuery.isError) {
    return (
      <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
        Daftar peserta gagal dimuat. Silakan coba beberapa saat lagi.
      </p>
    );
  }

  const registrations = registrationsQuery.data;

  return (
    <div className="space-y-6">
      <header>
        <p className="text-sm font-semibold text-indigo-600">Administrasi</p>
        <h1 className="mt-1 text-2xl font-bold text-slate-900">Manajemen Peserta</h1>
        <p className="mt-2 text-sm text-slate-600">Kelola pendaftaran dan status peserta kompetisi.</p>
      </header>
      {registrations.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
          Belum ada peserta yang mendaftar.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
          <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th scope="col" className="px-4 py-3">Peserta</th>
                <th scope="col" className="px-4 py-3">Kompetisi</th>
                <th scope="col" className="px-4 py-3">Tanggal Daftar</th>
                <th scope="col" className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {registrations.map((registration) => (
                <tr key={registration.id}>
                  <td className="px-4 py-4">
                    <p className="font-semibold text-slate-900">{registration.user?.name || 'Mahasiswa'}</p>
                    <p className="mt-1 text-xs text-slate-500">
                      {[registration.user?.student?.nim, registration.user?.student?.program_studi].filter(Boolean).join(' · ') || 'Data mahasiswa tidak tersedia'}
                    </p>
                  </td>
                  <td className="px-4 py-4 font-medium text-slate-700">{registration.competition?.name || 'Kompetisi'}</td>
                  <td className="whitespace-nowrap px-4 py-4 text-slate-600">
                    {formatDate(registration.registered_at, { dateStyle: 'medium', timeStyle: 'short' })}
                  </td>
                  <td className="px-4 py-4">
                    <label className="sr-only" htmlFor={`registration-status-${registration.id}`}>
                      Status pendaftaran {registration.user?.name || registration.id}
                    </label>
                    <select
                      id={`registration-status-${registration.id}`}
                      value={registration.status}
                      disabled={updateStatus.isPending || !editableStatuses.includes(registration.status)}
                      onChange={(event) => changeStatus(registration.id, event.target.value)}
                      className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100 disabled:bg-slate-100"
                    >
                      {!editableStatuses.includes(registration.status) && (
                        <option value={registration.status}>{statusLabels[registration.status] || formatStatus(registration.status)}</option>
                      )}
                      {editableStatuses.map((status) => (
                        <option key={status} value={status}>{statusLabels[status]}</option>
                      ))}
                    </select>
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

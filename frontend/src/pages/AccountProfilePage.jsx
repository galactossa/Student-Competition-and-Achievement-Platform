import Card from '../components/ui/Card';
import useAuth from '../hooks/useAuth';
import ProfileEditForm from '../components/profile/ProfileEditForm';

const roleLabels = {
  super_admin: 'Super Admin',
  admin_pka: 'Admin PKA',
  verifier: 'Verifikator',
  pimpinan: 'Pimpinan',
  prodi: 'Program Studi',
  competition_organizer: 'Penyelenggara Kompetisi'
};

export default function AccountProfilePage() {
  const { user } = useAuth();
  const roleLabel = roleLabels[user?.role] || 'Pengguna';

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <header>
        <p className="text-sm font-semibold text-indigo-600">{roleLabel}</p>
        <h1 className="mt-1 text-2xl font-bold text-slate-900">Profil Saya</h1>
      </header>
      <Card>
        <dl className="grid gap-4 sm:grid-cols-2">
          <div><dt className="text-sm text-slate-500">Email</dt><dd className="mt-1 font-semibold text-slate-900">{user?.email}</dd></div>
          <div><dt className="text-sm text-slate-500">Peran</dt><dd className="mt-1 font-semibold text-slate-900">{roleLabel}</dd></div>
        </dl>
        <p className="mt-4 text-sm text-slate-600">Email tidak dapat diubah dari halaman ini. Lengkapi informasi pekerjaan atau unit Anda bila diperlukan.</p>
      </Card>
      <Card>
        <h2 className="mb-4 text-lg font-bold text-slate-900">Data Profil</h2>
        <ProfileEditForm initialValues={user || {}} />
      </Card>
    </div>
  );
}

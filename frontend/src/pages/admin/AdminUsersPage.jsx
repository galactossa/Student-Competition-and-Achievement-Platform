import { useState } from 'react';
import { useAdminUsers, useDeleteUser, useUpdateUserRole, useUpdateUserStatus } from '../../hooks/useAdminUsers';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import Modal from '../../components/ui/Modal';
import Spinner from '../../components/ui/Spinner';

const roles = [
  ['super_admin', 'Super Admin'],
  ['admin_pka', 'Admin PKA'],
  ['mahasiswa', 'Mahasiswa'],
  ['verifier', 'Verifikator'],
  ['pimpinan', 'Pimpinan'],
  ['prodi', 'Program Studi'],
  ['pembina', 'Pembina'],
  ['competition_organizer', 'Penyelenggara Kompetisi']
];

export default function AdminUsersPage() {
  const [search, setSearch] = useState('');
  const [role, setRole] = useState('');
  const [page, setPage] = useState(1);
  const [pendingChange, setPendingChange] = useState(null);
  const query = useAdminUsers({ q: search.trim() || undefined, role: role || undefined, page, limit: 10 });
  const updateRole = useUpdateUserRole();
  const updateStatus = useUpdateUserStatus();
  const deleteUser = useDeleteUser();

  if (query.isPending) return <Spinner label="Memuat daftar pengguna..." />;
  if (query.isError) return <p role="alert" className="rounded-xl bg-rose-50 p-4 text-sm text-rose-700">Daftar pengguna gagal dimuat.</p>;

  const { data: users, meta } = query.data;
  const changeDescription = pendingChange?.kind === 'role'
    ? `Ubah peran ${pendingChange.user.name} menjadi ${roles.find(([value]) => value === pendingChange.value)?.[1] || pendingChange.value}?`
    : `Yakin ingin ${pendingChange?.value ? 'mengaktifkan' : 'menonaktifkan'} akun ${pendingChange?.user.name}?`;

  function confirmChange() {
    if (!pendingChange) return;
    if (pendingChange.kind === 'role') {
      updateRole.mutate({ id: pendingChange.user.id, role: pendingChange.value });
    } else {
      updateStatus.mutate({ id: pendingChange.user.id, is_active: pendingChange.value });
    }
    setPendingChange(null);
  }

  return (
    <>
    <div className="space-y-6">
      <header>
        <p className="text-sm font-semibold text-indigo-600">Super Admin</p>
        <h1 className="mt-1 text-2xl font-bold text-slate-900">Manajemen Pengguna</h1>
        <p className="mt-2 text-sm text-slate-600">Cari akun, kelola peran dan status, atau hapus akun yang tidak diperlukan.</p>
      </header>

      <Card className="grid gap-4 sm:grid-cols-2">
        <label className="text-sm font-medium text-slate-700">
          Cari nama atau email
          <input
            type="search"
            value={search}
            onChange={(event) => { setSearch(event.target.value); setPage(1); }}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
            placeholder="Masukkan nama atau email"
          />
        </label>
        <label className="text-sm font-medium text-slate-700">
          Filter peran
          <select value={role} onChange={(event) => { setRole(event.target.value); setPage(1); }} className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2">
            <option value="">Semua peran</option>
            {roles.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </label>
      </Card>

      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
        <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
            <tr>
              <th className="px-4 py-3">Nama</th><th className="px-4 py-3">Email</th>
              <th className="px-4 py-3">Peran</th><th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Tanggal Daftar</th><th className="px-4 py-3 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {users.length === 0 ? (
              <tr><td className="px-4 py-8 text-center text-slate-500" colSpan="6">Pengguna tidak ditemukan.</td></tr>
            ) : users.map((user) => (
              <tr key={user.id}>
                <td className="px-4 py-3 font-semibold text-slate-800">{user.name}</td>
                <td className="px-4 py-3 text-slate-600">{user.email}</td>
                <td className="px-4 py-3">
                  <select
                    aria-label={`Peran ${user.name}`}
                    value={user.role}
                    disabled={updateRole.isPending}
                    onChange={(event) => setPendingChange({ kind: 'role', user, value: event.target.value })}
                    className="rounded border border-slate-300 bg-white px-2 py-1"
                  >
                    {roles.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                  </select>
                </td>
                <td className="px-4 py-3">
                  <button
                    type="button"
                    aria-label={`${user.is_active ? 'Nonaktifkan' : 'Aktifkan'} ${user.name}`}
                    onClick={() => setPendingChange({ kind: 'status', user, value: !user.is_active })}
                    className={`rounded-full px-3 py-1 text-xs font-semibold ${user.is_active ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-700'}`}
                  >
                    {user.is_active ? 'Aktif' : 'Nonaktif'}
                  </button>
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-slate-600">{user.created_at ? new Date(user.created_at).toLocaleDateString('id-ID') : '—'}</td>
                <td className="px-4 py-3 text-right">
                  <Button
                    type="button"
                    size="sm"
                    variant="danger"
                    loading={deleteUser.isPending}
                    onClick={() => {
                      if (window.confirm(`Hapus akun ${user.name} (${user.email})? Tindakan ini tidak dapat dibatalkan.`)) {
                        deleteUser.mutate(user.id);
                      }
                    }}
                  >
                    Hapus
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {meta.totalPages > 1 && (
        <nav aria-label="Halaman daftar pengguna" className="flex items-center justify-center gap-4">
          <Button type="button" variant="secondary" disabled={page <= 1 || query.isFetching} onClick={() => setPage((current) => current - 1)}>Sebelumnya</Button>
          <span className="text-sm text-slate-600">Halaman {meta.page} dari {meta.totalPages}</span>
          <Button type="button" variant="secondary" disabled={page >= meta.totalPages || query.isFetching} onClick={() => setPage((current) => current + 1)}>Berikutnya</Button>
        </nav>
      )}
    </div>
    <Modal open={Boolean(pendingChange)} onClose={() => setPendingChange(null)} title={pendingChange?.kind === 'role' ? 'Konfirmasi perubahan peran' : 'Konfirmasi status akun'}>
      <p className="text-sm text-slate-600">{changeDescription}</p>
      <div className="mt-6 flex justify-end gap-2">
        <Button type="button" variant="secondary" onClick={() => setPendingChange(null)}>Batal</Button>
        <Button type="button" onClick={confirmChange} loading={updateRole.isPending || updateStatus.isPending}>Konfirmasi</Button>
      </div>
    </Modal>
    </>
  );
}

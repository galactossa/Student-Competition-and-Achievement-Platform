import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { auditLogApi } from '../../api/auditLogApi';
import Card from '../../components/ui/Card';
import Input from '../../components/ui/Input';
import Pagination from '../../components/ui/Pagination';
import Spinner from '../../components/ui/Spinner';

const initialFilters = { user_id: '', action: '', model: '', from: '', to: '' };

export default function AuditLogsPage() {
  const [form, setForm] = useState(initialFilters);
  const [filters, setFilters] = useState(initialFilters);
  const [page, setPage] = useState(1);
  const query = useQuery({
    queryKey: ['auditLogs', filters, page],
    queryFn: async () => (await auditLogApi.list({ ...filters, page, limit: 20 })).data.data
  });

  function update(event) {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  }

  function applyFilters(event) {
    event.preventDefault();
    setPage(1);
    setFilters(Object.fromEntries(Object.entries(form).map(([key, value]) => [key, value.trim()])));
  }

  if (query.isPending) return <Spinner label="Memuat log audit..." />;
  if (query.isError) return <p role="alert" className="rounded-xl bg-rose-50 p-4 text-sm text-rose-700">Log audit gagal dimuat. Silakan coba kembali.</p>;
  const { items, meta } = query.data;

  return (
    <div className="space-y-6">
      <header><p className="text-sm font-semibold text-indigo-600">Administrasi</p><h1 className="mt-1 text-2xl font-bold text-slate-900">Log Audit</h1></header>
      <Card>
        <form className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5" onSubmit={applyFilters}>
          <Input label="ID pengguna" name="user_id" inputMode="numeric" value={form.user_id} onChange={update} />
          <label className="text-sm font-medium text-slate-700">Tindakan<input name="action" value={form.action} onChange={update} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2" /></label>
          <label className="text-sm font-medium text-slate-700">Jenis data<input name="model" value={form.model} onChange={update} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2" /></label>
          <Input label="Dari tanggal" type="date" name="from" value={form.from} onChange={update} />
          <Input label="Sampai tanggal" type="date" name="to" value={form.to} onChange={update} />
          <div className="flex gap-2 sm:col-span-2 lg:col-span-5">
            <button type="submit" className="rounded-lg bg-indigo-700 px-4 py-2 text-sm font-semibold text-white">Terapkan Filter</button>
            <button type="button" className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700" onClick={() => { setForm(initialFilters); setFilters(initialFilters); setPage(1); }}>Hapus Filter</button>
          </div>
        </form>
      </Card>
      <Card>
        {items.length ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[48rem] text-left text-sm">
              <thead><tr className="border-b border-slate-200 text-slate-500"><th className="py-3 pr-4">Waktu</th><th className="py-3 pr-4">Pengguna</th><th className="py-3 pr-4">Tindakan</th><th className="py-3 pr-4">Jenis Data</th><th className="py-3 pr-4">ID Data</th><th className="py-3">Alamat IP</th></tr></thead>
              <tbody>{items.map((entry) => (
                <tr key={entry.id} className="border-b border-slate-100">
                  <td className="py-3 pr-4">{new Date(entry.created_at).toLocaleString('id-ID')}</td>
                  <td className="py-3 pr-4">{entry.user?.name || 'Pengguna dihapus'}{entry.user?.email ? <span className="block text-xs text-slate-500">{entry.user.email}</span> : null}</td>
                  <td className="py-3 pr-4">{entry.action}</td><td className="py-3 pr-4">{entry.model_type || '—'}</td><td className="py-3 pr-4">{entry.model_id || '—'}</td><td className="py-3">{entry.ip_address || '—'}</td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        ) : <p className="py-8 text-center text-sm text-slate-500">Belum ada aktivitas yang cocok dengan filter.</p>}
        <div className="mt-4"><Pagination page={meta.page} totalPages={meta.totalPages} total={meta.total} limit={meta.limit} onChange={setPage} disabled={query.isFetching} /></div>
      </Card>
    </div>
  );
}

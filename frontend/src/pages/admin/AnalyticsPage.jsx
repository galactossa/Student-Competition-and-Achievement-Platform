import { useQuery } from '@tanstack/react-query';
import { analyticsApi } from '../../api/analyticsApi';
import Card from '../../components/ui/Card';
import Spinner from '../../components/ui/Spinner';

function BarPanel({ title, rows, labelKey }) {
  const maximum = Math.max(1, ...rows.map((row) => row.total));
  return (
    <Card>
      <h2 className="mb-4 text-lg font-bold text-slate-900">{title}</h2>
      {rows.length ? (
        <div className="space-y-3">
          {rows.map((row) => (
            <div key={row[labelKey]}>
              <div className="mb-1 flex justify-between gap-3 text-sm">
                <span className="truncate text-slate-700">{row[labelKey]}</span>
                <span className="font-semibold text-slate-900">{row.total}</span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                <div className="h-full rounded-full bg-indigo-600" style={{ width: `${Math.max(4, row.total / maximum * 100)}%` }} />
              </div>
            </div>
          ))}
        </div>
      ) : <p className="text-sm text-slate-500">Belum ada data untuk ditampilkan.</p>}
    </Card>
  );
}

export default function AnalyticsPage() {
  const query = useQuery({
    queryKey: ['analytics'],
    queryFn: async () => (await analyticsApi.getOverview()).data.data
  });

  if (query.isPending) return <Spinner label="Memuat analitik..." />;
  if (query.isError) return <p role="alert" className="rounded-xl bg-rose-50 p-4 text-sm text-rose-700">Data analitik gagal dimuat. Silakan coba kembali.</p>;
  const data = query.data;

  return (
    <div className="space-y-6">
      <header>
        <p className="text-sm font-semibold text-indigo-600">Ringkasan Institusi</p>
        <h1 className="mt-1 text-2xl font-bold text-slate-900">Analitik Prestasi</h1>
      </header>
      <section className="grid gap-4 sm:grid-cols-3">
        <Card><p className="text-sm text-slate-500">Prestasi terverifikasi</p><p className="mt-2 text-3xl font-bold">{data.totals.verified_achievements}</p></Card>
        <Card><p className="text-sm text-slate-500">Mahasiswa berprestasi</p><p className="mt-2 text-3xl font-bold">{data.totals.student_count}</p></Card>
        <Card><p className="text-sm text-slate-500">Total poin SKKM</p><p className="mt-2 text-3xl font-bold">{data.totals.total_skkm_points}</p></Card>
      </section>
      <section className="grid gap-4 lg:grid-cols-2">
        <BarPanel title="Prestasi per Tahun" rows={data.by_year} labelKey="year" />
        <BarPanel title="Prestasi per Program Studi" rows={data.by_program} labelKey="program_studi" />
        <BarPanel title="Prestasi per Kategori" rows={data.by_category} labelKey="category" />
        <BarPanel title="Prestasi per Tingkat" rows={data.by_level} labelKey="level" />
      </section>
      <Card>
        <h2 className="mb-4 text-lg font-bold text-slate-900">Peringkat Mahasiswa berdasarkan Poin SKKM</h2>
        {data.student_ranking.length ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[36rem] text-left text-sm">
              <thead><tr className="border-b border-slate-200 text-slate-500"><th className="py-3 pr-4">Peringkat</th><th className="py-3 pr-4">Mahasiswa</th><th className="py-3 pr-4">Program Studi</th><th className="py-3 pr-4">Prestasi</th><th className="py-3">Poin SKKM</th></tr></thead>
              <tbody>{data.student_ranking.map((student, index) => (
                <tr key={student.user_id} className="border-b border-slate-100">
                  <td className="py-3 pr-4 font-semibold">{index + 1}</td><td className="py-3 pr-4">{student.name}</td><td className="py-3 pr-4">{student.program_studi}</td><td className="py-3 pr-4">{student.verified_achievements}</td><td className="py-3 font-semibold">{student.skkm_points}</td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        ) : <p className="text-sm text-slate-500">Belum ada prestasi terverifikasi.</p>}
      </Card>
    </div>
  );
}

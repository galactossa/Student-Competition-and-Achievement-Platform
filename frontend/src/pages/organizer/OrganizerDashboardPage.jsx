import { Link } from 'react-router-dom';
import { FolderKanban, Plus } from 'lucide-react';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import useAuth from '../../hooks/useAuth';

export default function OrganizerDashboardPage() {
  const { user } = useAuth();
  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <header>
        <p className="text-sm font-semibold text-indigo-600">Penyelenggara Kompetisi</p>
        <h1 className="mt-1 text-2xl font-bold text-slate-900">Selamat datang, {user?.name}</h1>
        <p className="mt-2 text-sm text-slate-600">Kelola kompetisi yang Anda buat. Data kompetisi hanya dapat dilihat dan diubah oleh pemiliknya.</p>
      </header>
      <div className="grid gap-4 sm:grid-cols-2">
        <Card className="space-y-4">
          <FolderKanban className="text-indigo-600" size={26} />
          <div><h2 className="font-bold text-slate-900">Kompetisi Saya</h2><p className="mt-1 text-sm text-slate-600">Lihat dan kelola kompetisi yang Anda buat.</p></div>
          <Link to="/organizer/competitions"><Button type="button" variant="secondary">Buka Daftar Kompetisi</Button></Link>
        </Card>
        <Card className="space-y-4">
          <Plus className="text-indigo-600" size={26} />
          <div><h2 className="font-bold text-slate-900">Buat Kompetisi</h2><p className="mt-1 text-sm text-slate-600">Tambahkan kompetisi baru ke platform.</p></div>
          <Link to="/organizer/competitions/create"><Button type="button">Tambah Kompetisi</Button></Link>
        </Card>
      </div>
    </div>
  );
}

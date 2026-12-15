import { useState } from 'react';
import { BarChart3, ClipboardCheck, FileCheck2, FolderKanban, Image as ImageIcon, LayoutDashboard, ScrollText, Tags, UserCheck, Users, UserRoundCog, UserRoundSearch } from 'lucide-react';
import { Outlet } from 'react-router-dom';
import useAuth from '../../hooks/useAuth';
import Navbar from './Navbar';
import Sidebar from './Sidebar';

const fullItems = [
  { label: 'Dashboard', to: '/admin/dashboard', icon: LayoutDashboard },
  { label: 'Kompetisi', to: '/admin/competitions', icon: FolderKanban },
  { label: 'Kategori', to: '/admin/categories', icon: Tags },
  { label: 'Kelola Galeri', to: '/admin/gallery', icon: ImageIcon },
  { label: 'Manajemen Peserta', to: '/admin/registrations', icon: UserCheck },
  { label: 'Persetujuan Tim', to: '/admin/teams', icon: Users },
  { label: 'Penugasan Mentor', to: '/admin/mentors', icon: UserRoundCog },
  { label: 'Tim Bimbingan', to: '/admin/mentor/teams', icon: UserRoundCog },
  { label: 'Pengumpulan', to: '/admin/submissions', icon: ClipboardCheck },
  { label: 'Verifikasi Prestasi', to: '/admin/achievements', icon: FileCheck2 },
  { label: 'Manajemen Pengguna', to: '/admin/users', icon: UserRoundSearch, superAdminOnly: true },
  { label: 'Analitik', to: '/admin/analytics', icon: BarChart3 },
  { label: 'Log Audit', to: '/admin/audit-logs', icon: ScrollText }
];
const readOnlyItems = [
  { label: 'Dashboard', to: '/admin/dashboard', icon: LayoutDashboard },
  { label: 'Analitik', to: '/admin/analytics', icon: BarChart3 }
];
const verifierItems = [
  { label: 'Dashboard', to: '/admin/dashboard', icon: LayoutDashboard },
  { label: 'Tim Bimbingan', to: '/admin/mentor/teams', icon: UserRoundCog },
  { label: 'Verifikasi Prestasi', to: '/admin/achievements', icon: FileCheck2 },
  { label: 'Analitik', to: '/admin/analytics', icon: BarChart3 }
];

export default function AdminLayout() {
  const [menuOpen, setMenuOpen] = useState(false);
  const { user } = useAuth();
  const isReadOnly = !['admin_pka', 'super_admin'].includes(user?.role);
  const roleItems = user?.role === 'verifier'
    ? verifierItems
    : isReadOnly ? readOnlyItems : fullItems;
  const items = roleItems.filter((item) => !item.superAdminOnly || user?.role === 'super_admin');
  return (
    <div className="min-h-screen bg-slate-50">
      <Sidebar items={items} open={menuOpen} onClose={() => setMenuOpen(false)} title="Administrasi" />
      <div className="md:pl-64">
        <Navbar onMenuClick={() => setMenuOpen(true)} />
        <main className="mx-auto max-w-7xl p-4 md:p-8"><Outlet /></main>
      </div>
    </div>
  );
}

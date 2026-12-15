import { useState } from 'react';
import { FolderKanban, LayoutDashboard, Plus, UserRound } from 'lucide-react';
import { Outlet } from 'react-router-dom';
import Navbar from './Navbar';
import Sidebar from './Sidebar';

const items = [
  { label: 'Dashboard', to: '/organizer/dashboard', icon: LayoutDashboard },
  { label: 'Kompetisi Saya', to: '/organizer/competitions', icon: FolderKanban },
  { label: 'Tambah Kompetisi', to: '/organizer/competitions/create', icon: Plus },
  { label: 'Profil', to: '/organizer/profile', icon: UserRound }
];

export default function OrganizerLayout() {
  const [menuOpen, setMenuOpen] = useState(false);
  return (
    <div className="min-h-screen bg-slate-50">
      <Sidebar items={items} open={menuOpen} onClose={() => setMenuOpen(false)} title="Penyelenggara" />
      <div className="md:pl-64">
        <Navbar onMenuClick={() => setMenuOpen(true)} />
        <main className="mx-auto max-w-7xl p-4 md:p-8"><Outlet /></main>
      </div>
    </div>
  );
}

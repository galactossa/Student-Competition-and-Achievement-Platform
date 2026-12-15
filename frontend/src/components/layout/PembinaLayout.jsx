import { useState } from 'react';
import { LayoutDashboard, Users, UserRound } from 'lucide-react';
import { Outlet } from 'react-router-dom';
import Navbar from './Navbar';
import Sidebar from './Sidebar';

const items = [
  { label: 'Dashboard', to: '/pembina/dashboard', icon: LayoutDashboard },
  { label: 'Tim Bimbingan', to: '/pembina/teams', icon: Users },
  { label: 'Profil', to: '/pembina/profile', icon: UserRound }
];

export default function PembinaLayout() {
  const [menuOpen, setMenuOpen] = useState(false);
  return (
    <div className="min-h-screen bg-slate-50">
      <Sidebar items={items} open={menuOpen} onClose={() => setMenuOpen(false)} title="Pembina" />
      <div className="md:pl-64">
        <Navbar onMenuClick={() => setMenuOpen(true)} />
        <main className="mx-auto max-w-7xl p-4 md:p-8"><Outlet /></main>
      </div>
    </div>
  );
}

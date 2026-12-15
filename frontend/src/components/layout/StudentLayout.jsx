import { useState } from 'react';
import { Award, CalendarDays, ClipboardList, Compass, LayoutDashboard, Mail, Send, UserRound, Users } from 'lucide-react';
import { Outlet } from 'react-router-dom';
import useAuth from '../../hooks/useAuth';
import Navbar from './Navbar';
import Sidebar from './Sidebar';

export default function StudentLayout() {
  const [menuOpen, setMenuOpen] = useState(false);
  const { student } = useAuth();
  const items = [
    { label: 'Dashboard', to: '/student/dashboard', icon: LayoutDashboard },
    { label: 'Edit Profil', to: '/student/profile', icon: UserRound },
    { label: 'Jelajahi Kompetisi', to: '/competitions', icon: Compass },
    { label: 'Pendaftaran Saya', to: '/student/registrations', icon: ClipboardList },
    { label: 'Tim Saya', to: '/student/teams', icon: Users },
    { label: 'Undangan Tim', to: '/student/invitations', icon: Mail },
    { label: 'Pengumpulan Saya', to: '/student/submissions', icon: Send },
    { label: 'Prestasi Saya', to: '/student/achievements', icon: Award },
    ...(student?.is_public && student.slug
      ? [{ label: 'Portofolio Publik', to: `/portfolio/${student.slug}`, icon: Award }]
      : [{ label: 'Portofolio Publik', to: '/student/profile', hint: 'Aktifkan di Edit Profil', icon: Award }]),
    { label: 'Kalender', to: '/student/calendar', icon: CalendarDays }
  ];
  return (
    <div className="min-h-screen bg-slate-50">
      <Sidebar items={items} open={menuOpen} onClose={() => setMenuOpen(false)} title="Mahasiswa" />
      <div className="md:pl-64">
        <Navbar onMenuClick={() => setMenuOpen(true)} />
        <main className="mx-auto max-w-7xl p-4 md:p-8"><Outlet /></main>
      </div>
    </div>
  );
}

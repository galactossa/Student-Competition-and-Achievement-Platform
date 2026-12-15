import { useEffect, useState } from 'react';
import { ChevronDown, LogOut, Menu, UserRound, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import useAuth from '../../hooks/useAuth';
import Badge from '../ui/Badge';
import Button from '../ui/Button';
import { APP_NAME } from '../../utils/constants';
import NotificationBell from './NotificationBell';

function dashboardPath(role) {
  if (role === 'mahasiswa') return '/student/dashboard';
  if (role === 'pembina') return '/pembina/dashboard';
  if (role === 'competition_organizer') return '/organizer/dashboard';
  return '/admin/dashboard';
}

function profilePath(role) {
  if (role === 'mahasiswa') return '/student/profile';
  if (role === 'pembina') return '/pembina/profile';
  if (role === 'competition_organizer') return '/organizer/profile';
  if (role === 'verifier') return '/verifier/profile';
  if (role === 'pimpinan') return '/pimpinan/profile';
  if (role === 'prodi') return '/prodi/profile';
  if (['admin_pka', 'super_admin'].includes(role)) return '/admin/profile';
  return null;
}

function PublicNavbar({ user, loading, transparentOnTop }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const links = [
    { label: 'Beranda', to: '/' },
    { label: 'Jelajahi Kompetisi', to: '/competitions' },
    { label: 'Prestasi', to: '/achievements' },
    { label: 'Galeri', to: '/gallery' }
  ];

  useEffect(() => {
    function updateScrollState() {
      setScrolled(window.scrollY > 12);
    }

    updateScrollState();
    window.addEventListener('scroll', updateScrollState, { passive: true });
    return () => window.removeEventListener('scroll', updateScrollState);
  }, []);

  const transparent = transparentOnTop && !scrolled;

  return (
    <header className={`fixed inset-x-0 top-0 z-50 w-full text-white transition-colors duration-300 ${transparent ? 'bg-transparent' : 'bg-[#1A233A] shadow-md'}`}>
      <div className="mx-auto flex min-h-20 w-full max-w-7xl flex-wrap items-center px-4 sm:px-6 lg:px-8">
        <div className="flex w-full items-center justify-start gap-3 md:w-1/3">
          <Link to="/" aria-label={APP_NAME} className="flex min-w-0 items-center gap-3">
            <img src="/iti-logo.png" alt="Logo ITI" className="h-8 w-auto shrink-0 object-contain" />
            <span className="min-w-0 text-sm font-bold text-white lg:text-base">{APP_NAME}</span>
          </Link>
        </div>

        <nav aria-label="Navigasi publik" className="hidden w-1/3 items-center justify-center gap-1 md:flex lg:gap-3 xl:gap-6">
          {links.map(({ label, to }) => (
            <Link key={label} to={to} className="whitespace-nowrap text-[10px] font-medium text-gray-300 transition hover:text-white lg:text-xs xl:text-sm">
              {label}
            </Link>
          ))}
        </nav>

        <div className="flex w-full items-center justify-end gap-3 md:w-1/3">
          <div className="hidden shrink-0 items-center gap-3 sm:flex">
            {!loading && (user
              ? <Link to={dashboardPath(user.role)} className="rounded-full bg-orange-500 px-4 py-2 text-sm font-semibold text-white transition hover:bg-orange-400">Dashboard</Link>
              : <>
                <Link to="/login" className="rounded-full border border-white/70 px-4 py-2 text-sm font-semibold text-white transition hover:bg-white/10">Masuk</Link>
                <Link to="/register" className="rounded-full bg-orange-500 px-4 py-2 text-sm font-semibold text-white transition hover:bg-orange-400">Daftar</Link>
              </>)}
          </div>

          <div className="flex shrink-0 items-center gap-2 sm:hidden">
            {!loading && !user && <>
              <Link to="/login" className="rounded-full border border-white/70 px-3 py-2 text-xs font-semibold text-white">Masuk</Link>
              <Link to="/register" className="rounded-full bg-orange-500 px-3 py-2 text-xs font-semibold text-white">Daftar</Link>
            </>}
            {!loading && user && <Link to={dashboardPath(user.role)} className="rounded-full bg-orange-500 px-3 py-2 text-xs font-semibold text-white">Dashboard</Link>}
            <button
              type="button"
              aria-label={menuOpen ? 'Tutup navigasi' : 'Buka navigasi'}
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen((open) => !open)}
              className="rounded-lg p-2 text-white transition hover:bg-white/10 lg:hidden"
            >
              {menuOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>

          <button
            type="button"
            aria-label={menuOpen ? 'Tutup navigasi' : 'Buka navigasi'}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((open) => !open)}
            className="hidden rounded-lg p-2 text-white transition hover:bg-white/10 max-sm:hidden lg:hidden sm:block"
          >
            {menuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>

      {menuOpen && (
        <div className="border-t border-white/15 bg-[#1A233A] px-4 py-4 shadow-xl lg:hidden">
          <nav aria-label="Navigasi publik mobile" className="mx-auto flex max-w-7xl flex-col gap-2">
            {links.map(({ label, to }) => (
              <Link key={label} to={to} onClick={() => setMenuOpen(false)} className="rounded-lg px-3 py-2 text-sm font-medium text-white/90 hover:bg-white/10">
                {label}
              </Link>
            ))}
            {!loading && (user
              ? <Link to={dashboardPath(user.role)} onClick={() => setMenuOpen(false)} className="mt-2 rounded-full bg-orange-500 px-4 py-2.5 text-center text-sm font-semibold text-white">Ke Dashboard</Link>
              : <div className="mt-2 grid grid-cols-2 gap-2">
                <Link to="/login" onClick={() => setMenuOpen(false)} className="rounded-full border border-white/70 px-4 py-2.5 text-center text-sm font-semibold text-white">Masuk</Link>
                <Link to="/register" onClick={() => setMenuOpen(false)} className="rounded-full bg-orange-500 px-4 py-2.5 text-center text-sm font-semibold text-white">Daftar</Link>
              </div>)}
          </nav>
        </div>
      )}
    </header>
  );
}

export default function Navbar({ onMenuClick, variant = 'dashboard', transparentOnTop = false }) {
  const { user, logout, loading } = useAuth();
  const [confirmLogout, setConfirmLogout] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const profile = profilePath(user?.role);

  async function handleLogout() {
    try {
      await logout();
    } catch {
      toast.error('Sesi lokal diakhiri, tetapi server tidak mengonfirmasi logout.');
    } finally {
      setConfirmLogout(false);
    }
  }

  if (variant === 'public') {
    return <PublicNavbar user={user} loading={loading} transparentOnTop={transparentOnTop} />;
  }

  return (
    <>
      <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-slate-200 bg-white/95 px-4 backdrop-blur md:px-8">
        <div className="flex min-w-0 items-center gap-3">
          <button className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 md:hidden" aria-label="Buka menu" onClick={onMenuClick}><Menu size={20} /></button>
          <span className="flex min-w-0 items-center gap-2 md:hidden">
            <img src="/iti-logo.png" alt="Logo ITI" className="h-7 w-auto shrink-0 object-contain" />
            <span className="whitespace-normal text-[10px] font-bold leading-tight text-indigo-700">{APP_NAME}</span>
          </span>
        </div>
        <div className="flex items-center gap-3">
          <NotificationBell />
          <div className="relative">
            <button
              aria-expanded={profileMenuOpen}
              aria-label="Menu akun"
              className="flex items-center gap-2 rounded-lg p-1.5 text-left hover:bg-slate-50"
              onClick={() => setProfileMenuOpen((open) => !open)}
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-indigo-100 text-sm font-bold text-indigo-700">{user?.name?.slice(0, 1).toUpperCase()}</span>
              <span className="hidden text-right sm:block">
                <span className="block text-sm font-semibold text-slate-800">{user?.name}</span>
                <Badge role={user?.role} />
              </span>
              <ChevronDown className="hidden text-slate-500 sm:block" size={16} />
            </button>
            {profileMenuOpen && (
              <div className="absolute right-0 top-full z-30 mt-2 w-52 rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg">
                {profile && <Link to={profile} onClick={() => setProfileMenuOpen(false)} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-slate-700 hover:bg-slate-50"><UserRound size={16} /> Profil</Link>}
                <button className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-rose-700 hover:bg-rose-50" onClick={() => { setProfileMenuOpen(false); setConfirmLogout(true); }}><LogOut size={16} /> Keluar</button>
              </div>
            )}
          </div>
        </div>
      </header>
      {confirmLogout && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4" role="presentation">
          <section aria-labelledby="logout-title" aria-modal="true" className="w-full max-w-sm rounded-xl bg-white p-6 shadow-xl" role="dialog">
            <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-rose-50 text-rose-600"><UserRound size={20} /></div>
            <h2 id="logout-title" className="text-lg font-bold">Keluar dari {APP_NAME}?</h2>
            <p className="mt-2 text-sm text-slate-600">Sesi Anda akan diakhiri.</p>
            <div className="mt-6 flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setConfirmLogout(false)}>Batal</Button>
              <Button variant="danger" onClick={handleLogout}>Ya, keluar</Button>
            </div>
          </section>
        </div>
      )}
    </>
  );
}

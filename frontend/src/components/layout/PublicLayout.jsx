import { useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Navbar from './Navbar';
import Footer from './Footer';

export default function PublicLayout() {
  const location = useLocation();
  const competitionPage = location.pathname === '/competitions' || location.pathname.startsWith('/competitions/');
  const achievementPage = location.pathname === '/achievements' || location.pathname.startsWith('/achievements/');
  const hasHero = location.pathname === '/' || location.pathname === '/gallery' || competitionPage || achievementPage;

  useEffect(() => {
    if (!location.hash) return;
    window.requestAnimationFrame(() => {
      document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior: 'smooth' });
    });
  }, [location.hash, location.pathname]);

  return (
    <div className="min-h-screen bg-gray-50 text-slate-900">
      <Navbar variant="public" transparentOnTop={hasHero} />

      <main className={`min-h-[calc(100vh-9rem)] ${hasHero ? '' : 'pt-20'}`}>
        <Outlet />
      </main>

      <Footer />
    </div>
  );
}

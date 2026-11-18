import { Link } from 'react-router-dom';
import { APP_NAME } from '../../utils/constants';

const quickLinks = [
  { label: 'Home', to: '/' },
  { label: 'Explore Competitions', to: '/competitions' },
  { label: 'Achievements', to: '/achievements' }
];

export default function Footer() {
  return (
    <footer className="bg-[#111827] text-slate-300">
      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-10 px-4 py-12 sm:px-6 md:grid-cols-3 lg:px-8 lg:py-14">
        <section>
          <Link to="/" className="text-lg font-bold leading-snug text-white hover:text-orange-300">
            {APP_NAME}
          </Link>
          <p className="mt-4 max-w-sm text-sm leading-6 text-slate-400">
            Temukan kesempatan kompetisi, kelola perjalanan prestasi, dan bangun portofolio mahasiswa dalam satu platform.
          </p>
        </section>

        <nav aria-label="Tautan cepat">
          <h2 className="text-sm font-bold uppercase tracking-wider text-white">Tautan Cepat</h2>
          <ul className="mt-4 space-y-3 text-sm">
            {quickLinks.map(({ label, to }) => (
              <li key={label}>
                <Link to={to} className="transition hover:text-orange-300">{label}</Link>
              </li>
            ))}
          </ul>
        </nav>

        <section>
          <h2 className="text-sm font-bold uppercase tracking-wider text-white">Hubungi Kami</h2>
          <p className="mt-4 text-sm leading-6 text-slate-400">
            Untuk informasi dan bantuan seputar kompetisi maupun prestasi, silakan hubungi pengelola di kampus.
          </p>
        </section>
      </div>

      <div className="border-t border-white/10 px-4 py-5 text-center text-sm text-slate-400 sm:px-6 lg:px-8">
        © {new Date().getFullYear()} {APP_NAME}. All rights reserved.
      </div>
    </footer>
  );
}

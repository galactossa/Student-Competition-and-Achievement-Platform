import { Link } from 'react-router-dom';
import { AtSign, Camera, CirclePlay, UsersRound } from 'lucide-react';

const quickLinks = [
  { label: 'Beranda', to: '/' },
  { label: 'Jelajahi Kompetisi', to: '/competitions' },
  { label: 'Prestasi', to: '/achievements' },
  { label: 'Galeri', to: '/gallery' }
];

const socialLinks = [
  { label: 'Instagram', username: '@institutteknologiindonesia', href: 'https://www.instagram.com/institutteknologiindonesia/?hl=en', Icon: Camera },
  { label: 'YouTube', username: 'Institut Teknologi Indonesia', href: 'https://www.youtube.com/channel/UC18TQsvYOiraNeWLvx1AIcg', Icon: CirclePlay },
  { label: 'Facebook', username: 'Institut Teknologi Indonesia', href: 'https://www.facebook.com/iti.1984/', Icon: UsersRound },
  { label: 'Twitter', username: '@KampusITI', href: 'https://twitter.com/KampusITI', Icon: AtSign }
];

export default function Footer() {
  return (
    <footer className="bg-[#111827] text-slate-300">
      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-10 px-4 py-12 sm:px-6 md:grid-cols-3 lg:px-8 lg:py-14">
        <nav aria-label="Tautan cepat">
          <h2 className="text-sm font-bold uppercase tracking-wider text-white">Menu</h2>
          <ul className="mt-4 space-y-3 text-sm">
            {quickLinks.map(({ label, to }) => (
              <li key={label}>
                <Link to={to} className="transition hover:text-orange-300">{label}</Link>
              </li>
            ))}
          </ul>
        </nav>

        <section>
          <h2 className="text-sm font-bold uppercase tracking-wider text-white">Ikuti Kami</h2>
          <ul className="mt-4 space-y-3 text-sm">
            {socialLinks.map(({ label, username, href, Icon }) => (
              <li key={label}>
                <a href={href} target="_blank" rel="noreferrer" className="inline-flex items-center gap-3 transition hover:text-orange-300">
                  <Icon size={18} aria-hidden="true" />
                  <span><span className="font-medium text-white">{label}</span><span className="ml-2 text-slate-400">{username}</span></span>
                </a>
              </li>
            ))}
          </ul>
        </section>

        <section>
          <h2 className="text-sm font-bold uppercase tracking-wider text-white">Kontak</h2>
          <address className="mt-4 space-y-3 text-sm not-italic leading-6 text-slate-400">
            <p>Institut Teknologi Indonesia<br />Jl. Raya Puspiptek Serpong<br />Tangerang Selatan, Banten 15314</p>
            <p><a className="hover:text-orange-300" href="mailto:ppmb@iti.ac.id">ppmb@iti.ac.id</a></p>
            <p><a className="hover:text-orange-300" href="tel:+6281360090013">+62 813-6009-0013</a></p>
          </address>
        </section>
      </div>

      <div className="border-t border-white/10 px-4 py-5 text-center text-sm text-slate-400 sm:px-6 lg:px-8">
        © 2026 Institut Teknologi Indonesia. Hak cipta dilindungi.
      </div>
    </footer>
  );
}

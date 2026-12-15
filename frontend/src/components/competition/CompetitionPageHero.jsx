import { Link } from 'react-router-dom';
import { APP_NAME } from '../../utils/constants';

export default function CompetitionPageHero({ title, breadcrumb = false, description }) {
  const breadcrumbItems = Array.isArray(breadcrumb)
    ? breadcrumb
    : breadcrumb
      ? [
        { label: 'Beranda', to: '/' },
        { label: 'Jelajahi Kompetisi', to: '/competitions' },
        { label: title }
      ]
      : [];

  return (
    <section
      className="relative isolate flex min-h-64 items-center justify-center overflow-hidden rounded-b-3xl bg-cover bg-center px-4 pb-10 pt-28 text-center text-white sm:px-6"
      style={{ backgroundImage: "url('/kampus-bg.jpg')" }}
    >
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-[#111827]/65" />
      <div className="mx-auto max-w-5xl">
        {breadcrumbItems.length > 0 && (
          <nav aria-label="Breadcrumb" className="mb-4">
            <ol className="flex flex-wrap items-center justify-center gap-2 text-xs font-medium text-white/75 sm:text-sm">
              {breadcrumbItems.map((item, index) => (
                <li key={`${item.label}-${index}`} className="flex min-w-0 items-center gap-2">
                  {index > 0 && <span aria-hidden="true">/</span>}
                  {item.to && index < breadcrumbItems.length - 1
                    ? <Link to={item.to} className="hover:text-orange-300">{item.label}</Link>
                    : <span aria-current={index === breadcrumbItems.length - 1 ? 'page' : undefined} className="max-w-[16rem] truncate text-white">{item.label}</span>}
                </li>
              ))}
            </ol>
          </nav>
        )}
        <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl md:text-5xl">{title}</h1>
        {description && <p className="mx-auto mt-3 max-w-2xl text-sm leading-6 text-white/80 sm:text-base">{description}</p>}
      </div>
      <span className="sr-only">{APP_NAME}</span>
    </section>
  );
}

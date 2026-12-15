import CompetitionPageHero from '../../components/competition/CompetitionPageHero';
import Spinner from '../../components/ui/Spinner';
import { usePublicGallery } from '../../hooks/useGallery';
import { getMediaUrl } from '../../utils/mediaUrl';

export default function GalleryPage() {
  const galleryQuery = usePublicGallery();
  return (
    <div className="min-h-screen bg-[#1A233A] pb-16">
      <CompetitionPageHero
        title="Galeri"
        description="Dokumentasi kegiatan, perjuangan, dan pencapaian mahasiswa."
      />
      <section aria-label="Galeri kegiatan lomba" className="mx-auto max-w-7xl px-4 pt-10 sm:px-6 lg:px-8">
        {galleryQuery.isPending ? <Spinner label="Memuat galeri..." /> : null}
        {galleryQuery.isError ? (
          <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
            Galeri gagal dimuat. Silakan coba beberapa saat lagi.
          </p>
        ) : null}
        {galleryQuery.isSuccess && galleryQuery.data.length === 0 ? (
          <p className="rounded-xl border border-white/15 bg-white/5 p-8 text-center text-slate-200">
            Belum ada foto dokumentasi kegiatan.
          </p>
        ) : null}
        {galleryQuery.isSuccess && galleryQuery.data.length > 0 ? (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {galleryQuery.data.map((item) => (
              <figure key={item.id} className="overflow-hidden rounded-xl bg-slate-800 shadow-lg">
                <img
                  src={getMediaUrl(item.image_url)}
                  alt={item.title}
                  loading="lazy"
                  className="aspect-[4/3] w-full object-cover transition duration-500 hover:scale-105"
                />
                <figcaption className="p-4">
                  <h2 className="font-semibold text-white">{item.title}</h2>
                  {item.competition?.name && <p className="mt-1 text-sm text-slate-300">{item.competition.name}</p>}
                </figcaption>
              </figure>
            ))}
          </div>
        ) : null}
      </section>
    </div>
  );
}

import CompetitionPageHero from '../../components/competition/CompetitionPageHero';

const galleryImages = [
  { src: 'https://images.unsplash.com/photo-1523240795612-9a054b0db644?auto=format&fit=crop&w=1200&q=85', alt: 'Mahasiswa berkegiatan bersama di kampus' },
  { src: 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=1200&q=85', alt: 'Peserta berkolaborasi dalam kegiatan' },
  { src: 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=1200&q=85', alt: 'Suasana acara dan kompetisi' },
  { src: 'https://images.unsplash.com/photo-1517486808906-6ca8b3f04846?auto=format&fit=crop&w=1200&q=85', alt: 'Mahasiswa merayakan pencapaian' },
  { src: 'https://images.unsplash.com/photo-1523580494863-6f3031224c94?auto=format&fit=crop&w=1200&q=85', alt: 'Kegiatan mahasiswa di ruang acara' },
  { src: 'https://images.unsplash.com/photo-1524178232363-1fb2b075b655?auto=format&fit=crop&w=1200&q=85', alt: 'Kegiatan belajar dan kompetisi' }
];

export default function GalleryPage() {
  return (
    <div className="min-h-screen bg-[#1A233A] pb-16">
      <CompetitionPageHero
        title="GALLERY"
        description="Building a Culture of Achievement - Dream, Plan, Fly"
      />
      <section aria-label="Galeri kegiatan lomba" className="mx-auto max-w-7xl px-4 pt-10 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {galleryImages.map(({ src, alt }, index) => (
            <figure key={src} className={`overflow-hidden rounded-xl bg-slate-800 shadow-lg ${index === 0 || index === 4 ? 'sm:row-span-2' : ''}`}>
              <img
                src={src}
                alt={alt}
                loading="lazy"
                className="h-full min-h-64 w-full object-cover transition duration-500 hover:scale-105"
              />
            </figure>
          ))}
        </div>
      </section>
    </div>
  );
}

import { useState } from 'react';
import { ImagePlus, Plus, Trash2 } from 'lucide-react';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import Spinner from '../../components/ui/Spinner';
import { useCompetitions } from '../../hooks/useCompetitions';
import { useAdminGallery, useCreateGallery, useDeleteGallery } from '../../hooks/useGallery';
import { getMediaUrl } from '../../utils/mediaUrl';

export default function AdminGalleryPage() {
  const [modalOpen, setModalOpen] = useState(false);
  const galleryQuery = useAdminGallery();
  const competitionsQuery = useCompetitions({ limit: 50 });
  const createGallery = useCreateGallery();
  const deleteGallery = useDeleteGallery();

  function submit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const formData = new FormData(form);
    const file = formData.get('image');
    if (!(file instanceof File) || !file.size) {
      form.elements.image.setCustomValidity('Pilih foto yang akan diunggah.');
      form.elements.image.reportValidity();
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      form.elements.image.setCustomValidity('Ukuran foto maksimal 2 MB.');
      form.elements.image.reportValidity();
      return;
    }
    form.elements.image.setCustomValidity('');
    createGallery.mutate(formData, {
      onSuccess: () => {
        form.reset();
        setModalOpen(false);
      }
    });
  }

  function removeGalleryItem(item) {
    if (window.confirm(`Hapus foto "${item.title}" dari galeri?`)) {
      deleteGallery.mutate(item.id);
    }
  }

  function closeModal() {
    if (!createGallery.isPending) setModalOpen(false);
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-indigo-600">Administrasi</p>
          <h1 className="mt-1 text-2xl font-bold text-slate-900">Kelola Galeri</h1>
          <p className="mt-2 text-sm text-slate-600">Unggah dan kelola dokumentasi kegiatan lomba.</p>
        </div>
        <Button onClick={() => setModalOpen(true)}><Plus size={18} /> Tambah Foto</Button>
      </header>

      {galleryQuery.isPending ? (
        <Spinner label="Memuat foto galeri..." />
      ) : galleryQuery.isError ? (
        <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          Daftar galeri gagal dimuat. Silakan coba beberapa saat lagi.
        </p>
      ) : galleryQuery.data.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
          Belum ada foto galeri. Tambahkan dokumentasi kegiatan pertama.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
          <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th scope="col" className="px-4 py-3">Foto</th>
                <th scope="col" className="px-4 py-3">Judul</th>
                <th scope="col" className="px-4 py-3">Kompetisi</th>
                <th scope="col" className="px-4 py-3">Pengunggah</th>
                <th scope="col" className="px-4 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {galleryQuery.data.map((item) => (
                <tr key={item.id}>
                  <td className="px-4 py-3">
                    <img src={getMediaUrl(item.image_url)} alt={item.title} className="h-14 w-20 rounded-lg object-cover" />
                  </td>
                  <td className="max-w-xs px-4 py-3">
                    <p className="font-semibold text-slate-900">{item.title}</p>
                    {item.description && <p className="mt-1 line-clamp-2 text-xs text-slate-500">{item.description}</p>}
                  </td>
                  <td className="px-4 py-3 text-slate-600">{item.competition?.name || '—'}</td>
                  <td className="px-4 py-3 text-slate-600">{item.uploader?.name || '—'}</td>
                  <td className="px-4 py-3 text-right">
                    <Button
                      type="button"
                      variant="danger"
                      size="sm"
                      disabled={deleteGallery.isPending}
                      aria-label={`Hapus ${item.title}`}
                      onClick={() => removeGalleryItem(item)}
                    >
                      <Trash2 size={16} /> Hapus
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={modalOpen} onClose={closeModal} title="Tambah Foto Baru">
        <form className="space-y-4" onSubmit={submit}>
          <label className="block text-sm font-medium text-slate-700">
            Judul foto
            <input name="title" type="text" maxLength="200" required className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100" />
          </label>
          <label className="block text-sm font-medium text-slate-700">
            Kompetisi (opsional)
            <select name="competition_id" defaultValue="" disabled={competitionsQuery.isPending} className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100">
              <option value="">Tanpa kompetisi</option>
              {competitionsQuery.data?.data?.map((competition) => (
                <option key={competition.id} value={competition.id}>{competition.name}</option>
              ))}
            </select>
            {competitionsQuery.isError && <span role="alert" className="mt-1 block text-xs text-rose-600">Daftar kompetisi gagal dimuat.</span>}
          </label>
          <label className="block text-sm font-medium text-slate-700">
            Foto (JPG/PNG, maks. 2 MB)
            <input
              name="image"
              type="file"
              accept="image/jpeg,image/png"
              required
              onChange={(event) => event.currentTarget.setCustomValidity('')}
              className="mt-1 block w-full rounded-lg border border-slate-300 p-2 text-sm file:mr-3 file:rounded-md file:border-0 file:bg-indigo-50 file:px-3 file:py-1.5 file:font-semibold file:text-indigo-700"
            />
          </label>
          <label className="block text-sm font-medium text-slate-700">
            Deskripsi (opsional)
            <textarea name="description" rows="3" maxLength="5000" className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100" />
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" disabled={createGallery.isPending} onClick={closeModal}>Batal</Button>
            <Button type="submit" loading={createGallery.isPending}><ImagePlus size={17} /> Unggah Foto</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

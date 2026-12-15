import { useEffect, useState } from 'react';
import { Copy, ImageUp, UserRound } from 'lucide-react';
import toast from 'react-hot-toast';
import { Link } from 'react-router-dom';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import { studentApi } from '../../api/studentApi';
import useAuth from '../../hooks/useAuth';
import { usePublicProgramStudies } from '../../hooks/usePublicLandingData';
import { useUpdateStudentProfile } from '../../hooks/useStudentProfile';

export default function StudentProfilePage() {
  const { student, refresh } = useAuth();
  const programs = usePublicProgramStudies();
  const updateProfile = useUpdateStudentProfile();
  const [photoPreview, setPhotoPreview] = useState(null);
  const [photoLoadError, setPhotoLoadError] = useState(false);

  useEffect(() => {
    let active = true;
    let objectUrl;
    setPhotoLoadError(false);
    if (student?.photo_url) {
      studentApi.getMyPhoto()
        .then(({ data }) => {
          objectUrl = URL.createObjectURL(data);
          if (active) setPhotoPreview(objectUrl);
          else URL.revokeObjectURL(objectUrl);
        })
        .catch(() => {
          if (active) setPhotoLoadError(true);
        });
    } else {
      setPhotoPreview(null);
    }
    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [student?.photo_url]);

  function choosePhoto(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      event.target.setCustomValidity('Ukuran foto profil maksimal 2 MB.');
      event.target.reportValidity();
      event.target.value = '';
      return;
    }
    event.target.setCustomValidity('');
    setPhotoPreview(URL.createObjectURL(file));
  }

  async function submit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const formData = new FormData(form);
    const photo = form.elements.photo.files[0];
    if (photo) formData.set('photo', photo);
    formData.set('is_public', String(form.elements.is_public.checked));
    try {
      await updateProfile.mutateAsync(formData);
    } catch {
      return;
    }
    try {
      await refresh();
    } catch {
      toast.error('Profil tersimpan, tetapi informasi akun perlu dimuat ulang.');
    }
  }

  async function copyPortfolioUrl() {
    if (!student?.slug) return;
    const url = `${window.location.origin}/portfolio/${student.slug}`;
    try {
      await navigator.clipboard.writeText(url);
      toast.success('Tautan portofolio disalin.');
    } catch {
      toast.error('Tautan tidak dapat disalin. Salin alamat yang ditampilkan.');
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <header>
        <p className="text-sm font-semibold text-indigo-600">Akun Mahasiswa</p>
        <h1 className="mt-1 text-2xl font-bold text-slate-900">Edit Profil</h1>
        <p className="mt-2 text-sm text-slate-600">Kelola informasi profil dan atur apakah portofolio prestasi dapat dilihat publik.</p>
      </header>

      <Card>
        <form className="space-y-5" onSubmit={submit}>
          <div className="flex flex-wrap items-center gap-5">
            {photoPreview
              ? <img src={photoPreview} alt="Pratinjau foto profil" className="h-24 w-24 rounded-full object-cover ring-4 ring-indigo-50" />
              : <span className="flex h-24 w-24 items-center justify-center rounded-full bg-indigo-50 text-indigo-500"><UserRound size={36} /></span>}
            <label className="text-sm font-medium text-slate-700">
              Foto profil (JPG/PNG, maks. 2 MB)
              <input
                name="photo"
                type="file"
                accept="image/jpeg,image/png,.jpg,.jpeg,.png"
                onChange={choosePhoto}
                className="mt-2 block w-full text-sm file:mr-3 file:rounded-md file:border-0 file:bg-indigo-50 file:px-3 file:py-2 file:font-semibold file:text-indigo-700"
              />
              {photoLoadError && <span role="alert" className="mt-1 block text-xs text-rose-600">Foto profil saat ini gagal dimuat.</span>}
            </label>
          </div>

          {!student && (
            <div className="grid gap-4 border-t border-slate-100 pt-5 sm:grid-cols-2">
              <label className="text-sm font-medium text-slate-700">
                NIM
                <input name="nim" required minLength="8" maxLength="20" pattern="[0-9]{8,20}" className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2" />
              </label>
              <label className="text-sm font-medium text-slate-700">
                Program studi
                <select name="program_studi" required disabled={programs.isPending || programs.isError} defaultValue="" className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2">
                  <option value="" disabled>Pilih program studi</option>
                  {(programs.data || []).map((program) => <option key={program} value={program}>{program}</option>)}
                </select>
                {programs.isError && <span role="alert" className="mt-1 block text-xs text-rose-600">Daftar program studi gagal dimuat.</span>}
              </label>
              <label className="text-sm font-medium text-slate-700 sm:col-span-2">
                Angkatan
                <input name="angkatan" type="number" min="1900" max="2100" required defaultValue={new Date().getFullYear()} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2" />
              </label>
            </div>
          )}

          <label className="block text-sm font-medium text-slate-700">
            Nomor telepon
            <input name="phone" type="tel" maxLength="20" defaultValue={student?.phone || ''} placeholder="+62..." className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2" />
          </label>
          <label className="block text-sm font-medium text-slate-700">
            Bio
            <textarea name="bio" rows="4" maxLength="2000" defaultValue={student?.bio || ''} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2" />
          </label>

          <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-indigo-100 bg-indigo-50/50 p-4">
            <input
              name="is_public"
              type="checkbox"
              role="switch"
              defaultChecked={Boolean(student?.is_public)}
              className="mt-1 h-5 w-5 accent-indigo-600"
            />
            <span>
              <span className="block font-semibold text-slate-900">Jadikan Profil Publik</span>
              <span className="mt-1 block text-sm text-slate-600">Nama, program studi, bio, foto, dan prestasi terverifikasi akan tampil pada tautan portofolio publik. NIM, email, dan nomor telepon tidak ditampilkan. Aktifkan pilihan ini lalu simpan profil agar portofolio dapat dibuka publik.</span>
            </span>
          </label>

          {student?.slug && student.is_public && (
            <div className="rounded-lg border border-slate-200 p-4 text-sm">
              <p className="font-semibold text-slate-800">Tautan portofolio</p>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <code className="break-all text-indigo-700">{`${window.location.origin}/portfolio/${student.slug}`}</code>
                <Button type="button" size="sm" variant="secondary" onClick={copyPortfolioUrl}><Copy size={15} /> Salin</Button>
                <Link className="font-semibold text-indigo-700 hover:underline" to={`/portfolio/${student.slug}`}>Lihat</Link>
              </div>
            </div>
          )}

          <div className="flex justify-end">
            <Button type="submit" loading={updateProfile.isPending}><ImageUp size={17} /> Simpan Profil</Button>
          </div>
        </form>
      </Card>
    </div>
  );
}

import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowLeft, LockKeyhole, Mail, UserRound } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { z } from 'zod';
import toast from 'react-hot-toast';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import Spinner from '../../components/ui/Spinner';
import useAuth from '../../hooks/useAuth';
import useRegister from '../../hooks/useRegister';
import { usePublicProgramStudies } from '../../hooks/usePublicLandingData';
import { dashboardForRole, safeRedirectPath } from './LoginPage';

const schema = z.object({
  name: z.string().trim().min(3, 'Nama minimal 3 karakter.'),
  email: z.string().trim().email('Masukkan alamat email yang valid.'),
  password: z.string()
    .min(8, 'Password minimal 8 karakter.')
    .regex(/[A-Za-z]/, 'Password harus memiliki huruf.')
    .regex(/[0-9]/, 'Password harus memiliki angka.'),
  confirmPassword: z.string().min(1, 'Konfirmasi password wajib diisi.'),
  nim: z.string().optional().refine((value) => !value || /^\d{8,20}$/.test(value), 'NIM harus berisi 8 sampai 20 digit.'),
  program_studi: z.string().optional(),
  angkatan: z.string().optional()
    .refine((value) => !value || /^\d{4}$/.test(value), 'Angkatan harus berupa tahun.')
    .refine((value) => !value || (Number(value) >= 1900 && Number(value) <= 2100), 'Angkatan harus antara 1900 sampai 2100.')
}).refine((data) => data.password === data.confirmPassword, {
  path: ['confirmPassword'],
  message: 'Konfirmasi password tidak sama.'
}).refine((data) => Boolean(data.nim) === Boolean(data.program_studi), {
  path: ['nim'],
  message: 'NIM dan program studi harus diisi bersamaan.'
});

export default function RegisterPage() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirect = safeRedirectPath(new URLSearchParams(location.search).get('redirect'));
  const mutation = useRegister();
  const programStudiesQuery = usePublicProgramStudies();
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting }
  } = useForm({ resolver: zodResolver(schema), defaultValues: { name: '', email: '', password: '', confirmPassword: '', nim: '', program_studi: '', angkatan: '' } });

  if (loading) return <Spinner fullScreen />;
  if (user) return <Navigate to={redirect || dashboardForRole(user.role)} replace />;

  async function onSubmit(values) {
    const payload = {
      name: values.name,
      email: values.email,
      password: values.password
    };
    if (values.nim && values.program_studi) {
      payload.nim = values.nim;
      payload.program_studi = values.program_studi;
      if (values.angkatan) payload.angkatan = Number(values.angkatan);
    }

    try {
      const newUser = await mutation.mutateAsync(payload);
      toast.success('Registrasi berhasil.');
      navigate(redirect || dashboardForRole(newUser.role), { replace: true });
    } catch (error) {
      const response = error.response?.data;
      const fieldErrors = response?.errors || [];
      fieldErrors.forEach(({ field, message }) => {
        const key = field === 'program_studi' ? 'program_studi' : field;
        if (['name', 'email', 'password', 'nim', 'program_studi', 'angkatan'].includes(key)) {
          setError(key, { type: 'server', message });
        }
      });
      toast.error(response?.message || 'Registrasi gagal. Periksa kembali data Anda.');
      if (!fieldErrors.length) setError('root', { type: 'server', message: response?.message || 'Registrasi gagal.' });
    }
  }

  return (
    <main className="relative flex min-h-screen items-center justify-center bg-[#1A233A] px-4 py-20">
      <Link to="/" className="absolute left-4 top-5 inline-flex items-center gap-2 text-sm font-medium text-white/75 transition hover:text-white sm:left-8 sm:top-8">
        <ArrowLeft size={18} aria-hidden="true" />
        Kembali ke Beranda
      </Link>
      <section className="w-full max-w-2xl rounded-2xl bg-white p-8 shadow-2xl sm:p-10">
        <h1 className="text-2xl font-bold text-slate-900">Buat Akun</h1>
        <p className="mt-2 text-sm text-slate-500">Lengkapi data diri Anda untuk bergabung.</p>
        <form className="mt-7 grid grid-cols-1 gap-4 sm:grid-cols-2" noValidate onSubmit={handleSubmit(onSubmit)}>
          <div className="sm:col-span-2"><Input label="Nama Lengkap" autoComplete="name" placeholder="Nama Anda" icon={<UserRound />} error={errors.name?.message} {...register('name')} /></div>
          <div className="sm:col-span-2"><Input label="Email" type="email" autoComplete="email" placeholder="nama@email.com" icon={<Mail />} error={errors.email?.message} {...register('email')} /></div>
          <div>
            <Input label="Password" type="password" autoComplete="new-password" icon={<LockKeyhole />} error={errors.password?.message} {...register('password')} />
            <p id="password-requirements" className="mt-1.5 text-xs text-slate-500">Minimal 8 karakter, mengandung huruf dan angka.</p>
          </div>
          <Input label="Konfirmasi Password" type="password" autoComplete="new-password" icon={<LockKeyhole />} error={errors.confirmPassword?.message} {...register('confirmPassword')} />
          <div>
            <Input label="NIM (opsional)" inputMode="numeric" placeholder="8–20 digit" error={errors.nim?.message} {...register('nim')} />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700" htmlFor="program_studi">Program Studi (opsional)</label>
            <select id="program_studi" disabled={programStudiesQuery.isPending || programStudiesQuery.isError} className={`w-full rounded-lg border bg-white px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20 disabled:bg-slate-100 ${errors.program_studi ? 'border-rose-400' : 'border-slate-300'}`} {...register('program_studi')}>
              <option value="">Pilih program studi</option>
              {(programStudiesQuery.data || []).map((program) => <option key={program} value={program}>{program}</option>)}
            </select>
            {programStudiesQuery.isError && <p className="mt-1.5 text-sm text-rose-600" role="alert">Daftar program studi gagal dimuat. <button type="button" onClick={() => programStudiesQuery.refetch()} className="font-semibold underline">Coba lagi</button></p>}
            {errors.program_studi && <p className="mt-1.5 text-sm text-rose-600">{errors.program_studi.message}</p>}
          </div>
          <p className="rounded-lg bg-orange-50 p-3 text-sm text-orange-900 sm:col-span-2">NIM dan Program Studi harus diisi bersamaan (atau dikosongkan keduanya).</p>
          <div className="sm:col-span-2"><Input label="Angkatan (opsional)" type="number" min="1900" max="2100" placeholder="2024" error={errors.angkatan?.message} {...register('angkatan')} /></div>
          {errors.root && <p className="sm:col-span-2 text-sm text-rose-600" role="alert">{errors.root.message}</p>}
          <Button className="w-full !rounded-lg !bg-orange-500 !text-white hover:!bg-orange-600 sm:col-span-2" size="lg" type="submit" loading={isSubmitting || mutation.isPending}>Daftar</Button>
        </form>
        <p className="mt-6 text-center text-sm text-slate-600">
          Sudah punya akun? <Link className="font-semibold text-orange-600 hover:text-orange-700" to="/login">Masuk di sini</Link>
        </p>
      </section>
    </main>
  );
}

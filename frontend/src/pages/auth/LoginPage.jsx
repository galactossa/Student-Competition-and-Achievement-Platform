import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowLeft, Eye, EyeOff, LockKeyhole, Mail } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { z } from 'zod';
import toast from 'react-hot-toast';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import Spinner from '../../components/ui/Spinner';
import useAuth from '../../hooks/useAuth';
import useLogin from '../../hooks/useLogin';

const schema = z.object({
  email: z.string().trim().email('Masukkan alamat email yang valid.'),
  password: z.string().min(8, 'Password minimal 8 karakter.')
});

export function dashboardForRole(role) {
  if (role === 'mahasiswa') return '/student/dashboard';
  if (role === 'pembina') return '/pembina/dashboard';
  if (role === 'competition_organizer') return '/organizer/dashboard';
  return '/admin/dashboard';
}

export function safeRedirectPath(candidate) {
  return candidate?.startsWith('/') && !candidate.startsWith('//') && !candidate.includes('\\')
    ? candidate
    : null;
}

function showApiErrors(error, setError) {
  const response = error.response?.data;
  const fieldErrors = response?.errors || [];
  fieldErrors.forEach(({ field, message }) => {
    if (['email', 'password'].includes(field)) setError(field, { type: 'server', message });
  });
  const message = response?.message || 'Login gagal. Periksa kembali data Anda.';
  toast.error(message);
  if (!fieldErrors.length) setError('root', { type: 'server', message });
}

export default function LoginPage() {
  const { user, loading } = useAuth();
  const [showPassword, setShowPassword] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const redirect = safeRedirectPath(new URLSearchParams(location.search).get('redirect'));
  const mutation = useLogin();
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting }
  } = useForm({ resolver: zodResolver(schema), defaultValues: { email: '', password: '' } });

  if (loading) return <Spinner fullScreen />;
  if (user) return <Navigate to={redirect || dashboardForRole(user.role)} replace />;

  async function onSubmit(values) {
    try {
      const loggedInUser = await mutation.mutateAsync(values);
      toast.success('Berhasil masuk.');
      const stateDestination = safeRedirectPath(location.state?.from?.pathname);
      navigate(redirect || stateDestination || dashboardForRole(loggedInUser.role), { replace: true });
    } catch (error) {
      showApiErrors(error, setError);
    }
  }

  return (
    <main className="relative flex min-h-screen items-center justify-center bg-[#1A233A] px-4 py-20">
      <Link to="/" className="absolute left-4 top-5 inline-flex items-center gap-2 text-sm font-medium text-white/75 transition hover:text-white sm:left-8 sm:top-8">
        <ArrowLeft size={18} aria-hidden="true" />
        Kembali ke Beranda
      </Link>
      <section className="w-full max-w-md rounded-2xl bg-white p-8 shadow-2xl sm:p-10">
        <h1 className="text-2xl font-bold text-slate-900">Masuk ke Akun</h1>
        <p className="mt-2 text-sm text-slate-500">Silakan masukkan Email dan Password Anda.</p>
        <form className="mt-7 space-y-5" noValidate onSubmit={handleSubmit(onSubmit)}>
          <Input label="Email" type="email" autoComplete="email" placeholder="nama@email.com" icon={<Mail />} error={errors.email?.message} {...register('email')} />
          <div className="relative">
            <Input
              label="Password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              placeholder="Masukkan password"
              icon={<LockKeyhole />}
              error={errors.password?.message}
              className="pr-11"
              {...register('password')}
            />
            <button
              type="button"
              aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
              aria-pressed={showPassword}
              onClick={() => setShowPassword((visible) => !visible)}
              className="absolute right-3 top-9 rounded p-1 text-slate-400 transition hover:text-slate-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-orange-500"
            >
              {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>
          {errors.root && <p role="alert" className="text-sm text-rose-600">{errors.root.message}</p>}
          <div className="-mt-2 text-right"><Link className="text-sm font-semibold text-orange-600 hover:text-orange-700" to="/forgot-password">Lupa password?</Link></div>
          <Button className="w-full !rounded-lg !bg-orange-500 !text-white hover:!bg-orange-600" size="lg" type="submit" loading={isSubmitting || mutation.isPending}>Masuk</Button>
        </form>
        <p className="mt-6 text-center text-sm text-slate-600">
          Belum punya akun? <Link className="font-semibold text-orange-600 hover:text-orange-700" to="/register">Daftar di sini</Link>
        </p>
      </section>
    </main>
  );
}

import { useState } from 'react';
import { ArrowLeft, Mail } from 'lucide-react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { authApi } from '../../api/authApi';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import Input from '../../components/ui/Input';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [resetUrl, setResetUrl] = useState('');
  const [loading, setLoading] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setLoading(true);
    setResetUrl('');
    try {
      const response = await authApi.forgotPassword(email);
      const token = response.data.data.resetToken;
      if (token) setResetUrl(`${window.location.origin}/reset-password/${token}`);
      toast.success(response.data.message || 'Permintaan reset password berhasil diproses.');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Permintaan reset password gagal. Silakan coba lagi.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="relative flex min-h-screen items-center justify-center bg-[#1A233A] px-4 py-20">
      <Link to="/login" className="absolute left-4 top-5 inline-flex items-center gap-2 text-sm font-medium text-white/75 transition hover:text-white sm:left-8 sm:top-8">
        <ArrowLeft size={18} aria-hidden="true" />
        Kembali ke Masuk
      </Link>
      <Card className="w-full max-w-md !rounded-2xl p-8 shadow-2xl sm:p-10">
        <h1 className="text-2xl font-bold text-slate-900">Lupa password?</h1>
        <p className="mt-2 text-sm text-slate-600">Masukkan email akun untuk membuat tautan reset. Tautan berlaku selama 30 menit.</p>
        <form className="mt-6 space-y-4" onSubmit={submit}>
          <Input
            label="Email akun"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="nama@email.com"
            icon={<Mail />}
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />
          <Button type="submit" className="w-full" loading={loading}>Kirim tautan reset</Button>
        </form>
        {resetUrl && (
          <div className="mt-5 rounded-lg bg-emerald-50 p-4 text-sm text-emerald-900">
            <p>Mode demo lokal: tautan reset siap digunakan.</p>
            <Link className="mt-2 inline-block break-all font-semibold underline" to={resetUrl.replace(window.location.origin, '')}>Buka tautan reset</Link>
          </div>
        )}
        <Link to="/login" className="mt-6 inline-flex font-semibold text-orange-700 hover:underline">Kembali ke halaman masuk</Link>
      </Card>
    </main>
  );
}

import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { authApi } from '../../api/authApi';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import Input from '../../components/ui/Input';

export default function ResetPasswordPage() {
  const { token = '' } = useParams();
  const navigate = useNavigate();
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [loading, setLoading] = useState(false);

  async function submit(event) {
    event.preventDefault();
    if (password !== confirmation) {
      toast.error('Konfirmasi password tidak sama.');
      return;
    }
    setLoading(true);
    try {
      await authApi.resetPassword({ token, password });
      toast.success('Password berhasil diperbarui. Silakan masuk kembali.');
      navigate('/login', { replace: true });
    } catch (error) {
      toast.error(error.response?.data?.message || 'Tautan reset tidak valid atau sudah kedaluwarsa.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#1A233A] px-4 py-20">
      <Card className="w-full max-w-md !rounded-2xl p-8 shadow-2xl sm:p-10">
        <h1 className="text-2xl font-bold text-slate-900">Buat password baru</h1>
        <p className="mt-2 text-sm text-slate-600">Gunakan password minimal 8 karakter yang mengandung huruf dan angka.</p>
        <form className="mt-6 space-y-4" onSubmit={submit}>
          <Input label="Password baru" name="password" type="password" autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} minLength="8" required />
          <Input label="Ulangi password baru" name="confirmation" type="password" autoComplete="new-password" value={confirmation} onChange={(event) => setConfirmation(event.target.value)} minLength="8" required />
          <Button type="submit" className="w-full" loading={loading}>Simpan password baru</Button>
        </form>
      </Card>
    </main>
  );
}

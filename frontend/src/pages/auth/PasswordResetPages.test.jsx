import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { authApi } from '../../api/authApi';
import ForgotPasswordPage from './ForgotPasswordPage';
import ResetPasswordPage from './ResetPasswordPage';

vi.mock('../../api/authApi', () => ({
  authApi: {
    forgotPassword: vi.fn(),
    resetPassword: vi.fn()
  }
}));

describe('Halaman pemulihan password', () => {
  beforeEach(() => vi.clearAllMocks());

  it('membuat dan menampilkan tautan reset untuk mode demo', async () => {
    vi.mocked(authApi.forgotPassword).mockResolvedValue({
      data: { message: 'Instruksi dibuat', data: { resetToken: 'a'.repeat(64) } }
    });
    render(<MemoryRouter><ForgotPasswordPage /></MemoryRouter>);
    fireEvent.change(screen.getByLabelText('Email akun'), { target: { value: 'user@scap.test' } });
    fireEvent.click(screen.getByRole('button', { name: 'Kirim tautan reset' }));

    expect(await screen.findByRole('link', { name: 'Buka tautan reset' })).toHaveAttribute(
      'href',
      `/reset-password/${'a'.repeat(64)}`
    );
    expect(authApi.forgotPassword).toHaveBeenCalledWith('user@scap.test');
  });

  it('menyimpan password baru dari token dan kembali ke halaman masuk', async () => {
    vi.mocked(authApi.resetPassword).mockResolvedValue({ data: { success: true } });
    render(
      <MemoryRouter initialEntries={[`/reset-password/${'b'.repeat(64)}`]}>
        <Routes>
          <Route path="/reset-password/:token" element={<ResetPasswordPage />} />
          <Route path="/login" element={<p>Halaman Masuk</p>} />
        </Routes>
      </MemoryRouter>
    );
    fireEvent.change(screen.getByLabelText('Password baru'), { target: { value: 'Password456!' } });
    fireEvent.change(screen.getByLabelText('Ulangi password baru'), { target: { value: 'Password456!' } });
    fireEvent.click(screen.getByRole('button', { name: 'Simpan password baru' }));

    await waitFor(() => expect(screen.getByText('Halaman Masuk')).toBeInTheDocument());
    expect(authApi.resetPassword).toHaveBeenCalledWith({
      token: 'b'.repeat(64),
      password: 'Password456!'
    });
  });
});

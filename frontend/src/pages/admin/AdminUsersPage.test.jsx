import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useAdminUsers, useDeleteUser, useUpdateUserRole, useUpdateUserStatus } from '../../hooks/useAdminUsers';
import AdminUsersPage from './AdminUsersPage';

vi.mock('../../hooks/useAdminUsers', () => ({
  useAdminUsers: vi.fn(),
  useDeleteUser: vi.fn(),
  useUpdateUserRole: vi.fn(),
  useUpdateUserStatus: vi.fn()
}));

describe('Halaman Manajemen Pengguna', () => {
  const roleMutate = vi.fn();
  const statusMutate = vi.fn();
  const deleteMutate = vi.fn();

  beforeEach(() => {
    vi.mocked(useAdminUsers).mockReset();
    vi.mocked(useAdminUsers).mockReturnValue({
      isPending: false,
      isError: false,
      isFetching: false,
      data: {
        data: [{
          id: 8,
          name: 'Dosen Pembina',
          email: 'dosen@kampus.test',
          role: 'pembina',
          is_active: true,
          created_at: '2026-12-01T10:00:00Z'
        }],
        meta: { page: 1, total: 1, totalPages: 1 }
      }
    });
    vi.mocked(useDeleteUser).mockReturnValue({ mutate: deleteMutate, isPending: false });
    vi.mocked(useUpdateUserRole).mockReturnValue({ mutate: roleMutate, isPending: false });
    vi.mocked(useUpdateUserStatus).mockReturnValue({ mutate: statusMutate, isPending: false });
    roleMutate.mockReset();
    statusMutate.mockReset();
    deleteMutate.mockReset();
  });

  it('menampilkan informasi akun dan menerapkan filter peran', () => {
    render(<AdminUsersPage />);

    expect(screen.getByText('Dosen Pembina')).toBeInTheDocument();
    expect(screen.getByText('dosen@kampus.test')).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Filter peran'), { target: { value: 'pembina' } });

    expect(useAdminUsers).toHaveBeenLastCalledWith(expect.objectContaining({ role: 'pembina', page: 1 }));
  });

  it('meminta konfirmasi sebelum mengirim perubahan peran dan status akun', () => {
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(true);
    render(<AdminUsersPage />);

    fireEvent.change(screen.getByLabelText('Peran Dosen Pembina'), { target: { value: 'verifier' } });
    expect(roleMutate).not.toHaveBeenCalled();
    expect(screen.getByRole('dialog')).toHaveTextContent('Ubah peran Dosen Pembina menjadi Verifikator?');
    fireEvent.click(screen.getByRole('button', { name: 'Konfirmasi' }));

    fireEvent.click(screen.getByRole('button', { name: 'Nonaktifkan Dosen Pembina' }));
    expect(statusMutate).not.toHaveBeenCalled();
    expect(screen.getByRole('dialog')).toHaveTextContent('Yakin ingin menonaktifkan akun Dosen Pembina?');
    fireEvent.click(screen.getByRole('button', { name: 'Konfirmasi' }));

    fireEvent.click(screen.getByRole('button', { name: 'Hapus' }));

    expect(roleMutate).toHaveBeenCalledWith({ id: 8, role: 'verifier' });
    expect(statusMutate).toHaveBeenCalledWith({ id: 8, is_active: false });
    expect(confirm).toHaveBeenCalled();
    expect(deleteMutate).toHaveBeenCalledWith(8);
    confirm.mockRestore();
  });
});

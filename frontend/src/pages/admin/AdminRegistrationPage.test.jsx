import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useAdminRegistrations, useUpdateRegistrationStatus } from '../../hooks/useRegistrations';
import AdminRegistrationPage from './AdminRegistrationPage';

vi.mock('../../hooks/useRegistrations', () => ({
  useAdminRegistrations: vi.fn(),
  useUpdateRegistrationStatus: vi.fn()
}));

describe('AdminRegistrationPage', () => {
  const mutate = vi.fn();

  beforeEach(() => {
    vi.mocked(useAdminRegistrations).mockReset();
    vi.mocked(useUpdateRegistrationStatus).mockReset();
    mutate.mockReset();
  });

  it('lists participants and lets admins change registration status', () => {
    vi.mocked(useAdminRegistrations).mockReturnValue({
      isPending: false,
      isError: false,
      data: [{
        id: 4,
        status: 'registered',
        registered_at: '2026-12-10T10:00:00.000Z',
        competition: { name: 'Kompetisi Nasional' },
        user: { name: 'Mahasiswa Contoh', student: { nim: '12345678', program_studi: 'Informatika' } }
      }]
    });
    vi.mocked(useUpdateRegistrationStatus).mockReturnValue({
      isPending: false,
      mutate
    });

    render(<AdminRegistrationPage />);

    expect(screen.getByText('Mahasiswa Contoh')).toBeInTheDocument();
    expect(screen.getByText('Kompetisi Nasional')).toBeInTheDocument();
    fireEvent.change(screen.getByRole('combobox', { name: 'Status pendaftaran Mahasiswa Contoh' }), {
      target: { value: 'confirmed' }
    });

    expect(mutate).toHaveBeenCalledWith({ id: 4, status: 'confirmed' });
  });
});

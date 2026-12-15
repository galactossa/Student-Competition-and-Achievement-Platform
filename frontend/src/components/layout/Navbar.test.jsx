import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import useAuth from '../../hooks/useAuth';
import Navbar from './Navbar';

vi.mock('../../hooks/useAuth', () => ({ default: vi.fn() }));
vi.mock('./NotificationBell', () => ({ default: () => null }));

describe('Navbar', () => {
  beforeEach(() => {
    vi.mocked(useAuth).mockReset();
  });

  it('uses Indonesian labels in the public navigation', () => {
    vi.mocked(useAuth).mockReturnValue({ user: null, loading: false });
    render(<MemoryRouter><Navbar variant="public" /></MemoryRouter>);

    const navigation = screen.getByRole('navigation', { name: 'Navigasi publik' });
    expect(navigation).toHaveTextContent('Beranda');
    expect(navigation).toHaveTextContent('Jelajahi Kompetisi');
    expect(navigation).toHaveTextContent('Prestasi');
    expect(navigation).toHaveTextContent('Galeri');
  });

  it('links supported profiles to their role-specific page', () => {
    vi.mocked(useAuth).mockReturnValue({ user: { name: 'Mahasiswa', role: 'mahasiswa' }, loading: false });
    const { rerender } = render(<MemoryRouter><Navbar /></MemoryRouter>);
    fireEvent.click(screen.getByRole('button', { name: 'Menu akun' }));
    expect(screen.getByRole('link', { name: 'Profil' })).toHaveAttribute('href', '/student/profile');

    vi.mocked(useAuth).mockReturnValue({ user: { name: 'Verifikator', role: 'verifier' }, loading: false });
    rerender(<MemoryRouter><Navbar /></MemoryRouter>);
    expect(screen.getByRole('link', { name: 'Profil' })).toHaveAttribute('href', '/verifier/profile');
  });
});

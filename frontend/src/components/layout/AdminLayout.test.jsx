import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import useAuth from '../../hooks/useAuth';
import AdminLayout from './AdminLayout';

vi.mock('../../hooks/useAuth', () => ({ default: vi.fn() }));
vi.mock('./Navbar', () => ({ default: () => <div /> }));

describe('AdminLayout role navigation', () => {
  beforeEach(() => {
    vi.mocked(useAuth).mockReturnValue({ user: { role: 'verifier' } });
  });

  it('shows verifier access to the achievement queue without admin management links', () => {
    render(
      <MemoryRouter initialEntries={['/admin/dashboard']}>
        <Routes>
          <Route path="/admin" element={<AdminLayout />}>
            <Route path="dashboard" element={<p>Dashboard</p>} />
          </Route>
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByRole('link', { name: 'Verifikasi Prestasi' }))
      .toHaveAttribute('href', '/admin/achievements');
    expect(screen.queryByRole('link', { name: 'Kompetisi' })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Dashboard' })).toBeInTheDocument();
  });
});

import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { AuthContext } from '../../contexts/AuthContext';
import CompetitionDetailPage from './CompetitionDetailPage';

vi.mock('../../hooks/usePublicCompetitions', () => ({
  usePublicCompetitionDetail: () => ({
    isPending: false,
    isError: false,
    data: {
      name: 'Kompetisi Contoh',
      level: 'Nasional',
      category: { name: 'Akademik' },
      organizer: 'Penyelenggara',
      description: 'Deskripsi kompetisi',
      requirements: 'Persyaratan kompetisi',
      prize: 'Hadiah kompetisi',
      poster_url: null,
      registration_deadline: '2027-01-01T10:00:00Z',
      start_date: '2027-01-10',
      end_date: '2027-01-12',
      mode: 'online',
      location: null,
      price: 0,
      guidebook_url: null,
      registration_url: null
    }
  })
}));

describe('CompetitionDetailPage registration form', () => {
  it('shows the registration form for a logged-in student', () => {
    render(
      <MemoryRouter initialEntries={['/competitions/kompetisi-contoh']}>
        <AuthContext.Provider value={{
          user: { id: 1, name: 'Mahasiswa Contoh', email: 'mahasiswa@example.test', role: 'mahasiswa' },
          student: { nim: '12345678', program_studi: 'Informatika' },
          loading: false
        }}>
          <Routes>
            <Route path="/competitions/:slug" element={<CompetitionDetailPage />} />
          </Routes>
        </AuthContext.Provider>
      </MemoryRouter>
    );

    fireEvent.click(screen.getByRole('button', { name: 'Daftar Sekarang' }));

    expect(screen.getByRole('heading', { name: 'Lengkapi Data Pendaftaran' })).toBeInTheDocument();
    expect(screen.getByLabelText('Nama Lengkap')).toHaveValue('Mahasiswa Contoh');
    expect(screen.getByLabelText('Email')).toHaveValue('mahasiswa@example.test');
    expect(screen.getByLabelText('Dokumen Pendukung')).toBeInTheDocument();
  });
});

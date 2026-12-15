import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthContext } from '../../contexts/AuthContext';
import CompetitionDetailPage from './CompetitionDetailPage';

const registrationMocks = vi.hoisted(() => ({
  mutate: vi.fn(),
  registrations: []
}));
const calendarMocks = vi.hoisted(() => ({
  add: vi.fn(),
  competitions: [{ id: 7, is_added: false }]
}));

vi.mock('../../hooks/usePublicCompetitions', () => ({
  usePublicCompetitionDetail: () => ({
    isPending: false,
    isError: false,
    data: {
      id: 7,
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

vi.mock('../../hooks/useRegistrations', () => ({
  useMyRegistrations: () => ({
    data: registrationMocks.registrations,
    isPending: false
  }),
  useRegisterForCompetition: () => ({
    mutate: registrationMocks.mutate,
    isPending: false
  })
}));

vi.mock('../../hooks/useCalendar', () => ({
  useCalendarCompetitions: () => ({ data: calendarMocks.competitions, isPending: false }),
  useCreateCalendarEvent: () => ({ mutate: calendarMocks.add, isPending: false })
}));

describe('CompetitionDetailPage registration', () => {
  beforeEach(() => {
    registrationMocks.mutate.mockReset();
    registrationMocks.registrations = [];
    calendarMocks.add.mockReset();
    calendarMocks.competitions = [{ id: 7, is_added: false }];
  });

  it('adds the competition registration deadline to the personal calendar', () => {
    render(
      <MemoryRouter initialEntries={['/competitions/kompetisi-contoh']}>
        <AuthContext.Provider value={{
          user: { id: 1, name: 'Mahasiswa Contoh', email: 'mahasiswa@example.test', role: 'mahasiswa' },
          loading: false
        }}>
          <Routes>
            <Route path="/competitions/:slug" element={<CompetitionDetailPage />} />
          </Routes>
        </AuthContext.Provider>
      </MemoryRouter>
    );

    fireEvent.click(screen.getByRole('button', { name: 'Tambah ke Kalender Saya' }));

    expect(calendarMocks.add).toHaveBeenCalledWith({
      competition_id: 7,
      event_type: 'registration',
      title: 'Deadline pendaftaran: Kompetisi Contoh',
      event_date: '2027-01-01T10:00:00Z',
      notes: null
    });
  });

  it('shows the saved calendar state when the competition is already included', () => {
    calendarMocks.competitions = [{ id: 7, is_added: true }];
    render(
      <MemoryRouter initialEntries={['/competitions/kompetisi-contoh']}>
        <AuthContext.Provider value={{
          user: { id: 1, name: 'Mahasiswa Contoh', email: 'mahasiswa@example.test', role: 'mahasiswa' },
          loading: false
        }}>
          <Routes>
            <Route path="/competitions/:slug" element={<CompetitionDetailPage />} />
          </Routes>
        </AuthContext.Provider>
      </MemoryRouter>
    );

    expect(screen.getByRole('button', { name: 'Sudah di Kalender Saya' })).toBeDisabled();
  });

  it('submits an individual registration for a logged-in student', () => {
    render(
      <MemoryRouter initialEntries={['/competitions/kompetisi-contoh']}>
        <AuthContext.Provider value={{
          user: { id: 1, name: 'Mahasiswa Contoh', email: 'mahasiswa@example.test', role: 'mahasiswa' },
          loading: false
        }}>
          <Routes>
            <Route path="/competitions/:slug" element={<CompetitionDetailPage />} />
          </Routes>
        </AuthContext.Provider>
      </MemoryRouter>
    );

    fireEvent.click(screen.getByRole('button', { name: 'Daftar Kompetisi' }));

    expect(registrationMocks.mutate).toHaveBeenCalledWith({
      competition_id: 7,
      participation_type: 'individual'
    });
  });

  it('shows a disabled Terdaftar button when the student already joined', () => {
    registrationMocks.registrations = [{ competition_id: 7 }];
    render(
      <MemoryRouter initialEntries={['/competitions/kompetisi-contoh']}>
        <AuthContext.Provider value={{
          user: { id: 1, name: 'Mahasiswa Contoh', email: 'mahasiswa@example.test', role: 'mahasiswa' },
          loading: false
        }}>
          <Routes>
            <Route path="/competitions/:slug" element={<CompetitionDetailPage />} />
          </Routes>
        </AuthContext.Provider>
      </MemoryRouter>
    );

    expect(screen.getByRole('button', { name: 'Terdaftar' })).toBeDisabled();
  });

  it('redirects an unauthenticated visitor to login with a return path', () => {
    render(
      <MemoryRouter initialEntries={['/competitions/kompetisi-contoh']}>
        <AuthContext.Provider value={{ user: null, loading: false }}>
          <Routes>
            <Route path="/competitions/:slug" element={<CompetitionDetailPage />} />
            <Route path="/login" element={<p>Login page</p>} />
          </Routes>
        </AuthContext.Provider>
      </MemoryRouter>
    );

    fireEvent.click(screen.getByRole('button', { name: 'Daftar Kompetisi' }));

    expect(screen.getByText('Login page')).toBeInTheDocument();
  });
});

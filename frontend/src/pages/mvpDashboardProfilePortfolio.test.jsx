import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { authApi } from '../api/authApi';
import { useAdminDashboard, useStudentDashboard } from '../hooks/useDashboard';
import { usePublicProgramStudies } from '../hooks/usePublicLandingData';
import useAuth from '../hooks/useAuth';
import { useUpdateStudentProfile } from '../hooks/useStudentProfile';
import { useCompetitions } from '../hooks/useCompetitions';
import { useQuery } from '@tanstack/react-query';
import AdminDashboardPage from './admin/DashboardPage';
import StudentDashboardPage from './student/DashboardPage';
import StudentProfilePage from './student/StudentProfilePage';
import PublicPortfolioPage from './public/PublicPortfolioPage';

vi.mock('../api/authApi', () => ({
  authApi: {
    pingMahasiswa: vi.fn(),
    pingAdmin: vi.fn()
  }
}));
vi.mock('../hooks/useDashboard', () => ({
  useAdminDashboard: vi.fn(),
  useStudentDashboard: vi.fn()
}));
vi.mock('../hooks/useAuth', () => ({ default: vi.fn() }));
vi.mock('../hooks/usePublicLandingData', () => ({ usePublicProgramStudies: vi.fn() }));
vi.mock('../hooks/useStudentProfile', () => ({ useUpdateStudentProfile: vi.fn() }));
vi.mock('../hooks/useCompetitions', () => ({ useCompetitions: vi.fn() }));
vi.mock('@tanstack/react-query', () => ({ useQuery: vi.fn() }));

describe('MVP dashboards, student profile, and public portfolio', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(useAuth).mockReturnValue({
      user: { name: 'Mahasiswa', role: 'mahasiswa' },
      student: {
        nim: '20241001',
        program_studi: 'Informatika',
        angkatan: 2024,
        bio: 'Suka membuat aplikasi.',
        phone: '+62 812-3456-7890',
        is_public: true,
        slug: 'mahasiswa-a1b2c3d4e5',
        photo_url: null
      },
      refresh: vi.fn().mockResolvedValue({})
    });
  });

  it('renders real student dashboard metrics and nearest deadline', async () => {
    vi.mocked(useStudentDashboard).mockReturnValue({
      isPending: false,
      isError: false,
      data: {
        total_competitions: 4,
        active_teams: 2,
        verified_achievements: 3,
        upcoming_deadline: {
          competition_name: 'Hackathon Nasional',
          type: 'submission',
          deadline: '2026-12-20T12:00:00.000Z'
        }
      }
    });

    render(<MemoryRouter><StudentDashboardPage /></MemoryRouter>);

    expect(screen.getByText('Lomba Diikuti').parentElement).toHaveTextContent('4');
    expect(screen.getByText('Tim Aktif').parentElement).toHaveTextContent('2');
    expect(screen.getByText('Prestasi Terverifikasi').parentElement).toHaveTextContent('3');
    expect(screen.getByText('Hackathon Nasional')).toBeInTheDocument();
    expect(screen.queryByText('Status Akses')).not.toBeInTheDocument();
    expect(authApi.pingMahasiswa).not.toHaveBeenCalled();
  });

  it('renders institutional admin metrics', () => {
    vi.mocked(useAuth).mockReturnValue({ user: { name: 'Admin', role: 'admin_pka' } });
    vi.mocked(useAdminDashboard).mockReturnValue({
      isPending: false,
      isError: false,
      data: {
        total_students: 80,
        active_competitions: 12,
        verified_achievements: 30,
        verified_national_achievements: 11,
        verified_international_achievements: 4
      }
    });
    vi.mocked(useCompetitions).mockReturnValue({
      isPending: false,
      isError: false,
      data: { data: [], meta: { total: 0 } }
    });

    render(<MemoryRouter><AdminDashboardPage /></MemoryRouter>);

    expect(screen.getByText('Total Mahasiswa').parentElement).toHaveTextContent('80');
    expect(screen.getByText('Kompetisi Aktif').parentElement).toHaveTextContent('12');
    expect(screen.getByText('Prestasi Nasional').parentElement).toHaveTextContent('11');
    expect(screen.getByText('Prestasi Internasional').parentElement).toHaveTextContent('4');
    expect(useAdminDashboard).toHaveBeenCalledWith(false);
  });

  it('greets read-only roles appropriately without loading the competitions list', () => {
    vi.mocked(useAuth).mockReturnValue({ user: { name: 'Verifikator', role: 'verifier' } });
    vi.mocked(useAdminDashboard).mockReturnValue({ isPending: true, isError: false });

    render(<MemoryRouter><AdminDashboardPage /></MemoryRouter>);

    expect(screen.getByRole('heading', { name: 'Selamat datang, Verifikator, Verifikator' })).toBeInTheDocument();
    expect(screen.queryByText('Test RBAC')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Cek Akses Admin' })).not.toBeInTheDocument();
    expect(useAdminDashboard).toHaveBeenCalledWith(true);
    expect(useCompetitions).not.toHaveBeenCalled();
  });

  it('shows the editable visibility switch and profile fields', async () => {
    const mutateAsync = vi.fn().mockResolvedValue({});
    vi.mocked(useUpdateStudentProfile).mockReturnValue({ isPending: false, mutateAsync });
    vi.mocked(usePublicProgramStudies).mockReturnValue({ data: ['Informatika'], isPending: false, isError: false });

    render(<MemoryRouter><StudentProfilePage /></MemoryRouter>);

    expect(screen.getByRole('switch', { name: /jadikan profil publik/i })).toBeChecked();
    expect(screen.getByLabelText('Nomor telepon')).toHaveValue('+62 812-3456-7890');
    expect(screen.getByLabelText('Bio')).toHaveValue('Suka membuat aplikasi.');
    expect(screen.getByText(/portfolio\/mahasiswa-a1b2c3d4e5/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('switch', { name: /jadikan profil publik/i }));
    fireEvent.click(screen.getByRole('button', { name: /simpan profil/i }));

    await waitFor(() => expect(mutateAsync).toHaveBeenCalled());
    const submitted = mutateAsync.mock.calls[0][0];
    expect(submitted.get('is_public')).toBe('false');
    expect(submitted.get('bio')).toBe('Suka membuat aplikasi.');
  });

  it('renders public portfolio profile, medal counts, and verified achievements', () => {
    vi.mocked(useQuery).mockReturnValue({
      isPending: false,
      isError: false,
      data: {
        profile: { name: 'Mahasiswa Publik', program_studi: 'Informatika', bio: 'Bio publik', slug: 'mahasiswa-abc', photo_url: null },
        medals: { gold: 1, silver: 2, bronze: 0 },
        achievements: [{
          id: 8,
          title: 'Juara 1',
          competition_name: 'Kompetisi Nasional',
          level: 'Nasional',
          position: 1,
          date: '2026-10-12'
        }]
      }
    });

    render(<MemoryRouter initialEntries={['/portfolio/mahasiswa-abc']}><PublicPortfolioPage /></MemoryRouter>);

    expect(screen.getByRole('heading', { name: 'Mahasiswa Publik' })).toBeInTheDocument();
    expect(screen.getByText('Kompetisi Nasional')).toBeInTheDocument();
    expect(screen.getByText('2').parentElement).toHaveTextContent('Perak');
    expect(screen.getByText('Bio publik')).toBeInTheDocument();
  });

  it('explains how to enable a private portfolio after a 404 response', () => {
    vi.mocked(useQuery).mockReturnValue({
      isPending: false,
      isError: true,
      error: { response: { status: 404 } }
    });

    render(<MemoryRouter initialEntries={['/portfolio/private-profile']}><PublicPortfolioPage /></MemoryRouter>);

    expect(screen.getByRole('heading', { name: 'Portofolio tidak tersedia' })).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent('Edit Profil');
    expect(screen.getByRole('alert')).toHaveTextContent('Jadikan Profil Publik');
  });
});

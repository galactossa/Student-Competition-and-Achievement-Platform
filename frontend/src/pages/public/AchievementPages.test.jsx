import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { usePublicAchievementDetail, useRecentAchievements } from '../../hooks/usePublicLandingData';
import AchievementDetailPage from './AchievementDetailPage';
import AchievementListPage from './AchievementListPage';

vi.mock('../../hooks/usePublicLandingData', () => ({
  usePublicAchievementDetail: vi.fn(),
  useRecentAchievements: vi.fn()
}));

const achievement = {
  id: 8,
  student_name: 'Mahasiswa Contoh',
  program_studi: 'Informatika',
  photo_url: null,
  competition_name: 'National Business Challenge',
  level: 'Nasional',
  organizer: 'ITI',
  result_title: 'Juara 1',
  date: '2026-10-12',
  skkm_points: 10,
  certificate_url: '/api/public/achievements/8/documents/certificate',
  certificate_mime_type: 'image/jpeg'
};

describe('Achievement public pages', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('lists achievements and links each card to its detail page', () => {
    useRecentAchievements.mockReturnValue({
      isPending: false,
      isError: false,
      data: [achievement]
    });

    render(
      <MemoryRouter initialEntries={['/achievements']}>
        <Routes>
          <Route path="/achievements" element={<AchievementListPage />} />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByRole('heading', { name: 'Prestasi Mahasiswa' })).toBeInTheDocument();
    expect(screen.getByText('Mahasiswa Contoh')).toBeInTheDocument();
    expect(screen.getByText('Emas')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Lihat Detail' })).toHaveAttribute('href', '/achievements/8');
    expect(useRecentAchievements).toHaveBeenCalledWith(50);
  });

  it('shows verified achievement details and a certificate preview', () => {
    usePublicAchievementDetail.mockReturnValue({
      isPending: false,
      isError: false,
      data: achievement
    });

    render(
      <MemoryRouter initialEntries={['/achievements/8']}>
        <Routes>
          <Route path="/achievements/:id" element={<AchievementDetailPage />} />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByRole('heading', { name: 'National Business Challenge' })).toBeInTheDocument();
    expect(screen.getByText('Mahasiswa Contoh')).toBeInTheDocument();
    expect(screen.getByText('10 poin SKKM')).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Sertifikat Juara 1' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Buka sertifikat asli' })).toHaveAttribute(
      'href',
      'http://localhost:5000/api/public/achievements/8/documents/certificate'
    );
    expect(usePublicAchievementDetail).toHaveBeenCalledWith('8');
  });

  it('shows an unavailable state when an achievement has no certificate', () => {
    usePublicAchievementDetail.mockReturnValue({
      isPending: false,
      isError: false,
      data: { ...achievement, certificate_url: null }
    });

    render(
      <MemoryRouter initialEntries={['/achievements/8']}>
        <Routes>
          <Route path="/achievements/:id" element={<AchievementDetailPage />} />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByText('Belum ada dokumen publik')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Sertifikat asli belum tersedia' })).not.toBeInTheDocument();
  });

  it('shows the PDF document state and keeps the original PDF link', () => {
    usePublicAchievementDetail.mockReturnValue({
      isPending: false,
      isError: false,
      data: { ...achievement, certificate_mime_type: 'application/pdf' }
    });

    render(
      <MemoryRouter initialEntries={['/achievements/8']}>
        <Routes>
          <Route path="/achievements/:id" element={<AchievementDetailPage />} />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByText('Dokumen prestasi tersedia')).toBeInTheDocument();
    expect(screen.queryByRole('img', { name: 'Foto kegiatan lomba mahasiswa' })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Buka sertifikat asli' })).toHaveAttribute(
      'href',
      'http://localhost:5000/api/public/achievements/8/documents/certificate'
    );
  });

  it('slides between certificate and evidence images when both are available', () => {
    usePublicAchievementDetail.mockReturnValue({
      isPending: false,
      isError: false,
      data: {
        ...achievement,
        certificate_url: null,
        evidence_url: null,
        images: [
          { url: '/gallery/certificate.jpg', alt: 'Sertifikat Juara 1' },
          { url: '/gallery/event.png', alt: 'Foto kegiatan' }
        ]
      }
    });

    render(
      <MemoryRouter initialEntries={['/achievements/8']}>
        <Routes>
          <Route path="/achievements/:id" element={<AchievementDetailPage />} />
        </Routes>
      </MemoryRouter>
    );

    const certificateImage = screen.getByAltText('Sertifikat Juara 1');
    const initialImage = certificateImage.getAttribute('src');
    fireEvent.click(screen.getByRole('button', { name: 'Foto berikutnya' }));
    expect(certificateImage.getAttribute('src')).not.toBe(initialImage);
    expect(screen.getByRole('button', { name: 'Foto sebelumnya' })).toBeInTheDocument();
  });

  it('uses the not-found message when the achievement is not public', () => {
    usePublicAchievementDetail.mockReturnValue({
      isPending: false,
      isError: true,
      error: { response: { status: 404 } }
    });

    render(
      <MemoryRouter initialEntries={['/achievements/999']}>
        <Routes>
          <Route path="/achievements/:id" element={<AchievementDetailPage />} />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByRole('heading', { name: 'Prestasi tidak ditemukan.' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Kembali ke daftar prestasi' })).toHaveAttribute('href', '/achievements');
  });
});

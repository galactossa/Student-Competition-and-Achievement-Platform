import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { usePublicCompetitions } from '../../hooks/usePublicCompetitions';
import { usePublicGallery } from '../../hooks/useGallery';
import { usePublicStats, useRecentAchievements } from '../../hooks/usePublicLandingData';
import LandingPage from './LandingPage';

vi.mock('../../hooks/usePublicCompetitions', () => ({ usePublicCompetitions: vi.fn() }));
vi.mock('../../hooks/useGallery', () => ({ usePublicGallery: vi.fn() }));
vi.mock('../../hooks/usePublicLandingData', () => ({
  usePublicStats: vi.fn(),
  useRecentAchievements: vi.fn()
}));

describe('LandingPage statistics', () => {
  beforeEach(() => {
    vi.mocked(usePublicStats).mockReturnValue({
      data: { total_competitions: 20, active_competitions: 4, total_achievements: 3, most_active_program_study: 'Informatika' },
      isPending: false,
      isError: false
    });
    vi.mocked(usePublicCompetitions).mockReturnValue({ isPending: true, isError: false });
    vi.mocked(useRecentAchievements).mockReturnValue({ data: [], isPending: true, isError: false });
    vi.mocked(usePublicGallery).mockReturnValue({ data: [], isPending: true, isError: false });
  });

  it('distinguishes all competitions from currently active competitions', () => {
    render(<MemoryRouter><LandingPage /></MemoryRouter>);

    expect(screen.getByText('Total Kompetisi').parentElement).toHaveTextContent('20');
    expect(screen.getByText('Kompetisi Aktif').parentElement).toHaveTextContent('4');
  });
});

import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import ExploreCompetitionPage from './ExploreCompetitionPage';
import { usePublicCategories, usePublicCompetitions } from '../../hooks/usePublicCompetitions';

vi.mock('../../hooks/usePublicCompetitions', () => ({
  usePublicCategories: vi.fn(),
  usePublicCompetitions: vi.fn()
}));

describe('ExploreCompetitionPage', () => {
  beforeEach(() => {
    vi.mocked(usePublicCategories).mockReturnValue({ data: [], isError: false });
    vi.mocked(usePublicCompetitions).mockReturnValue({
      data: { data: [], meta: { page: 1, total: 0, totalPages: 0 } },
      isPending: false,
      isError: false,
      isFetching: false
    });
  });

  it('explains that no registration-open competitions are currently available', () => {
    render(
      <MemoryRouter initialEntries={['/competitions']}>
        <ExploreCompetitionPage />
      </MemoryRouter>
    );

    expect(screen.getByText(
      'Belum ada kompetisi yang sedang dibuka untuk pendaftaran saat ini. Silakan cek kembali nanti.'
    )).toBeInTheDocument();
    expect(usePublicCompetitions).toHaveBeenCalledWith(expect.objectContaining({
      page: 1,
      limit: 9,
      sort: 'newest'
    }));
    expect(usePublicCompetitions.mock.calls[0][0]).not.toHaveProperty('deadline_before');
  });

  it('keeps the filtered empty state when an Explore filter is active', () => {
    render(
      <MemoryRouter initialEntries={['/competitions?level=Regional']}>
        <ExploreCompetitionPage />
      </MemoryRouter>
    );

    expect(screen.getByText('Tidak ada kompetisi yang cocok dengan filter.')).toBeInTheDocument();
    expect(screen.getByText('Coba ubah kata pencarian atau reset filter.')).toBeInTheDocument();
  });
});

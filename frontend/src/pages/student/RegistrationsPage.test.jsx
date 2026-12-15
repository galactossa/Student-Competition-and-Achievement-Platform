import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useMyRegistrations } from '../../hooks/useRegistrations';
import StudentRegistrationsPage from './RegistrationsPage';

vi.mock('../../hooks/useRegistrations', () => ({
  useMyRegistrations: vi.fn()
}));

describe('StudentRegistrationsPage', () => {
  beforeEach(() => {
    vi.mocked(useMyRegistrations).mockReset();
  });

  it('shows the student registrations and their status', () => {
    vi.mocked(useMyRegistrations).mockReturnValue({
      isPending: false,
      isError: false,
      data: [{
        id: 4,
        competition_id: 9,
        participation_type: 'individual',
        registered_at: '2026-12-10T10:00:00.000Z',
        status: 'confirmed',
        competition: { name: 'Kompetisi Nasional' }
      }]
    });

    render(<StudentRegistrationsPage />);

    expect(screen.getByRole('heading', { name: 'Lomba Saya' })).toBeInTheDocument();
    expect(screen.getByText('Kompetisi Nasional')).toBeInTheDocument();
    expect(screen.getByText('Dikonfirmasi')).toBeInTheDocument();
  });
});

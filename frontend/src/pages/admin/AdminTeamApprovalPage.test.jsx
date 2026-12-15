import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useAdminTeams, useUpdateTeamStatus } from '../../hooks/useTeams';
import AdminTeamApprovalPage from './AdminTeamApprovalPage';

vi.mock('../../hooks/useTeams', () => ({
  useAdminTeams: vi.fn(),
  useUpdateTeamStatus: vi.fn()
}));

describe('AdminTeamApprovalPage', () => {
  const mutate = vi.fn();

  beforeEach(() => {
    vi.mocked(useAdminTeams).mockReset();
    vi.mocked(useUpdateTeamStatus).mockReset();
    mutate.mockReset();
    vi.mocked(useAdminTeams).mockReturnValue({
      isPending: false,
      isError: false,
      data: [{
        id: 8,
        name: 'Tim Inovator',
        team_code: 'TEAM-IF-2026-001',
        status: 'pending_approval',
        competition: { name: 'Kompetisi Nasional' },
        leader: { name: 'Ketua', student: { nim: '20241044' } },
        members: [{ id: 44, name: 'Ketua' }, { id: 45, name: 'Anggota' }]
      }]
    });
    vi.mocked(useUpdateTeamStatus).mockReturnValue({ mutate, isPending: false });
  });

  it('menampilkan tim yang menunggu dan dapat menyetujuinya', () => {
    render(<AdminTeamApprovalPage />);

    expect(screen.getByText('Tim Inovator')).toBeInTheDocument();
    expect(screen.getByText('Kompetisi Nasional')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Setujui' }));

    expect(mutate).toHaveBeenCalledWith({ id: 8, status: 'approved' });
  });
});

import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { AuthContext } from '../../contexts/AuthContext';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import StudentCreateTeamPage from './StudentCreateTeamPage';
import StudentInvitationsPage from './StudentInvitationsPage';
import StudentTeamsPage from './StudentTeamsPage';

const teamMocks = vi.hoisted(() => ({
  create: vi.fn(),
  invite: vi.fn(),
  respond: vi.fn(),
  teams: [],
  invitations: []
}));

vi.mock('../../hooks/useTeams', () => ({
  useCreateTeam: () => ({ mutate: teamMocks.create, isPending: false }),
  useInviteTeamMember: () => ({ mutate: teamMocks.invite, isPending: false }),
  useMyTeams: () => ({ data: teamMocks.teams, isPending: false, isError: false }),
  useMyInvitations: () => ({ data: teamMocks.invitations, isPending: false, isError: false }),
  useRespondToInvitation: () => ({ mutate: teamMocks.respond, isPending: false })
}));

describe('Student team pages', () => {
  beforeEach(() => {
    teamMocks.create.mockReset();
    teamMocks.invite.mockReset();
    teamMocks.respond.mockReset();
    teamMocks.teams = [];
    teamMocks.invitations = [];
  });

  it('creates a team for the logged-in leader and invites an email', () => {
    teamMocks.create.mockImplementation((_data, options) => options.onSuccess({
      id: 11,
      team_code: 'TEAM-IF-2026-001'
    }));
    teamMocks.invite.mockImplementation((_data, options) => options.onSuccess());

    render(
      <MemoryRouter initialEntries={['/student/teams/create?competition_id=8']}>
        <AuthContext.Provider value={{
          user: { id: 44, role: 'mahasiswa' },
          loading: false
        }}>
          <Routes>
            <Route path="/student/teams/create" element={<StudentCreateTeamPage />} />
          </Routes>
        </AuthContext.Provider>
      </MemoryRouter>
    );

    fireEvent.change(screen.getByLabelText('Nama Tim'), { target: { value: 'Tim Inovator' } });
    fireEvent.click(screen.getByRole('button', { name: 'Buat Tim' }));

    expect(teamMocks.create).toHaveBeenCalledWith({
      competition_id: 8,
      name: 'Tim Inovator',
      leader_id: 44
    }, expect.any(Object));
    expect(screen.getByText('TEAM-IF-2026-001')).toBeInTheDocument();

    fireEvent.change(screen.getByPlaceholderText('NIM atau email'), {
      target: { value: 'member@scap.test' }
    });
    fireEvent.click(screen.getByRole('button', { name: 'Kirim Undangan' }));

    expect(teamMocks.invite).toHaveBeenCalledWith({
      teamId: 11,
      data: { email: 'member@scap.test' }
    }, expect.any(Object));
  });

  it('shows teams and invitation responses for the student', () => {
    teamMocks.teams = [{
      id: 8,
      name: 'Tim Inovator',
      team_code: 'TEAM-IF-2026-001',
      status: 'draft',
      my_role: 'leader',
      competition: { name: 'Kompetisi Nasional' },
      members: [{ id: 44, name: 'Ketua', TeamMember: { role: 'leader' } }]
    }];
    teamMocks.invitations = [{
      id: 14,
      status: 'pending',
      expired_at: '2027-01-01T10:00:00Z',
      team: { name: 'Tim Lain', competition: { name: 'Kompetisi Regional' } },
      inviter: { name: 'Pengundang' }
    }];

    const { rerender } = render(
      <MemoryRouter>
        <StudentTeamsPage />
      </MemoryRouter>
    );
    expect(screen.getByText('Tim Inovator')).toBeInTheDocument();
    expect(screen.getByText('Kompetisi Nasional')).toBeInTheDocument();

    rerender(
      <MemoryRouter>
        <StudentInvitationsPage />
      </MemoryRouter>
    );
    fireEvent.click(screen.getByRole('button', { name: 'Terima' }));
    expect(teamMocks.respond).toHaveBeenCalledWith({ id: 14, decision: 'accept' });
  });
});

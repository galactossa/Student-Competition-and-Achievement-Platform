import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthContext } from '../../contexts/AuthContext';
import TeamDetailPage from './TeamDetailPage';

const mocks = vi.hoisted(() => ({
  submit: vi.fn(),
  removeMember: vi.fn(),
  changeLeader: vi.fn(),
  updateTeam: vi.fn(),
  addDocument: vi.fn(),
  deleteDocument: vi.fn(),
  team: null
}));

vi.mock('../../hooks/useTeams', () => ({
  useMyTeams: () => ({ data: mocks.team ? [mocks.team] : [], isPending: false, isError: false }),
  useTeamDocuments: () => ({ data: [], isPending: false, isError: false }),
  useSubmitTeamForApproval: () => ({ mutate: mocks.submit, isPending: false }),
  useRemoveTeamMember: () => ({ mutate: mocks.removeMember, isPending: false }),
  useChangeTeamLeader: () => ({ mutate: mocks.changeLeader, isPending: false }),
  useUpdateTeam: () => ({ mutateAsync: mocks.updateTeam, isPending: false }),
  useAddTeamDocument: () => ({ mutateAsync: mocks.addDocument, isPending: false }),
  useDeleteTeamDocument: () => ({ mutate: mocks.deleteDocument, isPending: false })
}));

describe('Halaman Detail Tim', () => {
  beforeEach(() => {
    Object.values(mocks).forEach((value) => {
      if (typeof value === 'function') value.mockReset();
    });
    mocks.team = {
      id: 8,
      name: 'Tim Inovator',
      team_code: 'TEAM-IF-2026-001',
      status: 'draft',
      my_role: 'leader',
      members: [
        { id: 44, name: 'Ketua', TeamMember: { role: 'leader' } },
        { id: 45, name: 'Anggota', TeamMember: { role: 'member' } }
      ],
      mentorAssignments: [],
      submissions: []
    };
  });

  it('ketua dapat mengajukan tim dan mengelola anggota tim', () => {
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(true);
    render(
      <MemoryRouter initialEntries={['/student/teams/8']}>
        <AuthContext.Provider value={{ user: { id: 44, role: 'mahasiswa' } }}>
          <Routes><Route path="/student/teams/:id" element={<TeamDetailPage />} /></Routes>
        </AuthContext.Provider>
      </MemoryRouter>
    );

    fireEvent.click(screen.getByRole('button', { name: 'Ajukan Persetujuan' }));
    fireEvent.click(screen.getByRole('button', { name: 'Jadikan Ketua' }));
    fireEvent.click(screen.getByRole('button', { name: 'Hapus' }));

    expect(mocks.submit).toHaveBeenCalledWith(8);
    expect(mocks.changeLeader).toHaveBeenCalledWith({ teamId: 8, new_leader_id: 45 });
    expect(mocks.removeMember).toHaveBeenCalledWith({ teamId: 8, userId: 45 });
    expect(confirm).toHaveBeenCalledTimes(2);
    confirm.mockRestore();
  });

  it('menampilkan waktu catatan mentor dari nama atribut Sequelize', () => {
    mocks.team.mentorAssignments = [{
      mentor: { name: 'Mentor' },
      mentorNotes: [{
        id: 1,
        type: 'progress',
        content: 'Catatan kemajuan.',
        createdAt: '2026-11-04T12:00:00.000Z'
      }]
    }];

    render(
      <MemoryRouter initialEntries={['/student/teams/8']}>
        <AuthContext.Provider value={{ user: { id: 44, role: 'mahasiswa' } }}>
          <Routes><Route path="/student/teams/:id" element={<TeamDetailPage />} /></Routes>
        </AuthContext.Provider>
      </MemoryRouter>
    );

    expect(screen.getByText('Catatan kemajuan.')).toBeInTheDocument();
    expect(screen.getByText(/2026/, { selector: 'span' })).toBeInTheDocument();
    expect(screen.queryByText('Invalid Date')).not.toBeInTheDocument();
  });
});

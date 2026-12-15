import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthContext } from '../contexts/AuthContext';
import AdminMentorAssignmentPage from './admin/AdminMentorAssignmentPage';
import MentorDashboardPage from './admin/MentorDashboardPage';
import TeamDetailPage from './student/TeamDetailPage';
import { useMyTeams } from '../hooks/useTeams';
import {
  useAssignMentor,
  useAvailableMentors,
  useCreateMentorNote,
  useMentorAssignments,
  useMentorNotes,
  useMentorTeams,
  usePendingMentorTeams,
  useRemoveMentorAssignment
} from '../hooks/useMentors';

vi.mock('../hooks/useTeams', () => ({
  useMyTeams: vi.fn(),
  useTeamDocuments: () => ({ data: [], isPending: false, isError: false }),
  useSubmitTeamForApproval: () => ({ mutate: vi.fn(), isPending: false }),
  useRemoveTeamMember: () => ({ mutate: vi.fn(), isPending: false }),
  useChangeTeamLeader: () => ({ mutate: vi.fn(), isPending: false }),
  useUpdateTeam: () => ({ mutateAsync: vi.fn(), isPending: false }),
  useAddTeamDocument: () => ({ mutateAsync: vi.fn(), isPending: false }),
  useDeleteTeamDocument: () => ({ mutate: vi.fn(), isPending: false })
}));
vi.mock('../hooks/useMentors', () => ({
  useAssignMentor: vi.fn(),
  useAvailableMentors: vi.fn(),
  useCreateMentorNote: vi.fn(),
  useMentorAssignments: vi.fn(),
  useMentorNotes: vi.fn(),
  useMentorTeams: vi.fn(),
  usePendingMentorTeams: vi.fn(),
  useRemoveMentorAssignment: vi.fn()
}));

const team = {
  id: 8,
  name: 'Tim Inovator',
  team_code: 'TEAM-IF-2026-001',
  status: 'approved',
  competition: { name: 'Kompetisi Nasional' },
  members: [{ id: 21, name: 'Ketua Tim', TeamMember: { role: 'leader' } }],
  submissions: [{ id: 4, title: 'Prototipe', status: 'under_review', current_version: 2 }],
  mentorAssignments: [{
    mentor: { id: 31, name: 'Dosen Pembina', email: 'mentor@scap.test' },
    mentorNotes: [{
      id: 5,
      type: 'progress',
      content: 'Progress sudah baik.',
      created_at: '2026-12-15T00:00:00.000Z',
      author: { name: 'Dosen Pembina' }
    }]
  }]
};

function loaded(data) {
  return { isPending: false, isError: false, data };
}

describe('Mentor management pages', () => {
  const assign = vi.fn();
  const createNote = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(usePendingMentorTeams).mockReturnValue(loaded([team]));
    vi.mocked(useMentorAssignments).mockReturnValue(loaded([]));
    vi.mocked(useAvailableMentors).mockReturnValue(loaded([
      { id: 31, name: 'Dosen Pembina', email: 'mentor@scap.test', role: 'verifier' }
    ]));
    vi.mocked(useAssignMentor).mockReturnValue({ mutate: assign, isPending: false });
    vi.mocked(useMentorTeams).mockReturnValue(loaded([{ id: 9, team }]));
    vi.mocked(useMentorNotes).mockReturnValue(loaded(team.mentorAssignments[0].mentorNotes));
    vi.mocked(useCreateMentorNote).mockReturnValue({ mutate: createNote, isPending: false });
    vi.mocked(useRemoveMentorAssignment).mockReturnValue({ mutate: vi.fn(), isPending: false });
    vi.mocked(useMyTeams).mockReturnValue(loaded([team]));
  });

  it('memungkinkan admin memilih mentor untuk tim', () => {
    render(<AdminMentorAssignmentPage />);

    fireEvent.click(screen.getByRole('button', { name: 'Tentukan Mentor' }));
    fireEvent.change(screen.getByLabelText('Mentor'), { target: { value: '31' } });
    fireEvent.change(screen.getByLabelText('Catatan penugasan (opsional)'), {
      target: { value: 'Fokus pada rencana kerja.' }
    });
    fireEvent.click(screen.getByRole('button', { name: 'Simpan Penugasan' }));

    expect(assign).toHaveBeenCalledWith({
      teamId: team.id,
      data: { mentor_id: 31, notes: 'Fokus pada rencana kerja.' }
    }, expect.any(Object));
  });

  it('menampilkan perkembangan tim dan memungkinkan mentor mengirim evaluasi', () => {
    render(
      <MemoryRouter initialEntries={['/admin/mentor/teams/8']}>
        <Routes>
          <Route path="/admin/mentor/teams/:teamId" element={<MentorDashboardPage />} />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByText('Ketua Tim')).toBeInTheDocument();
    expect(screen.getByText('Prototipe')).toBeInTheDocument();
    expect(screen.getByText('Progress sudah baik.')).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Catatan atau evaluasi'), {
      target: { value: 'Perlu validasi tambahan.' }
    });
    fireEvent.change(screen.getByLabelText('Jenis catatan'), { target: { value: 'evaluation' } });
    fireEvent.click(screen.getByRole('button', { name: 'Simpan Catatan' }));

    expect(createNote).toHaveBeenCalledWith({
      content: 'Perlu validasi tambahan.',
      type: 'evaluation'
    }, expect.any(Object));
  });

  it('menampilkan mentor dan catatan pada detail tim mahasiswa', () => {
    render(
      <MemoryRouter initialEntries={['/student/teams/8']}>
        <AuthContext.Provider value={{ user: { id: 21, role: 'mahasiswa' } }}>
          <Routes>
            <Route path="/student/teams/:id" element={<TeamDetailPage />} />
          </Routes>
        </AuthContext.Provider>
      </MemoryRouter>
    );

    expect(screen.getByText('Dosen Pembina')).toBeInTheDocument();
    expect(screen.getByText('Progress sudah baik.')).toBeInTheDocument();
    expect(screen.getByText('Prototipe')).toBeInTheDocument();
  });
});

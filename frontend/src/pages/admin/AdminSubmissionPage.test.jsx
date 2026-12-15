import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import AdminSubmissionPage from './AdminSubmissionPage';

const mocks = vi.hoisted(() => ({
  updateStatus: vi.fn(),
  submissions: []
}));

vi.mock('../../hooks/useSubmissions', () => ({
  useAdminSubmissions: () => ({ data: mocks.submissions, isPending: false, isError: false }),
  useUpdateSubmissionStatus: () => ({ mutate: mocks.updateStatus, isPending: false })
}));

describe('Admin submission page', () => {
  beforeEach(() => {
    mocks.updateStatus.mockReset();
    mocks.submissions = [{
      id: 25,
      title: 'Prototipe Kampus',
      status: 'submitted',
      current_version: 1,
      created_at: '2026-12-01T10:00:00Z',
      competition: { name: 'Kompetisi Inovasi' },
      team: { name: 'Tim Inovator', team_code: 'TEAM-IF-2026-001', leader: { name: 'Ayu' } },
      versions: [{
        id: 33,
        version: 1,
        notes: '',
        created_at: '2026-12-01T10:00:00Z',
        file_url: '/uploads/submissions/file.pdf'
      }]
    }];
  });

  it('shows submissions and requires a revision note before changing status', () => {
    render(<AdminSubmissionPage />);
    expect(screen.getByText('Prototipe Kampus')).toBeInTheDocument();
    expect(screen.getByText('Tim Inovator')).toBeInTheDocument();
    expect(screen.getByText('Kompetisi Inovasi')).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText('Status karya Prototipe Kampus'), {
      target: { value: 'revision' }
    });
    const saveButton = screen.getByRole('button', { name: 'Simpan status' });
    expect(saveButton).toBeDisabled();
    fireEvent.change(screen.getByLabelText('Catatan revisi'), {
      target: { value: 'Mohon lengkapi hasil pengujian.' }
    });
    expect(saveButton).toBeEnabled();
    fireEvent.click(saveButton);

    expect(mocks.updateStatus).toHaveBeenCalledWith({
      id: 25,
      status: 'revision',
      revision_note: 'Mohon lengkapi hasil pengujian.'
    });
  });
});

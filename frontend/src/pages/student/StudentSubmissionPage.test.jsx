import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import StudentSubmissionPage from './StudentSubmissionPage';

const mocks = vi.hoisted(() => ({
  create: vi.fn(),
  update: vi.fn(),
  registrations: [],
  teams: [],
  submissions: []
}));

vi.mock('../../hooks/useRegistrations', () => ({
  useMyRegistrations: () => ({ data: mocks.registrations, isPending: false, isError: false })
}));
vi.mock('../../hooks/useTeams', () => ({
  useMyTeams: () => ({ data: mocks.teams, isPending: false, isError: false })
}));
vi.mock('../../hooks/useSubmissions', () => ({
  useCreateSubmission: () => ({ mutate: mocks.create, isPending: false }),
  useUpdateSubmission: () => ({ mutate: mocks.update, isPending: false }),
  useMySubmissions: () => ({ data: mocks.submissions, isPending: false, isError: false })
}));

describe('Student submission page', () => {
  beforeEach(() => {
    mocks.create.mockReset();
    mocks.update.mockReset();
    mocks.create.mockImplementation((_data, options) => options.onSuccess());
    mocks.update.mockImplementation((_data, options) => options.onSuccess());
    mocks.registrations = [{
      id: 1,
      competition_id: 8,
      user_id: 44,
      participation_type: 'individual',
      status: 'confirmed',
      competition: {
        id: 8,
        name: 'Kompetisi Inovasi',
        status: 'submission',
        submission_deadline: '2027-01-01T10:00:00Z'
      }
    }];
    mocks.teams = [];
    mocks.submissions = [];
  });

  it('creates a submission with a file for an eligible individual registration', () => {
    render(<StudentSubmissionPage />);
    fireEvent.click(screen.getByRole('button', { name: 'Upload Karya' }));
    fireEvent.change(screen.getByLabelText('Judul karya'), { target: { value: 'Aplikasi Kampus' } });
    const fileInput = screen.getByLabelText(/File karya/);
    fireEvent.change(fileInput, {
      target: { files: [new File(['%PDF-1.7'], 'karya.pdf', { type: 'application/pdf' })] }
    });
    expect(fileInput.files).toHaveLength(1);
    fireEvent.submit(fileInput.closest('form'));

    expect(mocks.create).toHaveBeenCalledTimes(1);
    const formData = mocks.create.mock.calls[0][0];
    expect(formData.get('competition_id')).toBe('8');
    expect(formData.get('title')).toBe('Aplikasi Kampus');
    expect(formData.get('file').name).toBe('karya.pdf');
  });

  it('lets only a team leader upload for an approved team', () => {
    mocks.registrations = [];
    mocks.teams = [{
      id: 12,
      name: 'Tim Inovator',
      status: 'approved',
      my_role: 'member',
      competition: {
        id: 8,
        name: 'Kompetisi Inovasi',
        status: 'registration_closed',
        submission_deadline: '2027-01-01T10:00:00Z'
      }
    }];

    render(<StudentSubmissionPage />);
    expect(screen.getByText('Hanya ketua tim yang dapat mengunggah')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Upload Karya' })).not.toBeInTheDocument();
  });

  it('blocks submissions for a team awaiting admin approval', () => {
    mocks.registrations = [];
    mocks.teams = [{
      id: 12,
      name: 'Tim Inovator',
      status: 'pending_approval',
      my_role: 'leader',
      competition: {
        id: 8,
        name: 'Kompetisi Inovasi',
        status: 'submission',
        submission_deadline: '2027-01-01T10:00:00Z'
      }
    }];

    render(<StudentSubmissionPage />);

    expect(screen.getByText('Menunggu Persetujuan Admin')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Upload Karya' })).not.toBeInTheDocument();
  });

  it('blocks individual submissions until registration is confirmed', () => {
    mocks.registrations = [{
      id: 1,
      competition_id: 8,
      user_id: 44,
      participation_type: 'individual',
      status: 'registered',
      competition: {
        id: 8,
        name: 'Kompetisi Inovasi',
        status: 'submission',
        submission_deadline: '2027-01-01T10:00:00Z'
      }
    }];

    render(<StudentSubmissionPage />);

    expect(screen.getByText('Menunggu konfirmasi pendaftaran')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Upload Karya' })).not.toBeInTheDocument();
  });
});

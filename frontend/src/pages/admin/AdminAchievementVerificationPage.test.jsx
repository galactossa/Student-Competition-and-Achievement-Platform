import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import AdminAchievementVerificationPage from './AdminAchievementVerificationPage';

const mocks = vi.hoisted(() => ({
  verify: vi.fn(),
  getPrivateDocument: vi.fn(),
  achievements: []
}));

vi.mock('../../hooks/useAchievements', () => ({
  useAchievementsForVerification: () => ({
    data: mocks.achievements,
    isPending: false,
    isError: false
  }),
  useVerifyAchievement: () => ({ mutate: mocks.verify, isPending: false })
}));
vi.mock('../../api/achievementApi', () => ({
  achievementApi: { getPrivateDocument: mocks.getPrivateDocument }
}));

describe('Admin achievement verification page', () => {
  beforeEach(() => {
    mocks.verify.mockReset();
    mocks.getPrivateDocument.mockReset();
    mocks.getPrivateDocument.mockRejectedValue(new Error('Preview unavailable in test'));
    mocks.achievements = [{
      id: 25,
      status: 'submitted',
      submitted_at: '2026-12-01T10:00:00Z',
      level: 'Nasional',
      organizer: 'Penyelenggara',
      date: '2026-10-12',
      user: { name: 'Ayu', email: 'ayu@example.test', student: { nim: '12345', program_studi: 'Informatika' } },
      competition: { name: 'Kompetisi Inovasi' },
      result: { title: 'Juara 1 Inovasi', result_type: 'winner', position: 1 }
    }];
  });

  it('opens claim details and requires a note for revision', () => {
    render(<AdminAchievementVerificationPage />);
    expect(screen.getByText('Ayu')).toBeInTheDocument();
    expect(screen.getByText('Kompetisi Inovasi')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Lihat Detail' }));

    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByText('Sertifikat')).toBeInTheDocument();
    const revisionButton = screen.getByRole('button', { name: 'Minta Revisi' });
    expect(revisionButton).toBeDisabled();
    fireEvent.change(screen.getByLabelText('Catatan verifikasi'), {
      target: { value: 'Mohon unggah sertifikat yang terbaca.' }
    });
    fireEvent.click(revisionButton);

    expect(mocks.verify).toHaveBeenCalledWith({
      id: 25,
      action: 'revision',
      notes: 'Mohon unggah sertifikat yang terbaca.'
    }, expect.any(Object));
    expect(mocks.getPrivateDocument).toHaveBeenCalledWith(25, 'certificate');
    expect(mocks.getPrivateDocument).toHaveBeenCalledWith(25, 'evidence');
  });
});

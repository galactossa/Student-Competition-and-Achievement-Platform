import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import StudentAchievementPage from './StudentAchievementPage';

const mocks = vi.hoisted(() => ({
  create: vi.fn(),
  resubmit: vi.fn(),
  registrations: [],
  achievements: []
}));

vi.mock('../../hooks/useAchievements', () => ({
  useAchievementCompetitions: () => ({
    data: [{ id: 8, name: 'Kompetisi Inovasi' }],
    isPending: false,
    isError: false
  }),
  useMyAchievements: () => ({ data: mocks.achievements, isPending: false, isError: false }),
  useCreateAchievement: () => ({ mutate: mocks.create, isPending: false }),
  useResubmitAchievement: () => ({ mutate: mocks.resubmit, isPending: false })
}));
vi.mock('../../hooks/useRegistrations', () => ({
  useMyRegistrations: () => ({ data: mocks.registrations, isPending: false, isError: false })
}));
describe('Student achievement page', () => {
  beforeEach(() => {
    mocks.create.mockReset();
    mocks.resubmit.mockReset();
    mocks.create.mockImplementation((_data, options) => options.onSuccess());
    mocks.resubmit.mockImplementation((_data, options) => options.onSuccess());
    mocks.registrations = [{
      competition_id: 8,
      status: 'confirmed'
    }];
    mocks.achievements = [];
  });

  it('submits a new achievement claim with certificate and evidence', () => {
    render(<StudentAchievementPage />);
    fireEvent.click(screen.getByRole('button', { name: 'Klaim Prestasi Baru' }));
    fireEvent.change(screen.getByLabelText('Kompetisi'), { target: { value: '8' } });
    fireEvent.change(screen.getByLabelText('Nama prestasi / hasil'), { target: { value: 'Juara 1 Inovasi' } });
    fireEvent.change(screen.getByLabelText('Tingkat kompetisi'), { target: { value: 'Nasional' } });
    fireEvent.change(screen.getByLabelText('Penyelenggara'), { target: { value: 'Kampus' } });
    fireEvent.change(screen.getByLabelText('Tanggal prestasi'), { target: { value: '2026-10-12' } });
    fireEvent.change(screen.getByLabelText('Hasil'), { target: { value: 'winner' } });
    fireEvent.change(screen.getByLabelText(/Posisi juara/), { target: { value: '1' } });
    fireEvent.change(screen.getByLabelText(/Sertifikat/), {
      target: { files: [new File(['%PDF-1.7'], 'certificate.pdf', { type: 'application/pdf' })] }
    });
    fireEvent.change(screen.getByLabelText(/Bukti pendukung/), {
      target: { files: [new File(['evidence'], 'evidence.png', { type: 'image/png' })] }
    });
    fireEvent.submit(screen.getByRole('dialog').querySelector('form'));

    expect(mocks.create).toHaveBeenCalledTimes(1);
    const formData = mocks.create.mock.calls[0][0];
    expect(formData.get('competition_id')).toBe('8');
    expect(formData.get('result_title')).toBe('Juara 1 Inovasi');
    expect(formData.get('result_type')).toBe('winner');
    expect(formData.get('position')).toBe('1');
    expect(formData.get('certificate_file').name).toBe('certificate.pdf');
    expect(formData.get('evidence_file').name).toBe('evidence.png');
  });

  it('shows only competitions with an eligible registration', () => {
    mocks.registrations = [{
      competition_id: 8,
      status: 'registered'
    }];
    render(<StudentAchievementPage />);
    fireEvent.click(screen.getByRole('button', { name: 'Klaim Prestasi Baru' }));

    expect(screen.queryByRole('option', { name: 'Kompetisi Inovasi' })).not.toBeInTheDocument();
    expect(screen.getByText('Belum ada kompetisi yang memenuhi syarat klaim.')).toBeInTheDocument();
  });

  it('shows claim status and allows resubmitting a revision-required certificate', () => {
    mocks.achievements = [{
      id: 25,
      competition_id: 8,
      status: 'revision_required',
      level: 'Nasional',
      organizer: 'Kampus',
      date: '2026-10-12',
      result: { title: 'Juara 1 Inovasi', result_type: 'winner', position: 1 },
      competition: { name: 'Kompetisi Inovasi' },
      verifications: [{ action: 'revision', notes: 'Sertifikat kurang terbaca.' }]
    }, {
      id: 26,
      status: 'verified',
      skkm_points: 100,
      result: { title: 'Finalis' },
      competition: { name: 'Kompetisi Lain' },
      verifications: []
    }];
    render(<StudentAchievementPage />);

    expect(screen.getByText('Perlu revisi')).toBeInTheDocument();
    expect(screen.getByText('Terverifikasi')).toBeInTheDocument();
    expect(screen.getByText(/Catatan admin:/)).toHaveTextContent('Sertifikat kurang terbaca.');
    fireEvent.click(screen.getByRole('button', { name: 'Unggah Ulang Sertifikat' }));
    fireEvent.change(screen.getByLabelText(/Sertifikat/), {
      target: { files: [new File(['%PDF-1.7 corrected'], 'corrected.pdf', { type: 'application/pdf' })] }
    });
    fireEvent.submit(screen.getByRole('dialog').querySelector('form'));

    expect(mocks.resubmit).toHaveBeenCalledTimes(1);
    const { id, formData } = mocks.resubmit.mock.calls[0][0];
    expect(id).toBe(25);
    expect(formData.get('competition_id')).toBe('8');
    expect(formData.get('certificate_file').name).toBe('corrected.pdf');
    expect(formData.get('evidence_file')).toBeNull();
  });
});

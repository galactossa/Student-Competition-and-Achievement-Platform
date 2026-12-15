import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { analyticsApi } from '../../api/analyticsApi';
import { auditLogApi } from '../../api/auditLogApi';
import AnalyticsPage from './AnalyticsPage';
import AuditLogsPage from './AuditLogsPage';

vi.mock('../../api/analyticsApi', () => ({ analyticsApi: { getOverview: vi.fn() } }));
vi.mock('../../api/auditLogApi', () => ({ auditLogApi: { list: vi.fn() } }));

function renderWithQuery(element) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(<QueryClientProvider client={queryClient}>{element}</QueryClientProvider>);
}

describe('Halaman analitik dan log audit', () => {
  beforeEach(() => vi.clearAllMocks());

  it('menampilkan ringkasan agregat dan peringkat SKKM', async () => {
    vi.mocked(analyticsApi.getOverview).mockResolvedValue({ data: { data: {
      totals: { verified_achievements: 1, student_count: 1, total_skkm_points: 100 },
      by_year: [{ year: '2026', total: 1 }],
      by_program: [{ program_studi: 'Informatika', total: 1 }],
      by_category: [{ category: 'Teknologi', total: 1 }],
      by_level: [{ level: 'Nasional', total: 1 }],
      student_ranking: [{ user_id: 1, name: 'Mahasiswa Satu', program_studi: 'Informatika', verified_achievements: 1, skkm_points: 100 }]
    } } });
    renderWithQuery(<AnalyticsPage />);

    expect(await screen.findByText('Analitik Prestasi')).toBeInTheDocument();
    expect(screen.getByText('Mahasiswa Satu')).toBeInTheDocument();
    expect(screen.getByText('Peringkat Mahasiswa berdasarkan Poin SKKM')).toBeInTheDocument();
  });

  it('memuat dan memfilter daftar log audit', async () => {
    vi.mocked(auditLogApi.list).mockResolvedValue({ data: { data: {
      items: [{ id: 8, created_at: '2026-12-15T10:00:00Z', action: 'create', model_type: 'Team', model_id: 3, ip_address: '127.0.0.1', user: { name: 'Admin SCAP', email: 'admin@scap.test' } }],
      meta: { page: 1, limit: 20, total: 1, totalPages: 1 }
    } } });
    renderWithQuery(<AuditLogsPage />);

    expect(await screen.findByText('Admin SCAP')).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Tindakan'), { target: { value: 'create' } });
    fireEvent.click(screen.getByRole('button', { name: 'Terapkan Filter' }));

    await waitFor(() => expect(auditLogApi.list).toHaveBeenLastCalledWith(expect.objectContaining({ action: 'create', page: 1 })));
  });
});

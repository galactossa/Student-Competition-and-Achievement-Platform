import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import StudentCalendarPage from './StudentCalendarPage';
import {
  useCalendarCompetitions,
  useCalendarEvents,
  useCreateCalendarEvent,
  useDeleteCalendarEvent
} from '../../hooks/useCalendar';

vi.mock('../../hooks/useCalendar', () => ({
  useCalendarCompetitions: vi.fn(),
  useCalendarEvents: vi.fn(),
  useCreateCalendarEvent: vi.fn(),
  useDeleteCalendarEvent: vi.fn()
}));

describe('StudentCalendarPage', () => {
  const createEvent = vi.fn();
  const deleteEvent = vi.fn();
  const eventDate = new Date(new Date().getFullYear(), new Date().getMonth(), 15, 12).toISOString();

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(useCalendarEvents).mockReturnValue({
      isPending: false,
      isError: false,
      data: [{
        id: 4,
        competition_id: 7,
        competition: { name: 'Kompetisi Contoh' },
        event_type: 'custom',
        title: 'Persiapan presentasi',
        event_date: eventDate,
        notes: 'Siapkan slide',
        is_auto: false
      }]
    });
    vi.mocked(useCalendarCompetitions).mockReturnValue({
      isPending: false,
      isError: false,
      data: [{
        id: 7,
        name: 'Kompetisi Contoh',
        saved_event_types: []
      }]
    });
    vi.mocked(useCreateCalendarEvent).mockReturnValue({ mutate: createEvent, isPending: false });
    vi.mocked(useDeleteCalendarEvent).mockReturnValue({ mutate: deleteEvent, isPending: false });
  });

  it('opens event details and removes a personal event', () => {
    render(<StudentCalendarPage />);

    fireEvent.click(screen.getByRole('button', { name: 'Persiapan presentasi' }));
    expect(screen.getByRole('dialog')).toHaveTextContent('Siapkan slide');
    fireEvent.click(screen.getByRole('button', { name: 'Hapus Event' }));

    expect(deleteEvent).toHaveBeenCalledWith(4, expect.any(Object));
  });

  it('creates a personal calendar event and prevents duplicate competition event types', () => {
    vi.mocked(useCalendarEvents).mockReturnValue({
      isPending: false,
      isError: false,
      data: [{
        id: 3,
        competition_id: 7,
        competition: { name: 'Kompetisi Contoh' },
        event_type: 'registration',
        title: 'Deadline pendaftaran',
        event_date: eventDate,
        is_auto: true
      }]
    });
    render(<StudentCalendarPage />);
    fireEvent.click(screen.getByRole('button', { name: 'Tambah Event' }));
    fireEvent.change(screen.getByLabelText('Kompetisi'), { target: { value: '7' } });
    fireEvent.change(screen.getByLabelText('Tanggal'), { target: { value: '2027-01-12' } });
    fireEvent.change(screen.getByLabelText('Judul'), { target: { value: 'Latihan presentasi' } });
    fireEvent.click(screen.getByRole('button', { name: 'Simpan Event' }));

    expect(createEvent).toHaveBeenCalledWith(expect.objectContaining({
      competition_id: 7,
      event_type: 'custom',
      title: 'Latihan presentasi',
      event_date: expect.any(String)
    }), expect.any(Object));

    fireEvent.change(screen.getByLabelText('Jenis event'), { target: { value: 'registration' } });
    expect(screen.getByRole('button', { name: 'Simpan Event' })).toBeDisabled();
  });
});

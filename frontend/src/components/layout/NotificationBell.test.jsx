import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import NotificationBell from './NotificationBell';
import {
  useMarkAllNotificationsRead,
  useMarkNotificationRead,
  useNotifications,
  useUnreadNotificationCount
} from '../../hooks/useNotifications';
import useAuth from '../../hooks/useAuth';

vi.mock('../../hooks/useAuth', () => ({ default: vi.fn() }));
vi.mock('../../hooks/useNotifications', () => ({
  useMarkAllNotificationsRead: vi.fn(),
  useMarkNotificationRead: vi.fn(),
  useNotifications: vi.fn(),
  useUnreadNotificationCount: vi.fn()
}));

describe('NotificationBell', () => {
  const markRead = vi.fn();
  const markAllRead = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(useAuth).mockReturnValue({ user: { role: 'mahasiswa' } });
    vi.mocked(useNotifications).mockReturnValue({
      isError: false,
      data: [{
        id: 8,
        title: 'Undangan tim',
        message: 'Anda diundang ke Tim Inovator.',
        type: 'team_invitation',
        is_read: false,
        created_at: '2026-12-15T00:00:00.000Z',
        data: { link: '/student/invitations' }
      }]
    });
    vi.mocked(useUnreadNotificationCount).mockReturnValue({ data: 1 });
    vi.mocked(useMarkNotificationRead).mockReturnValue({
      mutate: (id, options) => {
        markRead(id);
        options.onSuccess();
      }
    });
    vi.mocked(useMarkAllNotificationsRead).mockReturnValue({
      mutate: () => markAllRead(),
      isPending: false
    });
  });

  it('shows unread count and marks a notification read before navigating', () => {
    render(
      <MemoryRouter initialEntries={['/student/dashboard']}>
        <NotificationBell />
        <Routes>
          <Route path="/student/dashboard" element={<p>Dashboard mahasiswa</p>} />
          <Route path="/student/invitations" element={<p>Halaman undangan</p>} />
        </Routes>
      </MemoryRouter>
    );

    fireEvent.click(screen.getByRole('button', { name: 'Notifikasi, 1 belum dibaca' }));
    fireEvent.click(screen.getByRole('button', { name: /Undangan tim/ }));

    expect(markRead).toHaveBeenCalledWith(8);
    expect(screen.getByText('Halaman undangan')).toBeInTheDocument();
  });

  it('can mark all notifications as read from the dropdown', () => {
    render(
      <MemoryRouter>
        <NotificationBell />
      </MemoryRouter>
    );

    fireEvent.click(screen.getByRole('button', { name: 'Notifikasi, 1 belum dibaca' }));
    fireEvent.click(screen.getByRole('button', { name: 'Tandai Semua Sudah Dibaca' }));

    expect(markAllRead).toHaveBeenCalledOnce();
  });
});

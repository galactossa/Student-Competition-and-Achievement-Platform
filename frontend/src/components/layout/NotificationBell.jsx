import { useState } from 'react';
import { Bell } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import useAuth from '../../hooks/useAuth';
import {
  useMarkAllNotificationsRead,
  useMarkNotificationRead,
  useNotifications,
  useUnreadNotificationCount
} from '../../hooks/useNotifications';

function notificationsPath(role) {
  return role === 'mahasiswa' ? '/student/notifications' : '/admin/notifications';
}

function formatTime(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '' : date.toLocaleString('id-ID');
}

function internalLink(notification) {
  const link = notification.data?.link;
  return typeof link === 'string' && link.startsWith('/') && !link.startsWith('//')
    ? link
    : null;
}

export default function NotificationBell() {
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const { user } = useAuth();
  const notificationsQuery = useNotifications();
  const unreadQuery = useUnreadNotificationCount();
  const markRead = useMarkNotificationRead();
  const markAllRead = useMarkAllNotificationsRead();
  const notifications = notificationsQuery.data || [];
  const unreadCount = Number(unreadQuery.data || 0);

  function openNotification(notification) {
    const link = internalLink(notification);
    const continueToLink = () => {
      setOpen(false);
      if (link) navigate(link);
    };
    if (notification.is_read) {
      continueToLink();
      return;
    }
    markRead.mutate(notification.id, { onSuccess: continueToLink });
  }

  return (
    <div className="relative">
      <button
        type="button"
        aria-label={`Notifikasi${unreadCount ? `, ${unreadCount} belum dibaca` : ''}`}
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
        className="relative rounded-lg p-2 text-slate-600 transition hover:bg-slate-100"
      >
        <Bell size={20} />
        {unreadCount > 0 && (
          <span className="absolute -right-0.5 -top-0.5 flex min-h-4 min-w-4 items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-bold leading-none text-white">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <section aria-label="Notifikasi terbaru" className="absolute right-0 top-full z-40 mt-2 w-[min(22rem,calc(100vw-2rem))] overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl">
          <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
            <h2 className="font-semibold text-slate-900">Notifikasi</h2>
            <button
              type="button"
              onClick={() => markAllRead.mutate()}
              disabled={unreadCount === 0 || markAllRead.isPending}
              className="text-xs font-semibold text-indigo-700 hover:underline disabled:cursor-not-allowed disabled:text-slate-400"
            >
              Tandai Semua Sudah Dibaca
            </button>
          </div>
          {notificationsQuery.isError ? (
            <p role="alert" className="px-4 py-6 text-sm text-rose-700">Notifikasi gagal dimuat.</p>
          ) : notificationsQuery.isPending ? (
            <p className="px-4 py-6 text-center text-sm text-slate-500">Memuat notifikasi...</p>
          ) : notifications.length === 0 ? (
            <p className="px-4 py-6 text-center text-sm text-slate-500">Belum ada notifikasi.</p>
          ) : (
            <ul className="max-h-96 divide-y divide-slate-100 overflow-y-auto">
              {notifications.slice(0, 6).map((notification) => (
                <li key={notification.id}>
                  <button
                    type="button"
                    onClick={() => openNotification(notification)}
                    className={`w-full px-4 py-3 text-left transition hover:bg-indigo-50 ${notification.is_read ? 'bg-white' : 'bg-indigo-50/70'}`}
                  >
                    <span className="flex items-start gap-2">
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-semibold text-slate-900">{notification.title}</span>
                        <span className="mt-1 block text-xs leading-relaxed text-slate-600">{notification.message}</span>
                        <span className="mt-1.5 block text-[11px] text-slate-400">{formatTime(notification.created_at)}</span>
                      </span>
                      {!notification.is_read && <span aria-label="Belum dibaca" className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-indigo-600" />}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
          <Link
            to={notificationsPath(user?.role)}
            onClick={() => setOpen(false)}
            className="block border-t border-slate-100 px-4 py-3 text-center text-sm font-semibold text-indigo-700 hover:bg-slate-50"
          >
            Lihat Semua
          </Link>
        </section>
      )}
    </div>
  );
}

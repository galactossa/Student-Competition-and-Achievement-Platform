import { Link, useNavigate } from 'react-router-dom';
import Card from '../components/ui/Card';
import Spinner from '../components/ui/Spinner';
import useAuth from '../hooks/useAuth';
import { useMarkAllNotificationsRead, useMarkNotificationRead, useNotifications, useUnreadNotificationCount } from '../hooks/useNotifications';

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

export default function NotificationsPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const notificationsQuery = useNotifications();
  const unreadQuery = useUnreadNotificationCount();
  const markRead = useMarkNotificationRead();
  const markAllRead = useMarkAllNotificationsRead();

  if (notificationsQuery.isPending) return <Spinner label="Memuat notifikasi..." />;
  if (notificationsQuery.isError) {
    return <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">Notifikasi gagal dimuat.</p>;
  }

  async function openNotification(notification) {
    const link = internalLink(notification);
    if (notification.is_read) {
      if (link) navigate(link);
      return;
    }
    markRead.mutate(notification.id, {
      onSuccess: () => {
        if (link) navigate(link);
      }
    });
  }

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-indigo-600">Pemberitahuan</p>
          <h1 className="mt-1 text-2xl font-bold text-slate-900">Notifikasi</h1>
          <p className="mt-2 text-sm text-slate-600">{Number(unreadQuery.data || 0)} belum dibaca</p>
        </div>
        <button
          type="button"
          onClick={() => markAllRead.mutate()}
          disabled={!unreadQuery.data || markAllRead.isPending}
          className="text-sm font-semibold text-indigo-700 hover:underline disabled:cursor-not-allowed disabled:text-slate-400"
        >
          Tandai Semua Sudah Dibaca
        </button>
      </header>
      {notificationsQuery.data.length === 0 ? (
        <Card className="py-12 text-center text-sm text-slate-500">Belum ada notifikasi.</Card>
      ) : (
        <div className="space-y-3">
          {notificationsQuery.data.map((notification) => (
            <Card key={notification.id} className={notification.is_read ? '' : 'border-indigo-200 bg-indigo-50/50'}>
              <button type="button" className="w-full text-left" onClick={() => openNotification(notification)}>
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <h2 className="font-semibold text-slate-900">{notification.title}</h2>
                  <time className="text-xs text-slate-500">{formatTime(notification.created_at)}</time>
                </div>
                <p className="mt-2 text-sm leading-relaxed text-slate-700">{notification.message}</p>
                {!notification.is_read && <span className="mt-2 inline-block text-xs font-semibold text-indigo-700">Belum dibaca</span>}
              </button>
            </Card>
          ))}
        </div>
      )}
      <Link to={user?.role === 'mahasiswa' ? '/student/dashboard' : '/admin/dashboard'} className="inline-flex text-sm font-semibold text-indigo-700 hover:underline">
        Kembali ke Dashboard
      </Link>
    </div>
  );
}

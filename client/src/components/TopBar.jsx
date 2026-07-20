import { useEffect, useState } from 'react';
import { Bell, LogOut } from 'lucide-react';
import { useProfile } from '../contexts/ProfileContext';
import { api } from '../lib/api';
import { formatRelative } from '../lib/time';

export default function TopBar() {
  const { profile, signOut } = useProfile();
  const [notifications, setNotifications] = useState([]);
  const [open, setOpen] = useState(false);

  const loadNotifications = () => {
    api
      .get('/notifications')
      .then(setNotifications)
      .catch(() => setNotifications([]));
  };

  useEffect(() => {
    loadNotifications();
    const interval = setInterval(loadNotifications, 30000);
    return () => clearInterval(interval);
  }, []);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const markAllRead = async () => {
    await api.put('/notifications/read-all');
    loadNotifications();
  };

  return (
    <header className="h-16 border-b border-border bg-bg-secondary flex items-center justify-end gap-4 px-6 shrink-0">
      <div className="relative">
        <button
          onClick={() => {
            setOpen((v) => !v);
            if (!open && unreadCount > 0) markAllRead();
          }}
          className="relative p-2 rounded-lg hover:bg-bg-tertiary text-text-muted"
        >
          <Bell size={18} />
          {unreadCount > 0 && (
            <span className="absolute -top-0.5 -right-0.5 h-4 w-4 text-[10px] flex items-center justify-center bg-status-faulted text-white rounded-full">
              {unreadCount}
            </span>
          )}
        </button>
        {open && (
          <div className="absolute right-0 mt-2 w-80 bg-bg-tertiary border border-border rounded-lg shadow-lg z-20 max-h-96 overflow-y-auto">
            {notifications.length === 0 ? (
              <div className="p-4 text-sm text-text-muted">No notifications.</div>
            ) : (
              notifications.map((n) => (
                <div key={n.id} className="px-4 py-3 border-b border-border last:border-b-0">
                  <div className="text-sm font-medium text-text-primary">{n.title}</div>
                  <div className="text-sm text-text-muted">{n.body}</div>
                  <div className="text-xs text-text-muted mt-1">{formatRelative(n.created_at)}</div>
                </div>
              ))
            )}
          </div>
        )}
      </div>

      <div className="flex items-center gap-3">
        <div className="text-right">
          <div className="text-sm font-medium text-text-primary">{profile?.full_name || profile?.email}</div>
          <div className="text-xs text-text-muted capitalize">{profile?.role}</div>
        </div>
        <button onClick={signOut} className="p-2 rounded-lg hover:bg-bg-tertiary text-text-muted" title="Sign out">
          <LogOut size={18} />
        </button>
      </div>
    </header>
  );
}

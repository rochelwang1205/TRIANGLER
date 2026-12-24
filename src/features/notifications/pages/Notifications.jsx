import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/features/auth/context/AuthContext';
import {
  useNotifications,
  useMarkNotificationRead,
  useMarkAllNotificationsRead,
} from '@/features/notifications/api/useNotifications';
import AuthLoginModal from '@/features/auth/components/AuthLoginModal';
import { ListSkeleton } from '@/components/Skeleton';

function NotificationItem({ notification, onOpen }) {
  const { title, message, createdAt, read, link } = notification;
  const className = `notification-item ${read ? '' : 'notification-item--unread'}`;
  const content = (
    <>
      <span className="notification-item__head">
        <strong>{title}</strong>
        <span>{createdAt}</span>
      </span>
      <span className="notification-item__message">{message}</span>
    </>
  );

  // 已讀又沒有連結的通知，點了不會有任何作用
  if (read && !link) return <div className={className}>{content}</div>;
  return (
    <button type="button" className={className} onClick={() => onOpen(notification)}>
      {content}
    </button>
  );
}

export default function Notifications() {
  const navigate = useNavigate();
  const { isLoggedIn } = useAuth();
  const [showLogin, setShowLogin] = useState(false);
  const { data: notifications, isPending, error } = useNotifications({ enabled: isLoggedIn });
  const markRead = useMarkNotificationRead();
  const markAllRead = useMarkAllNotificationsRead();

  useEffect(() => {
    if (!isLoggedIn) setShowLogin(true);
  }, [isLoggedIn]);

  const handleOpen = (notification) => {
    if (!notification.read) markRead.mutate(notification.id);
    if (notification.link) navigate(notification.link);
  };

  const handleMarkAllRead = () => {
    markAllRead.mutate();
  };

  if (!isLoggedIn) {
    return (
      <main className="profile-page">
        <div className="container text-center">
          <h1 className="page-title">通知</h1>
          <p className="auth-gate-hint">請先登入</p>
        </div>
        <AuthLoginModal show={showLogin} onClose={() => navigate('/')} onSuccess={() => setShowLogin(false)} />
      </main>
    );
  }

  const unreadCount = notifications?.filter((n) => !n.read).length ?? 0;

  return (
    <main className="profile-page">
      <div className="container">
        <div className="profile-section__head">
          <h1 className="page-title" style={{ marginBottom: 0, paddingTop: 0 }}>通知</h1>
          {unreadCount > 0 && (
            <button type="button" className="btn-outline btn-outline--sm" onClick={handleMarkAllRead}>
              全部標為已讀
            </button>
          )}
        </div>

        {isPending && <ListSkeleton />}
        {error && <p role="alert">載入失敗：{error.message}</p>}
        {!isPending && notifications?.length === 0 && <p>目前沒有通知</p>}

        <div className="notification-list">
          {notifications?.map((n) => (
            <NotificationItem key={n.id} notification={n} onOpen={handleOpen} />
          ))}
        </div>
      </div>
    </main>
  );
}

import { useRef } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import AuthLoginModal from '@/features/auth/components/AuthLoginModal';
import { useAuth } from '@/features/auth/context/AuthContext';
import { getDashboardPath } from '@/features/auth/constants/roles';

export default function ProtectedRoute({ allowedRoles, children }) {
  const navigate = useNavigate();
  const { isLoggedIn, signedOut, role } = useAuth();
  const wasLoggedIn = useRef(false);
  if (isLoggedIn) wasLoggedIn.current = true;

  // 在這個頁面按下登出時直接回首頁，不顯示登入視窗
  if (!isLoggedIn && signedOut && wasLoggedIn.current) return <Navigate to="/" replace />;

  if (!isLoggedIn) {
    return (
      <main className="profile-page">
        <div className="container text-center">
          <h1 className="page-title">請先登入</h1>
          <p className="auth-gate-hint">登入後就能繼續前往這個頁面</p>
        </div>
        <AuthLoginModal show onClose={() => navigate('/')} />
      </main>
    );
  }

  if (allowedRoles && !allowedRoles.includes(role)) {
    return <Navigate to={getDashboardPath(role)} replace />;
  }

  return children;
}

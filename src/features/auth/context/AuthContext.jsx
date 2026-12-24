import { createContext, useContext, useEffect, useMemo, useState, useCallback } from 'react';
import { api } from '@/lib/api/api';
import { SESSION_EXPIRED } from '@/lib/api/serverApi';
import { getStoredUser } from '../utils/auth';
import { ROLES } from '../constants/roles';
import { queryClient } from '@/lib/react-query/queryClient';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(getStoredUser);
  // 區分使用者主動登出與登入過期，前者不需要再提示登入
  const [signedOut, setSignedOut] = useState(false);

  const login = useCallback((loggedInUser) => {
    queryClient.clear();
    localStorage.setItem('user', JSON.stringify(loggedInUser));
    setUser(loggedInUser);
    setSignedOut(false);
  }, []);

  const clearUser = useCallback(() => {
    queryClient.clear();
    localStorage.removeItem('user');
    setUser(null);
  }, []);

  const logout = useCallback(async () => {
    try {
      await api.logout();
    } catch (error) {
      console.error(error);
    }
    setSignedOut(true);
    clearUser();
  }, [clearUser]);

  // 保存的 user 只供畫面先行顯示，實際登入狀態以伺服器為準
  useEffect(() => {
    const stored = getStoredUser();
    if (stored) {
      api
        .getSession()
        .then(({ user: current }) => {
          if (!current) clearUser();
          else if (JSON.stringify(current) !== JSON.stringify(stored)) login(current);
        })
        .catch(console.error);
    }
    window.addEventListener(SESSION_EXPIRED, clearUser);
    return () => window.removeEventListener(SESSION_EXPIRED, clearUser);
  }, [clearUser, login]);

  const role = user?.role ?? ROLES.STUDENT;

  const value = useMemo(
    () => ({
      user,
      role,
      isLoggedIn: Boolean(user),
      signedOut,
      isStudent: role === ROLES.STUDENT,
      isTeacher: role === ROLES.TEACHER,
      isAdmin: role === ROLES.ADMIN,
      login,
      logout,
    }),
    [user, signedOut, role, login, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}

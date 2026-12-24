import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from '@/features/auth/context/AuthContext';
import { SESSION_EXPIRED } from '@/lib/api/serverApi';
import ProtectedRoute from './ProtectedRoute';

const user = { id: 1, username: 'demo_user', role: 'student' };

vi.mock('@/lib/api/api', () => ({
  api: { logout: async () => {}, getSession: async () => ({ user }) },
}));
vi.mock('@/features/auth/components/AuthLoginModal', () => ({ default: () => <p>登入視窗</p> }));

function Account() {
  const { logout } = useAuth();
  return <button onClick={logout}>登出</button>;
}

const renderAccount = async () => {
  await act(async () => {
    render(
      <AuthProvider>
        <MemoryRouter initialEntries={['/account']}>
          <Routes>
            <Route path="/" element={<p>首頁</p>} />
            <Route path="/account" element={<ProtectedRoute><Account /></ProtectedRoute>} />
          </Routes>
        </MemoryRouter>
      </AuthProvider>
    );
  });
};

describe('ProtectedRoute', () => {
  beforeEach(() => localStorage.setItem('user', JSON.stringify(user)));
  afterEach(() => {
    cleanup();
    localStorage.clear();
  });

  it('goes home without a login prompt after signing out', async () => {
    await renderAccount();
    await act(async () => screen.getByText('登出').click());
    expect(screen.getByText('首頁')).toBeTruthy();
    expect(screen.queryByText('登入視窗')).toBeNull();
  });

  it('asks to log in again when the session expires', async () => {
    await renderAccount();
    await act(async () => window.dispatchEvent(new Event(SESSION_EXPIRED)));
    expect(screen.getByText('登入視窗')).toBeTruthy();
  });

  it('asks a visitor to log in', async () => {
    localStorage.clear();
    await renderAccount();
    expect(screen.getByText('登入視窗')).toBeTruthy();
  });
});

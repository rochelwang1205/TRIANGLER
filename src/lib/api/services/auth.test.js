import { describe, expect, it } from 'vitest';
import { createMemoryStore } from '@/test/memoryStore';
import {
  changePassword,
  login,
  register,
  requestPasswordReset,
  resetPassword,
  socialLogin,
  updateAccount,
  updateProfile,
} from './auth';
import { isPastDate } from './common';

const user = { id: 1, account: 'demo_user', password: 'hashed:oldpass', name: 'Demo', role: 'student' };
const profile = { userId: 1, email: 'demo_user@triangle.com' };
const newPassword = { password: 'newpass', confirmPassword: 'newpass' };
const createStore = () =>
  createMemoryStore({ users: [user], profiles: { 1: { ...profile } } });

describe('isPastDate', () => {
  it('rejects impossible, future and malformed dates', () => {
    const now = new Date(2026, 11, 22);
    expect(isPastDate('2000-02-29', now)).toBe(true);
    expect(isPastDate('2001-02-29', now)).toBe(false);
    expect(isPastDate('2026-12-22', now)).toBe(false);
    expect(isPastDate('1899-12-31', now)).toBe(false);
    expect(isPastDate('2000/01/01', now)).toBe(false);
    expect(isPastDate(undefined, now)).toBe(false);
  });
});

describe('register', () => {
  const data = { account: 'amy', birthday: '2000-01-31', ...newPassword };

  it('saves the birthday to the profile', () => {
    const store = createStore();
    const { user: created } = register(store, data);
    expect(store.getProfile(created.id).birthday).toBe('2000-01-31');
    expect(created).not.toHaveProperty('password');
    expect(login(store, { account: 'amy', password: 'newpass' }).user.id).toBe(created.id);
  });

  it('requires a birthday and an unused account', () => {
    expect(() => register(createStore(), { ...data, birthday: '' })).toThrow('請輸入有效的生日');
    expect(() => register(createStore(), { ...data, account: 'demo_user' })).toThrow('帳號已存在');
  });
});

describe('socialLogin', () => {
  it('reuses one demo account per provider', () => {
    const store = createStore();
    const first = socialLogin(store, 'google');
    expect(socialLogin(store, 'google').user.id).toBe(first.user.id);
    expect(socialLogin(store, 'apple').user.id).not.toBe(first.user.id);
    expect(() => socialLogin(store, 'constructor')).toThrow('不支援的登入方式');
  });

  it('has no password to log in with or reset', () => {
    const store = createStore();
    const { account } = socialLogin(store, 'google').user;
    expect(() => login(store, { account, password: 'undefined' })).toThrow('帳號或密碼錯誤');
    expect(requestPasswordReset(store, account)).toEqual({ token: null, minutes: 30 });
  });
});

describe('password reset', () => {
  it('changes the password once per link', () => {
    const store = createStore();
    const { token, email } = requestPasswordReset(store, 'demo_user');
    expect(email).toBe('demo_user@triangle.com');
    resetPassword(store, { token, ...newPassword });
    expect(login(store, { account: 'demo_user', password: 'newpass' }).user.id).toBe(1);
    expect(() => resetPassword(store, { token, ...newPassword })).toThrow('連結已失效');
  });

  it('does not reveal whether an account exists', () => {
    expect(requestPasswordReset(createStore(), 'nobody')).toEqual({ token: null, minutes: 30 });
  });

  it('rejects missing, expired and superseded links', () => {
    const store = createStore();
    const first = requestPasswordReset(store, 'demo_user', 0).token;
    expect(() => resetPassword(store, newPassword, 0)).toThrow('連結已失效');
    expect(() => resetPassword(store, { token: first, ...newPassword }, 31 * 60 * 1000)).toThrow(
      '連結已失效'
    );
    requestPasswordReset(store, 'demo_user', 0);
    expect(() => resetPassword(store, { token: first, ...newPassword }, 1)).toThrow('連結已失效');
  });
});

describe('updateProfile', () => {
  it('updates the birthday and validates input', () => {
    const store = createStore();
    updateProfile(store, user, { name: 'Amy', email: 'a@b.co', birthday: '1999-05-05' });
    expect(store.list('users')[0].name).toBe('Amy');
    expect(store.getProfile(1)).toMatchObject({ email: 'a@b.co', birthday: '1999-05-05' });
    expect(() => updateProfile(store, user, { birthday: '2999-01-01' })).toThrow('生日');
    expect(() => updateProfile(store, user, { name: ' ' })).toThrow('請填寫姓名');
  });
});

describe('changePassword', () => {
  it('requires the current password and stores a hash', () => {
    const store = createStore();
    const data = { newPassword: 'newpass', confirmPassword: 'newpass' };
    expect(() => changePassword(store, user, { ...data, currentPassword: 'wrong' })).toThrow(
      '目前密碼錯誤'
    );
    changePassword(store, user, { ...data, currentPassword: 'oldpass' });
    expect(store.list('users')[0].password).toBe('hashed:newpass');
  });
});

describe('updateAccount', () => {
  const admin = { id: 5, account: 'admin', password: 'hashed:x', name: '管理員', role: 'admin' };

  it('lets admins change other members but not their own role', () => {
    const store = createMemoryStore({ users: [user, admin] });
    expect(updateAccount(store, admin, 1, { role: 'teacher' })).toEqual({
      id: 1,
      account: 'demo_user',
      name: 'Demo',
      role: 'teacher',
    });
    expect(store.list('users')[0].password).toBe('hashed:oldpass');
    expect(() => updateAccount(store, admin, 5, { role: 'student' })).toThrow('自己的角色');
    expect(() => updateAccount(store, admin, 1, { role: 'owner' })).toThrow('角色不正確');
    expect(() => updateAccount(store, user, 1, { role: 'admin' })).toThrow('權限不足');
  });
});

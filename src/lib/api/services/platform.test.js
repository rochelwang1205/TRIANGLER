import { describe, it, expect, beforeEach } from 'vitest';
import * as platform from './platform';
import { isLive } from './common';
import { createMemoryStore } from '@/test/memoryStore';

const admin = { id: 5, name: '管理員', role: 'admin' };
const student = { id: 1, name: '小明', role: 'student' };
const HOUR = 60 * 60 * 1000;

let store;
beforeEach(() => {
  store = createMemoryStore({
    users: [student, admin],
    courses: [{ id: 1, title: '寫作', teacherId: 4, status: 'pending_review' }],
    tags: [{ id: 1, name: '新手', description: '入門', style: 'yellow' }],
    paymentMethods: [
      { id: 1, name: '信用卡', enabled: true },
      { id: 2, name: 'ATM', enabled: true },
    ],
    ads: [],
  });
});

describe('reviewCourse', () => {
  const approve = (listing) =>
    platform.reviewCourse(store, admin, 1, { action: 'approve', ...listing });

  it('keeps a scheduled course hidden until its publish time', () => {
    const publishAt = new Date(Date.now() + HOUR).toISOString();
    const course = approve({ publishAt, tagIds: [1] });
    expect(course.tagIds).toEqual([1]);
    expect(isLive(course)).toBe(false);
    expect(isLive(course, Date.now() + 2 * HOUR)).toBe(true);
    expect(store.list('notifications')[0].message).toContain('將於');
  });

  it('publishes at once without a time, and rejects past times and unknown tags', () => {
    expect(() => approve({ publishAt: new Date(Date.now() - HOUR).toISOString() })).toThrow('晚於');
    expect(() => approve({ publishAt: 'abc' })).toThrow('格式錯誤');
    expect(() => approve({ tagIds: [99] })).toThrow('標籤');
    expect(isLive(approve({}))).toBe(true);
  });

  it('is for admins only', () => {
    expect(() => platform.reviewCourse(store, student, 1, { action: 'approve' })).toThrow('權限不足');
  });
});

describe('tags', () => {
  it('rejects duplicates and removes a deleted tag from courses', () => {
    const data = { name: '新手', description: '入門', style: 'blue' };
    expect(() => platform.createTag(store, admin, data)).toThrow('相同名稱');
    expect(platform.updateTag(store, admin, 1, data).style).toBe('blue');
    store.list('courses')[0].tagIds = [1];
    platform.deleteTag(store, admin, 1);
    expect(store.list('courses')[0].tagIds).toEqual([]);
  });
});

describe('announcements', () => {
  it('stays a draft until published, then reaches every user once', () => {
    const data = { title: '維護', type: '系統公告', content: '今晚維護' };
    const { id } = platform.createAnnouncement(store, admin, data);
    expect(store.list('notifications')).toHaveLength(0);
    platform.publishAnnouncement(store, admin, id);
    expect(store.list('notifications').map((item) => item.userId)).toEqual([1, 5]);
    expect(() => platform.publishAnnouncement(store, admin, id)).toThrow('已發布');
    expect(() => platform.deleteAnnouncement(store, admin, id)).toThrow('已發布');
  });
});

describe('payment methods', () => {
  it('hides disabled methods and always keeps one', () => {
    platform.updatePaymentMethod(store, admin, 1, { enabled: false });
    expect(platform.getPaymentMethods(store).map((item) => item.id)).toEqual([2]);
    expect(() => platform.findPaymentMethod(store, 1)).toThrow('無法使用');
    expect(() => platform.updatePaymentMethod(store, admin, 2, { enabled: false })).toThrow('至少');
  });
});

describe('ads', () => {
  it('shows active ads in order and refuses script links', () => {
    platform.createAd(store, admin, { title: 'A' });
    platform.createAd(store, admin, { title: 'B', link: 'https://example.com' });
    platform.updateAd(store, admin, 1, { active: false });
    expect(platform.getActiveAds(store).map((ad) => ad.title)).toEqual(['B']);
    ['javascript:alert(1)', '//evil.example', '/\\evil.example', 'explore'].forEach((link) =>
      expect(() => platform.createAd(store, admin, { title: 'C', link })).toThrow('連結')
    );
  });
});

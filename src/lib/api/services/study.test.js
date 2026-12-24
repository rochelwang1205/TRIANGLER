import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createMemoryStore } from '@/test/memoryStore';
import { countStreak, fromSeed, getAchievements, recordStudy } from './study';

const student = { id: 1, name: '小明', role: 'student' };
let store;

beforeEach(() => {
  vi.useFakeTimers({ now: new Date(2026, 2, 2, 0, 5) });
  store = createMemoryStore({
    courses: [{ id: 7 }, { id: 8 }],
    profiles: { 1: { userId: 1, myCourses: [{ courseId: 7, progress: 100 }] } },
  });
});
afterEach(() => vi.useRealTimers());

describe('recordStudy', () => {
  it('adds up the seconds of the same day', () => {
    recordStudy(store, student, 7, { seconds: 30 });
    expect(recordStudy(store, student, 7, { seconds: 30 })).toEqual({ seconds: 60 });
    expect(store.list('studyLogs')).toEqual([
      { userId: 1, courseId: 7, date: '2026-03-02', seconds: 60 },
    ]);
  });

  it('only accepts short periods from students of the course', () => {
    expect(() => recordStudy(store, student, 8, { seconds: 30 })).toThrow('只有購買課程');
    [0, 61, 1.5, '30', undefined].forEach((seconds) =>
      expect(() => recordStudy(store, student, 7, { seconds })).toThrow('學習時數格式錯誤')
    );
  });
});

describe('countStreak', () => {
  it('counts back from today, or from yesterday when today has no record yet', () => {
    const days = ['2026-03-01', '2026-02-28', '2026-02-26'];
    expect(countStreak(days)).toBe(2);
    expect(countStreak(['2026-03-02', ...days])).toBe(3);
    expect(countStreak(['2026-02-28'])).toBe(0);
    expect(countStreak([])).toBe(0);
  });
});

describe('getAchievements', () => {
  it('is calculated from the study logs and course progress', () => {
    const values = () => getAchievements(store, 1).map((item) => item.value);
    expect(values()).toEqual(['0 天', '0 分鐘', '1 門']);
    const log = { userId: 1, courseId: 7 };
    store.save(
      'studyLogs',
      fromSeed([
        { ...log, daysAgo: 1, minutes: 90 },
        { ...log, daysAgo: 2, minutes: 45 },
      ])
    );
    expect(values()).toEqual(['2 天', '2 小時', '1 門']);
  });
});

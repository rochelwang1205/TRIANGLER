import { describe, it, expect, beforeEach } from 'vitest';
import {
  buildLessons,
  createDiscussion,
  getCourseReviews,
  getLearning,
  saveProgress,
  saveReview,
} from './learning';
import { createMemoryStore } from '@/test/memoryStore';

const student = { id: 1, name: '小明', role: 'student' };
const outsider = { id: 2, name: '小華', role: 'student' };
const teacher = { id: 4, name: '老師', role: 'teacher' };
const units = [
  { id: 1, title: '單元 1', items: ['1.1 開場', '作業 1 練習'] },
  { id: 2, title: '單元 2' },
  { id: 3, title: '單元 3' },
];

let store;
beforeEach(() => {
  store = createMemoryStore({
    courses: [{ id: 7, title: '寫作班', teacherId: 4, units }],
    profiles: {
      1: {
        userId: 1,
        achievements: [{ id: 3, label: '完成課程', value: '0 門' }],
        myCourses: [{ courseId: 7, progress: 50 }],
      },
    },
  });
});

describe('buildLessons', () => {
  it('uses the unit itself when it has no chapters, and marks assignments', () => {
    expect(buildLessons(units).map(({ id, kind }) => [id, kind])).toEqual([
      ['1-1', 'video'],
      ['1-2', 'assignment'],
      ['2-1', 'video'],
      ['3-1', 'video'],
    ]);
  });
});

describe('learning access', () => {
  it('lets buyers and the course teacher in, and nobody else', () => {
    expect(getLearning(store, student, 7).enrolled).toBe(true);
    expect(getLearning(store, teacher, 7).enrolled).toBe(false);
    expect(() => getLearning(store, outsider, 7)).toThrow('購買課程後才能進入學習頁');
    expect(() => getLearning(store, null, 7)).toThrow('請先登入');
  });
});

describe('saveProgress', () => {
  it('continues from the old percentage and counts finished courses', () => {
    expect(getLearning(store, student, 7).completedLessons).toEqual(['1-1', '1-2']);
    expect(saveProgress(store, student, 7, { lessonId: '2-1', completed: true }).progress).toBe(75);
    saveProgress(store, student, 7, { lessonId: '3-1', completed: true });
    const profile = store.getProfile(1);
    expect(profile.myCourses[0].progress).toBe(100);
    expect(profile.achievements[0].value).toBe('1 門');
    expect(saveProgress(store, student, 7, { lessonId: '1-1', completed: false }).progress).toBe(75);
  });

  it('only records the visit when completed is not given', () => {
    expect(saveProgress(store, student, 7, { lessonId: '3-1' }).progress).toBe(50);
    expect(getLearning(store, student, 7).lastLessonId).toBe('3-1');
  });
});

describe('saveReview', () => {
  const data = { recommend: 5, satisfaction: 4, text: '很實用' };

  it('updates the same review instead of adding a second one', () => {
    saveReview(store, student, 7, data);
    saveReview(store, student, 7, { ...data, satisfaction: 2 });
    expect(getCourseReviews(store, 7)).toMatchObject([{ rating: 2, recommend: 5, name: '小明' }]);
    expect(store.list('notifications')).toHaveLength(1);
  });

  it('rejects missing scores and people who did not buy the course', () => {
    expect(() => saveReview(store, student, 7, { ...data, recommend: 0 })).toThrow('請選擇推薦度');
    expect(() => saveReview(store, teacher, 7, data)).toThrow('購買課程後才能評價');
  });
});

describe('createDiscussion', () => {
  it('needs the guideline checkbox and notifies the teacher with a link', () => {
    const question = { lessonId: '1-1', text: '這裡不懂' };
    expect(() => createDiscussion(store, student, 7, question)).toThrow('發問規範');
    createDiscussion(store, student, 7, { ...question, agreed: true });
    expect(store.list('notifications')[0]).toMatchObject({
      userId: 4,
      link: '/learn/7?lesson=1-1#discussion',
    });
  });
});

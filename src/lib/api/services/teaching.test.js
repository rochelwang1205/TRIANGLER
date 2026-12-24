import { describe, it, expect, beforeEach } from 'vitest';
import {
  createCourse,
  getReviewSummary,
  submitCourse,
  updateCourse,
  withCourseUnits,
} from './teaching';
import { addReply, createDiscussion, saveReview } from './learning';
import { createMemoryStore } from '@/test/memoryStore';

const teacher = { id: 4, name: '老師', role: 'teacher' };
const otherTeacher = { id: 9, name: '別人', role: 'teacher' };
const student = { id: 1, name: '小明', role: 'student' };

let store;
beforeEach(() => {
  store = createMemoryStore({
    courses: [],
    users: [{ id: 5, role: 'admin' }],
    profiles: { 1: { userId: 1, myCourses: [{ courseId: 1 }] } },
  });
});

const create = (data = {}) => createCourse(store, teacher, { title: '寫作', ...data });

describe('course editing', () => {
  it('only lets the owner edit, and not during or after the review', () => {
    const { id } = create();
    expect(() => updateCourse(store, otherTeacher, id, { title: 'x' })).toThrow('找不到課程');
    expect(updateCourse(store, teacher, id, { price: '1200' }).price).toBe(1200);
    store.list('courses')[0].status = 'pending_review';
    expect(() => updateCourse(store, teacher, id, { price: 9 })).toThrow('審核中的課程');
    store.list('courses')[0].status = 'published';
    expect(() => updateCourse(store, teacher, id, { title: 'x' })).toThrow('已上架課程');
  });

  it('rejects media that was not uploaded through the editor', () => {
    expect(() => create({ image: 'javascript:alert(1)' })).toThrow('封面');
    expect(() => create({ previewVideo: 'https://example.com/a.mp4' })).toThrow('影片');
    expect(() => create({ units: [{ title: ' ' }] })).toThrow('第 1 章的名稱');
  });
});

describe('submitCourse', () => {
  it('lists what is missing, then notifies admins', () => {
    const { id } = create();
    expect(() => submitCourse(store, teacher, id)).toThrow('課程簡介、至少一個章節');
    updateCourse(store, teacher, id, { description: '介紹', units: [{ title: '第一章' }] });
    expect(() => submitCourse(store, teacher, id)).toThrow('每個章節的影片');
    updateCourse(store, teacher, id, { units: [{ title: '第一章', video: 'idb:abc' }] });
    expect(submitCourse(store, teacher, id).status).toBe('pending_review');
    expect(store.list('notifications')).toMatchObject([{ userId: 5, link: '/admin/courses' }]);
  });

  it('does not ask live courses for chapter videos', () => {
    const { id } = create({
      courseType: '直播課',
      description: '介紹',
      units: [{ title: '第一堂' }],
    });
    expect(submitCourse(store, teacher, id).status).toBe('pending_review');
  });
});

describe('withCourseUnits', () => {
  it('does not expose lesson videos on the public course page', () => {
    const course = create({ units: [{ title: '第一章', video: 'idb:abc', duration: 5400 }] });
    const detail = withCourseUnits({ units: [], chapters: 'x' }, course);
    expect(detail).toEqual({
      units: [{ id: 1, title: '第一章' }],
      chapters: '1 個章節',
      duration: '1 小時 30 分鐘',
    });
  });
});

describe('teacher feedback', () => {
  it('averages reviews and tells the student about a reply', () => {
    const { id } = create({ units: [{ title: '第一章' }] });
    saveReview(store, student, id, { recommend: 5, satisfaction: 4, text: '好' });
    expect(getReviewSummary(store, teacher, id)).toMatchObject({ satisfaction: 4, recommend: 5 });
    expect(() => getReviewSummary(store, otherTeacher, id)).toThrow('找不到課程');

    const question = createDiscussion(store, student, id, {
      lessonId: '1-1',
      text: '問題',
      agreed: true,
    });
    const updated = addReply(store, teacher, id, question.id, { text: '回答' });
    expect(updated.replies).toMatchObject([{ name: '老師', role: 'teacher', text: '回答' }]);
    expect(store.list('notifications').at(-1)).toMatchObject({ userId: 1, title: '新的回覆' });
    expect(() => addReply(store, otherTeacher, id, question.id, { text: 'x' })).toThrow();
  });
});

import { describe, expect, it } from 'vitest';
import { filterCourses } from './catalog';

const base = { author: 'Sarah', dept: '商務英文', tag: '商務', level: 'B1', isHot: false, teacherId: 4 };
const courses = [
  { ...base, id: 1, title: '會議英文', price: 300, status: 'published', isHot: true },
  { ...base, id: 2, title: 'IELTS 寫作', price: 100, status: 'published', dept: '檢定英文' },
  { ...base, id: 3, title: '草稿', price: 0, status: 'draft' },
  { ...base, id: 4, title: '預告', price: 0, status: 'published', publishAt: '2999-01-01T00:00:00Z' },
];
const ids = (params) => filterCourses(courses, params).map((course) => course.id);

describe('filterCourses', () => {
  it('lists only live courses unless a status is given', () => {
    expect(ids()).toEqual([1, 2]);
    expect(ids({ status: 'draft' })).toEqual([3]);
  });

  it('filters by hot, dept and keyword', () => {
    expect(ids({ isHot: 'true' })).toEqual([1]);
    expect(ids({ isHot: false })).toEqual([2]);
    expect(ids({ dept: '檢定英文' })).toEqual([2]);
    expect(ids({ q: 'ielts' })).toEqual([2]);
  });

  it('sorts without changing the original list', () => {
    expect(ids({ _sort: 'price' })).toEqual([2, 1]);
    expect(ids({ _sort: 'price', _order: 'desc' })).toEqual([1, 2]);
    expect(courses[0].id).toBe(1);
  });
});

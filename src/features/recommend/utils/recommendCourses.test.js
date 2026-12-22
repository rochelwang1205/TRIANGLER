import { describe, it, expect } from 'vitest';
import db from '../../../../server/db.json';
import { recommendCourses } from '@/features/recommend/utils/recommendCourses';

const answer = (...indexes) =>
  indexes.map((selectedIndex, i) => ({ questionId: i + 1, selectedIndex }));
const coursesFor = (answers) =>
  recommendCourses(db.courses, answers).map(({ id }) => db.courses.find((c) => c.id === id));

describe('recommendCourses', () => {
  it('recommends easy everyday courses to beginners learning for fun', () => {
    const courses = coursesFor(answer(1, 0, 0, 1, 0, 1));
    expect(courses).toHaveLength(4);
    courses.forEach((course) => {
      expect(['A1', 'A2']).toContain(course.level);
      expect(['生活', '旅遊']).toContain(course.tag);
    });
  });

  it('recommends exam courses to learners preparing for a test', () => {
    const courses = coursesFor(answer(1, 2, 3, 0, 0, 2));
    expect(courses.every((course) => course.tag === '檢定')).toBe(true);
  });

  it('puts a course matching the target skill first', () => {
    expect(coursesFor(answer(2, 3, 2, 3, 2, 4))[0].title).toBe('學術英文寫作');
  });

  it('never recommends unpublished courses', () => {
    const drafts = [{ ...db.courses[0], status: 'draft' }];
    expect(recommendCourses(drafts, answer(0, 0, 0, 0, 0, 0))).toEqual([]);
  });
});

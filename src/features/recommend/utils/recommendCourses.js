// 依測驗答案為課程評分。前端 static 模式與 server/server.js 共用，因此不使用 @ 別名。
// Q1 年齡與 Q6 每週時數目前沒有對應的課程欄位，不列入計分。
import { isLive } from '../../../lib/api/services/common.js';

const LEVELS = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];

const QUESTION = { LEVEL: 2, REASON: 3, SKILL: 4, STYLE: 5 };

// 各選項對應的 LEVELS 位置
const LEVEL_TARGETS = [0.5, 2, 3, 4, 5];

const REASON_TAGS = [['生活', '旅遊'], ['商務'], ['學術'], ['檢定'], ['時事']];

const SKILL_KEYWORDS = [
  ['聽力', '電影'],
  ['口說', '會話', '發音', '簡報', '面試'],
  ['閱讀', '摘要'],
  ['寫作', '撰寫'],
  [],
];

const STYLE_TYPES = ['影音課', '直播課', '演講', '說明會', '影音課'];

function scoreCourse(course, selected) {
  let score = 0;

  const targetLevel = LEVEL_TARGETS[selected[QUESTION.LEVEL]];
  if (targetLevel !== undefined) {
    score -= Math.abs(LEVELS.indexOf(course.level) - targetLevel) * 2;
  }
  if (REASON_TAGS[selected[QUESTION.REASON]]?.includes(course.tag)) score += 5;
  if (SKILL_KEYWORDS[selected[QUESTION.SKILL]]?.some((word) => course.title.includes(word))) {
    score += 3;
  }
  if (STYLE_TYPES[selected[QUESTION.STYLE]] === course.courseType) score += 1;

  return score;
}

export function recommendCourses(courses, answers, limit = 4) {
  const selected = Object.fromEntries(
    answers.map(({ questionId, selectedIndex }) => [questionId, selectedIndex])
  );

  return courses
    .filter((course) => isLive(course))
    .map((course) => ({ course, score: scoreCourse(course, selected) }))
    .sort((a, b) => b.score - a.score || b.course.students - a.course.students)
    .slice(0, limit)
    .map(({ course: { id, title, image, students } }) => ({ id, title, image, students }));
}

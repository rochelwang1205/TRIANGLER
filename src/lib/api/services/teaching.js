import { cleanText, fail, findCourse, nextId, notify, requireUser } from './common.js';
import { getCourseReviews } from './learning.js';

const MAX_PRICE = 1_000_000;
const EDITABLE = ['draft', 'rejected'];
const TEXT_FIELDS = ['title', 'tag', 'level', 'dept', 'courseType', 'description'];
const IMAGE_URL = /^(\/images\/|data:image\/(jpeg|png|webp);base64,)/;
const VIDEO_URL = /^(idb:|\/api\/media\/)[\w.-]+$/;

function findOwnCourse(store, user, courseId) {
  requireUser(user, ['teacher']);
  const course = findCourse(store, courseId);
  if (course.teacherId !== user.id) throw fail(404, '找不到課程');
  return course;
}

function cleanVideo(value) {
  if (!value) return null;
  if (typeof value !== 'string' || !VIDEO_URL.test(value)) throw fail(400, '影片網址格式錯誤');
  return value;
}

function cleanUnits(units) {
  if (!Array.isArray(units)) throw fail(400, '章節格式錯誤');
  return units.map((unit, index) => ({
    id: Number(unit.id) || index + 1,
    title: cleanText(unit.title, `第 ${index + 1} 章的名稱`, 100),
    video: cleanVideo(unit.video),
    duration: Math.max(0, Number(unit.duration) || 0),
  }));
}

function cleanCourse(data) {
  const values = {};
  TEXT_FIELDS.forEach((key) => {
    if (data[key] !== undefined) values[key] = String(data[key]).trim();
  });
  if (values.title === '') throw fail(400, '請提供課程標題');
  if (data.price !== undefined) {
    const price = Number(data.price);
    if (!Number.isInteger(price) || price < 0 || price > MAX_PRICE) {
      throw fail(400, '價格請填寫 0 以上的整數');
    }
    values.price = price;
  }
  if (data.image !== undefined) {
    if (!IMAGE_URL.test(data.image)) throw fail(400, '課程封面格式錯誤');
    values.image = data.image;
  }
  if (data.previewVideo !== undefined) values.previewVideo = cleanVideo(data.previewVideo);
  if (data.units !== undefined) values.units = cleanUnits(data.units);
  return values;
}

export function createCourse(store, user, data) {
  requireUser(user, ['teacher']);
  if (!data.title) throw fail(400, '請提供課程標題');
  const courses = store.list('courses');
  const course = {
    id: nextId(courses),
    image: '/images/courses/hot-1.png',
    tag: '生活',
    level: 'A2',
    dept: '生活英文',
    price: 0,
    courseType: '影音課',
    description: '',
    ...cleanCourse(data),
    author: user.name,
    students: 0,
    isHot: false,
    createdAt: new Date().toISOString(),
    teacherId: user.id,
    status: 'draft',
  };
  store.save('courses', [...courses, course]);
  return course;
}

function replaceCourse(store, course) {
  store.save('courses', store.list('courses').map((item) => (item.id === course.id ? course : item)));
  return course;
}

export function updateCourse(store, user, courseId, data) {
  const course = findOwnCourse(store, user, courseId);
  if (course.status === 'published') throw fail(400, '已上架課程無法直接編輯，請聯繫管理員');
  if (!EDITABLE.includes(course.status)) throw fail(400, '審核中的課程無法編輯，請等待審核結果');
  return replaceCourse(store, { ...course, ...cleanCourse(data) });
}

// 送審前要補齊的項目；只有影音課需要每章都有影片
export function getMissingFields(course) {
  const missing = [];
  if (!course.title?.trim()) missing.push('課程標題');
  if (!course.description?.length) missing.push('課程簡介');
  if (!course.units?.length) missing.push('至少一個章節');
  else if (course.courseType === '影音課' && course.units.some((unit) => !unit.video)) {
    missing.push('每個章節的影片');
  }
  return missing;
}

export function submitCourse(store, user, courseId) {
  const course = findOwnCourse(store, user, courseId);
  if (!EDITABLE.includes(course.status)) throw fail(400, '此課程狀態無法提交審核');
  const missing = getMissingFields(course);
  if (missing.length) throw fail(400, `送審前請補上：${missing.join('、')}`);

  store
    .list('users')
    .filter((item) => item.role === 'admin')
    .forEach((admin) =>
      notify(store, {
        userId: admin.id,
        type: 'course_pending',
        title: '新課程待審核',
        message: `${user.name} 提交了「${course.title}」待審核。`,
        link: '/admin/courses',
      })
    );
  return replaceCourse(store, { ...course, status: 'pending_review' });
}

export function getReviewSummary(store, user, courseId) {
  const course = findOwnCourse(store, user, courseId);
  const reviews = [
    ...getCourseReviews(store, course.id),
    ...(store.getCourseDetail(course).reviews ?? []),
  ];
  const average = (key) => {
    const scores = reviews.map((review) => review[key]).filter(Boolean);
    if (!scores.length) return null;
    return Math.round((scores.reduce((sum, score) => sum + score, 0) / scores.length) * 10) / 10;
  };
  return {
    course: { id: course.id, title: course.title },
    reviews,
    satisfaction: average('rating'),
    recommend: average('recommend'),
  };
}

function formatDuration(seconds) {
  const minutes = Math.max(1, Math.round(seconds / 60));
  const hours = Math.floor(minutes / 60);
  return hours ? `${hours} 小時 ${minutes % 60} 分鐘` : `${minutes} 分鐘`;
}

// 老師建立的章節優先於預設章節；影片只在學習頁提供，不隨課程介紹公開
export function withCourseUnits(detail, course) {
  if (!course.units?.length) return detail;
  const seconds = course.units.reduce((sum, unit) => sum + (unit.duration ?? 0), 0);
  return {
    ...detail,
    units: course.units.map(({ id, title }) => ({ id, title })),
    chapters: `${course.units.length} 個章節`,
    duration: seconds ? formatDuration(seconds) : null,
  };
}

export function hideUnits({ units: _units, ...course }) {
  return course;
}

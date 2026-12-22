import { cleanText, fail, findCourse, nextId, notify, requireUser, timestamp } from './common.js';

// 單元沒有章節時，單元本身就是一堂課
export function buildLessons(units = []) {
  return units.flatMap((unit) => {
    const items = unit.items?.length ? unit.items : [unit];
    return items.map((item, index) => {
      const title = typeof item === 'string' ? item : item.title;
      return {
        id: `${unit.id}-${index + 1}`,
        unitId: unit.id,
        title,
        kind: title.startsWith('作業') ? 'assignment' : 'video',
        video: typeof item === 'string' ? null : (item.video ?? null),
      };
    });
  });
}

// 舊資料只有百分比，換算成從頭開始依序完成的堂數
export function getCompletedLessons(myCourse, lessons) {
  if (!myCourse) return [];
  if (myCourse.completedLessons) {
    return lessons.filter((l) => myCourse.completedLessons.includes(l.id)).map((l) => l.id);
  }
  const count = Math.round(((myCourse.progress ?? 0) / 100) * lessons.length);
  return lessons.slice(0, count).map((lesson) => lesson.id);
}

function getAccess(store, user, courseId) {
  requireUser(user);
  const course = findCourse(store, courseId);
  const profile = store.getProfile(user.id);
  const myCourse = profile?.myCourses.find((item) => item.courseId === course.id) ?? null;
  const canManage =
    user.role === 'admin' || (user.role === 'teacher' && course.teacherId === user.id);
  if (!myCourse && !canManage) throw fail(403, '購買課程後才能進入學習頁');
  return { course, profile, myCourse, canManage };
}

function getUnits(store, course) {
  if (course.units?.length) return course.units;
  return store.getCourseDetail(course).units;
}

function findReview(store, userId, courseId) {
  return store
    .list('reviews')
    .find((review) => review.userId === userId && review.courseId === courseId);
}

export function getLearning(store, user, courseId) {
  const { course, myCourse } = getAccess(store, user, courseId);
  const units = getUnits(store, course);
  const lessons = buildLessons(units);
  return {
    course: { id: course.id, title: course.title, author: course.author, image: course.image },
    units: units.map(({ id, title }) => ({ id, title })),
    lessons,
    enrolled: Boolean(myCourse),
    completedLessons: getCompletedLessons(myCourse, lessons),
    lastLessonId: myCourse?.lastLessonId ?? null,
    myReview: findReview(store, user.id, course.id) ?? null,
  };
}

export function saveProgress(store, user, courseId, { lessonId, completed }) {
  const { course, profile, myCourse } = getAccess(store, user, courseId);
  if (!myCourse) throw fail(403, '只有購買課程的學生會記錄學習進度');
  const lessons = buildLessons(getUnits(store, course));
  if (!lessons.some((lesson) => lesson.id === lessonId)) throw fail(404, '找不到章節');

  const done = new Set(getCompletedLessons(myCourse, lessons));
  if (completed === true) done.add(lessonId);
  if (completed === false) done.delete(lessonId);
  const completedLessons = lessons.filter((l) => done.has(l.id)).map((l) => l.id);

  const changes = { lastLessonId: lessonId, lastStudy: timestamp() };
  if (completed !== undefined) {
    changes.completedLessons = completedLessons;
    changes.progress = Math.round((completedLessons.length / lessons.length) * 100);
  }
  const myCourses = profile.myCourses.map((item) =>
    item.courseId === course.id ? { ...item, ...changes } : item
  );
  const finished = myCourses.filter((item) => item.progress >= 100).length;
  const achievements = profile.achievements.map((item) =>
    item.label === '完成課程' ? { ...item, value: `${finished} 門` } : item
  );
  store.saveProfile({ ...profile, myCourses, achievements });
  return { completedLessons, progress: changes.progress ?? myCourse.progress ?? 0 };
}

function toPublicReview(review) {
  return {
    id: review.id,
    name: review.name,
    rating: review.satisfaction,
    recommend: review.recommend,
    text: review.text,
    createdAt: review.createdAt,
  };
}

export function getCourseReviews(store, courseId) {
  return store
    .list('reviews')
    .filter((review) => review.courseId === Number(courseId))
    .sort((a, b) => b.id - a.id)
    .map(toPublicReview);
}

function cleanScore(value, label) {
  const score = Number(value);
  if (!Number.isInteger(score) || score < 1 || score > 5) throw fail(400, `請選擇${label}`);
  return score;
}

export function saveReview(store, user, courseId, data) {
  const { course, myCourse } = getAccess(store, user, courseId);
  if (!myCourse) throw fail(403, '購買課程後才能評價');
  const values = {
    recommend: cleanScore(data.recommend, '推薦度'),
    satisfaction: cleanScore(data.satisfaction, '滿意度'),
    text: cleanText(data.text, '評價描述', 500),
    createdAt: timestamp(),
  };

  const reviews = store.list('reviews');
  const existing = findReview(store, user.id, course.id);
  const review = existing
    ? { ...existing, ...values }
    : { id: nextId(reviews), courseId: course.id, userId: user.id, name: user.name, ...values };
  store.save(
    'reviews',
    existing
      ? reviews.map((item) => (item.id === existing.id ? review : item))
      : [...reviews, review]
  );
  if (!existing) {
    notify(store, {
      userId: course.teacherId,
      type: 'course_review',
      title: '新的課程評價',
      message: `${user.name} 評價了「${course.title}」。`,
      link: `/course/${course.id}`,
    });
  }
  return review;
}

export function getDiscussions(store, user, courseId) {
  const { course } = getAccess(store, user, courseId);
  return store
    .list('discussions')
    .filter((item) => item.courseId === course.id)
    .sort((a, b) => b.id - a.id);
}

export function createDiscussion(store, user, courseId, { lessonId, text, agreed }) {
  const { course } = getAccess(store, user, courseId);
  const lessons = buildLessons(getUnits(store, course));
  const lesson = lessons.find((item) => item.id === lessonId);
  if (!lesson) throw fail(404, '找不到章節');
  if (agreed !== true) throw fail(400, '請先勾選已了解發問規範');

  const discussions = store.list('discussions');
  const discussion = {
    id: nextId(discussions),
    courseId: course.id,
    lessonId,
    lessonTitle: lesson.title,
    userId: user.id,
    name: user.name,
    role: user.role ?? 'student',
    text: cleanText(text, '問題描述', 1000),
    createdAt: timestamp(),
    replies: [],
  };
  store.save('discussions', [...discussions, discussion]);
  if (course.teacherId !== user.id) {
    notify(store, {
      userId: course.teacherId,
      type: 'course_question',
      title: '學生留言',
      message: `${user.name} 在「${course.title}」發問：${discussion.text.slice(0, 60)}`,
      link: `/learn/${course.id}?lesson=${lessonId}#discussion`,
    });
  }
  return discussion;
}

export function addReply(store, user, courseId, discussionId, { text }) {
  const { course } = getAccess(store, user, courseId);
  const discussions = store.list('discussions');
  const discussion = discussions.find(
    (item) => item.id === Number(discussionId) && item.courseId === course.id
  );
  if (!discussion) throw fail(404, '找不到留言');

  const reply = {
    id: nextId(discussion.replies),
    userId: user.id,
    name: user.name,
    role: user.role ?? 'student',
    text: cleanText(text, '回覆內容', 1000),
    createdAt: timestamp(),
  };
  const updated = { ...discussion, replies: [...discussion.replies, reply] };
  store.save(
    'discussions',
    discussions.map((item) => (item.id === discussion.id ? updated : item))
  );

  new Set([discussion.userId, course.teacherId]).forEach((userId) => {
    if (userId === user.id) return;
    notify(store, {
      userId,
      type: 'course_reply',
      title: '新的回覆',
      message: `${user.name} 在「${course.title}」回覆：${reply.text.slice(0, 60)}`,
      link: `/learn/${course.id}?lesson=${discussion.lessonId}#discussion`,
    });
  });
  return updated;
}

import { fail, findCourse, requireUser, timestamp } from './common.js';

// 前端每 30 秒回報一次；單次上限避免誤報大量時數
const MAX_SECONDS = 60;

function dayBefore(days) {
  const date = new Date();
  date.setDate(date.getDate() - days);
  return timestamp(date).slice(0, 10);
}

export function recordStudy(store, user, courseId, { seconds }) {
  requireUser(user);
  const course = findCourse(store, courseId);
  const enrolled = store
    .getProfile(user.id)
    .myCourses.some((item) => item.courseId === course.id);
  if (!enrolled) throw fail(403, '只有購買課程的學生會記錄學習時數');
  if (!Number.isInteger(seconds) || seconds < 1 || seconds > MAX_SECONDS) {
    throw fail(400, '學習時數格式錯誤');
  }

  const date = dayBefore(0);
  const logs = store.list('studyLogs');
  const today = logs.find(
    (item) => item.userId === user.id && item.courseId === course.id && item.date === date
  );
  store.save(
    'studyLogs',
    today
      ? logs.map((item) => (item === today ? { ...item, seconds: item.seconds + seconds } : item))
      : [...logs, { userId: user.id, courseId: course.id, date, seconds }]
  );
  return { seconds: (today?.seconds ?? 0) + seconds };
}

// 今天還沒上課時，從昨天開始往前算，連續紀錄不會在凌晨歸零
export function countStreak(dates) {
  const studied = new Set(dates);
  const start = studied.has(dayBefore(0)) ? 0 : 1;
  let days = 0;
  while (studied.has(dayBefore(start + days))) days += 1;
  return days;
}

function formatStudyTime(seconds) {
  const minutes = Math.floor(seconds / 60);
  return minutes < 60 ? `${minutes} 分鐘` : `${Math.floor(minutes / 60)} 小時`;
}

export function getAchievements(store, userId) {
  const logs = store.list('studyLogs').filter((item) => item.userId === userId);
  const total = logs.reduce((sum, item) => sum + item.seconds, 0);
  const completed = store.getProfile(userId).myCourses.filter((item) => item.progress >= 100);
  return [
    { id: 1, label: '連續學習', value: `${countStreak(logs.map((item) => item.date))} 天` },
    { id: 2, label: '累積學習時數', value: formatStudyTime(total) },
    { id: 3, label: '完成課程', value: `${completed.length} 門` },
  ];
}

// 示範資料以「幾天前」記錄，載入時換算成日期，連續天數才不會隨時間失效
export function fromSeed(logs) {
  return logs.map(({ userId, courseId, daysAgo, minutes }) => ({
    userId,
    courseId,
    date: dayBefore(daysAgo),
    seconds: minutes * 60,
  }));
}

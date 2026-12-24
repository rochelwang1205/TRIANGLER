// services 內是伺服器（server/server.js）與靜態模式（staticApi.js）共用的規則。
// store 介面：list(name)、save(name, items)、getProfile(userId)、saveProfile(profile)、
// getCourseDetail(course)、hashPassword(password)、verifyPassword(password, hash)、hashToken(token)

export function fail(status, message) {
  const error = new Error(message);
  error.status = status;
  return error;
}

export function requireUser(user, roles) {
  if (!user) throw fail(401, '請先登入');
  if (roles && !roles.includes(user.role ?? 'student')) throw fail(403, '權限不足');
  return user;
}

export function nextId(items) {
  return items.length ? Math.max(...items.map((item) => item.id)) + 1 : 1;
}

export function timestamp(date = new Date()) {
  const pad = (value) => String(value).padStart(2, '0');
  const day = [date.getFullYear(), pad(date.getMonth() + 1), pad(date.getDate())].join('-');
  return `${day} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function cleanText(value, label, max) {
  const text = typeof value === 'string' ? value.trim() : '';
  if (!text) throw fail(400, `請填寫${label}`);
  if (text.length > max) throw fail(400, `${label}最多 ${max} 個字`);
  return text;
}

export function findCourse(store, courseId) {
  const course = store.list('courses').find((item) => item.id === Number(courseId));
  if (!course) throw fail(404, '找不到課程');
  return course;
}

export function notify(store, { userId, type, title, message, link }) {
  const notifications = store.list('notifications');
  store.save('notifications', [
    ...notifications,
    {
      id: nextId(notifications),
      userId,
      type,
      title,
      message,
      ...(link ? { link } : {}),
      read: false,
      createdAt: timestamp(),
    },
  ]);
}

// 核准後可設定未來的上架時間，時間到之前不對外顯示
export function isLive(course, now = Date.now()) {
  if (course.status !== 'published') return false;
  return !course.publishAt || new Date(course.publishAt).getTime() <= now;
}

// 接受真實存在的 YYYY-MM-DD
export function isDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

// 1900 年以後、今天以前的日期
export function isPastDate(value, now = new Date()) {
  return isDate(value) && value >= '1900-01-01' && value < timestamp(now).slice(0, 10);
}

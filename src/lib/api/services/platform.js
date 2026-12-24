import {
  cleanText,
  fail,
  findCourse,
  nextId,
  notify,
  requireUser,
  timestamp,
} from './common.js';

export const TAG_STYLES = ['yellow', 'blue', 'purple', 'green', 'red'];
export const ANNOUNCEMENT_TYPES = ['系統公告', '課程消息', '優惠活動'];

const AD_IMAGE = /^(\/images\/|data:image\/(jpeg|png|webp);base64,)/;
// 站內路徑不可以是 // 或 /\ 開頭，瀏覽器會當成其他網站
const AD_LINK = /^(\/(?![/\\])|https?:\/\/)/;

function requireAdmin(user) {
  return requireUser(user, ['admin']);
}

function findItem(store, name, id, label) {
  const item = store.list(name).find((entry) => entry.id === Number(id));
  if (!item) throw fail(404, `找不到${label}`);
  return item;
}

function addItem(store, name, values) {
  const items = store.list(name);
  const item = { id: nextId(items), ...values };
  store.save(name, [...items, item]);
  return item;
}

function replaceItem(store, name, item) {
  store.save(name, store.list(name).map((entry) => (entry.id === item.id ? item : entry)));
  return item;
}

function removeItem(store, name, id) {
  store.save(name, store.list(name).filter((entry) => entry.id !== id));
  return { message: '已刪除' };
}

// --- 課程審核 ---
function cleanListing(store, { publishAt, tagIds = [] }) {
  const time = publishAt ? new Date(publishAt) : null;
  if (time && Number.isNaN(time.getTime())) throw fail(400, '上架時間格式錯誤');
  const known = store.list('tags').map((tag) => tag.id);
  if (!Array.isArray(tagIds) || tagIds.some((id) => !known.includes(id))) {
    throw fail(400, '分類標籤不存在，請重新選擇');
  }
  return { publishAt: time?.toISOString() ?? null, tagIds };
}

function requireFuture(publishAt) {
  if (publishAt && new Date(publishAt).getTime() <= Date.now()) {
    throw fail(400, '上架時間必須晚於現在；要立即上架請留空');
  }
}

export function reviewCourse(store, user, courseId, { action, reason, ...listing }) {
  requireAdmin(user);
  if (!['approve', 'reject'].includes(action)) throw fail(400, '無效的審核動作');
  const course = findCourse(store, courseId);
  if (course.status !== 'pending_review') throw fail(400, '此課程不在待審核狀態');

  const approved = action === 'approve';
  const values = approved ? cleanListing(store, listing) : {};
  requireFuture(values.publishAt);
  const result = values.publishAt
    ? `已通過審核，將於 ${timestamp(new Date(values.publishAt))} 上架。`
    : '已通過審核並上架。';
  notify(store, {
    userId: course.teacherId,
    type: 'course_review_result',
    title: approved ? '課程審核通過' : '課程審核未通過',
    message: approved
      ? `「${course.title}」${result}`
      : `「${course.title}」未通過審核。${reason ? `原因：${reason}` : ''}`,
    link: approved ? `/course/${course.id}` : `/teacher/courses/${course.id}/edit`,
  });
  return replaceItem(store, 'courses', {
    ...course,
    ...values,
    status: approved ? 'published' : 'rejected',
  });
}

export function updateListing(store, user, courseId, data) {
  requireAdmin(user);
  const course = findCourse(store, courseId);
  if (course.status !== 'published') throw fail(400, '只有已核准的課程可以修改上架設定');
  const values = cleanListing(store, data);
  if (values.publishAt !== (course.publishAt ?? null)) requireFuture(values.publishAt);
  return replaceItem(store, 'courses', { ...course, ...values });
}

// --- 標籤 ---
function cleanTag(store, data, id) {
  const name = cleanText(data.name, '標籤名稱', 12);
  if (store.list('tags').some((tag) => tag.name === name && tag.id !== id)) {
    throw fail(409, '已有相同名稱的標籤');
  }
  if (!TAG_STYLES.includes(data.style)) throw fail(400, '請選擇標籤樣式');
  return { name, description: cleanText(data.description, '用途描述', 100), style: data.style };
}

export function getTags(store) {
  return store.list('tags');
}

export function createTag(store, user, data) {
  requireAdmin(user);
  return addItem(store, 'tags', cleanTag(store, data));
}

export function updateTag(store, user, id, data) {
  requireAdmin(user);
  const tag = findItem(store, 'tags', id, '標籤');
  return replaceItem(store, 'tags', { ...tag, ...cleanTag(store, data, tag.id) });
}

export function deleteTag(store, user, id) {
  requireAdmin(user);
  const tag = findItem(store, 'tags', id, '標籤');
  store.save(
    'courses',
    store.list('courses').map((course) =>
      course.tagIds?.includes(tag.id)
        ? { ...course, tagIds: course.tagIds.filter((tagId) => tagId !== tag.id) }
        : course
    )
  );
  return removeItem(store, 'tags', tag.id);
}

// --- 平台通知 ---
function cleanAnnouncement(data) {
  if (!ANNOUNCEMENT_TYPES.includes(data.type)) throw fail(400, '請選擇通知類型');
  return {
    title: cleanText(data.title, '標題', 50),
    type: data.type,
    content: cleanText(data.content, '內文描述', 500),
  };
}

export function getAnnouncements(store, user) {
  requireAdmin(user);
  return [...store.list('announcements')].sort((a, b) => b.id - a.id);
}

export function createAnnouncement(store, user, data) {
  requireAdmin(user);
  return addItem(store, 'announcements', {
    ...cleanAnnouncement(data),
    status: 'draft',
    updatedAt: timestamp(),
  });
}

function findDraft(store, id) {
  const announcement = findItem(store, 'announcements', id, '平台通知');
  if (announcement.status !== 'draft') throw fail(400, '已發布的通知無法修改');
  return announcement;
}

export function updateAnnouncement(store, user, id, data) {
  requireAdmin(user);
  return replaceItem(store, 'announcements', {
    ...findDraft(store, id),
    ...cleanAnnouncement(data),
    updatedAt: timestamp(),
  });
}

export function publishAnnouncement(store, user, id) {
  requireAdmin(user);
  const announcement = findDraft(store, id);
  store.list('users').forEach((receiver) =>
    notify(store, {
      userId: receiver.id,
      type: 'announcement',
      title: `【${announcement.type}】${announcement.title}`,
      message: announcement.content,
    })
  );
  return replaceItem(store, 'announcements', {
    ...announcement,
    status: 'published',
    updatedAt: timestamp(),
  });
}

export function deleteAnnouncement(store, user, id) {
  requireAdmin(user);
  return removeItem(store, 'announcements', findDraft(store, id).id);
}

// --- 支付系統 ---
export function getPaymentMethods(store) {
  return store.list('paymentMethods').filter((method) => method.enabled);
}

export function getAllPaymentMethods(store, user) {
  requireAdmin(user);
  return store.list('paymentMethods');
}

export function updatePaymentMethod(store, user, id, { enabled, note }) {
  requireAdmin(user);
  const method = findItem(store, 'paymentMethods', id, '付款方式');
  const others = getPaymentMethods(store).filter((item) => item.id !== method.id);
  if (enabled === false && !others.length) throw fail(400, '至少要保留一種付款方式');
  return replaceItem(store, 'paymentMethods', {
    ...method,
    ...(enabled === undefined ? {} : { enabled: Boolean(enabled) }),
    ...(note === undefined ? {} : { note: String(note).trim().slice(0, 60) }),
  });
}

export function findPaymentMethod(store, id) {
  const method = getPaymentMethods(store).find((item) => item.id === Number(id));
  if (!method) throw fail(400, '這個付款方式目前無法使用，請重新選擇');
  return method;
}

// --- 廣告 ---
function cleanAd(data) {
  const values = {};
  if (data.title !== undefined) values.title = cleanText(data.title, '標題', 40);
  if (data.link !== undefined) {
    values.link = String(data.link).trim();
    if (!AD_LINK.test(values.link)) {
      throw fail(400, '連結請以 / 開頭（站內頁面）或填寫 https:// 網址');
    }
  }
  if (data.image !== undefined) {
    if (!AD_IMAGE.test(data.image)) throw fail(400, '廣告圖片格式錯誤');
    values.image = data.image;
  }
  if (data.active !== undefined) values.active = Boolean(data.active);
  return values;
}

export function getActiveAds(store) {
  return store
    .list('ads')
    .filter((ad) => ad.active)
    .sort((a, b) => a.sortOrder - b.sortOrder);
}

export function getAllAds(store, user) {
  requireAdmin(user);
  return store.list('ads');
}

export function createAd(store, user, data) {
  requireAdmin(user);
  const ads = store.list('ads');
  return addItem(store, 'ads', {
    image: '/images/courses/hot-1.png',
    link: '/',
    active: true,
    sortOrder: Math.max(0, ...ads.map((ad) => ad.sortOrder)) + 1,
    ...cleanAd({ ...data, title: data.title ?? '' }),
  });
}

export function updateAd(store, user, id, data) {
  requireAdmin(user);
  return replaceItem(store, 'ads', { ...findItem(store, 'ads', id, '廣告'), ...cleanAd(data) });
}

export function deleteAd(store, user, id) {
  requireAdmin(user);
  return removeItem(store, 'ads', findItem(store, 'ads', id, '廣告').id);
}

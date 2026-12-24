import express from 'express';
import { rateLimit } from 'express-rate-limit';
import { fileURLToPath } from 'url';
import path from 'path';
import fs from 'fs';
import { randomUUID } from 'crypto';
import yaml from 'yaml';
import swaggerUi from 'swagger-ui-express';
import {
  buildDefaultCourseDetail,
  computeAdminStats,
  generateOrderId,
  mergeCourseWithDetail,
} from './helpers.js';
import { setupDatabase } from './db/setup.js';
import { withStore } from './db/store.js';
import {
  clearSessionCookie,
  endOtherSessions,
  endSession,
  getSessionUser,
  guestCookie,
  setSessionCookie,
  startSession,
} from './session.js';
import {
  cleanText,
  fail,
  findCourse,
  isLive,
  nextId,
  requireUser,
  timestamp,
} from '../src/lib/api/services/common.js';
import * as auth from '../src/lib/api/services/auth.js';
import { filterCourses } from '../src/lib/api/services/catalog.js';
import * as learning from '../src/lib/api/services/learning.js';
import * as platform from '../src/lib/api/services/platform.js';
import * as teaching from '../src/lib/api/services/teaching.js';
import { recommendCourses } from '../src/features/recommend/utils/recommendCourses.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = process.env.PORT ?? 3001;
const CART_MAX = 3;
const ORDER_STATUSES = ['completed', 'pending', 'refunded', 'cancelled'];
const ROLES = ['student', 'teacher', 'admin'];
const UPLOADS_DIR = path.join(__dirname, 'uploads');
const APP_URL = process.env.APP_URL ?? 'http://localhost:3000/TRIANGLER';

const app = express();
app.disable('x-powered-by');
// 課程封面以 data URL 隨課程資料送出，需要比預設 100 KB 更大的上限
app.use(express.json({ limit: '2mb' }));

const swaggerDocument = yaml.parse(fs.readFileSync(path.join(__dirname, 'swagger.yaml'), 'utf8'));
app.use('/docs', swaggerUi.serve, swaggerUi.setup(swaggerDocument));

// action 收到 (store, user, req)，回傳值就是 JSON 回應
function handle(action, successStatus = 200) {
  return async (req, res, next) => {
    try {
      const result = await withStore((store) => action(store, getSessionUser(store, req), req), {
        readOnly: req.method === 'GET',
      });
      res.status(successStatus).json(result);
    } catch (error) {
      next(error);
    }
  };
}

// 登入成功：建立 session 並寫入 cookie，回應只包含會員資料
function handleLogin(action, successStatus = 200) {
  return async (req, res, next) => {
    try {
      const { user, token } = await withStore((store) => {
        const result = action(store, req);
        return { ...result, token: startSession(store, result.user.id) };
      });
      setSessionCookie(res, token);
      res.status(successStatus).json({ user });
    } catch (error) {
      next(error);
    }
  };
}

// 同一來源 15 分鐘內失敗 10 次就暫停，避免猜密碼
const limitFailures = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  skipSuccessfulRequests: true,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: '嘗試次數過多，請 15 分鐘後再試' },
});

function addItem(store, name, values) {
  const items = store.list(name);
  store.save(name, [...items, { id: nextId(items), ...values }]);
}

function replaceItem(store, name, item) {
  store.save(name, store.list(name).map((entry) => (entry.id === item.id ? item : entry)));
  return item;
}

function findOrder(store, id) {
  const order = store.list('orders').find((item) => item.id === id);
  if (!order) throw fail(404, '找不到訂單');
  return order;
}

function setOrderStatus(store, order, status) {
  if (!ORDER_STATUSES.includes(status)) throw fail(400, '訂單狀態不正確');
  return replaceItem(store, 'orders', { ...order, status });
}

const newestFirst = (a, b) => new Date(b.createdAt) - new Date(a.createdAt);

app.get('/api', (req, res) => {
  res.json({ message: 'Triangle API', docs: `http://localhost:${PORT}/docs` });
});

// --- 登入註冊 ---
app.post('/api/auth/login', limitFailures, handleLogin((store, req) =>
  auth.login(store, req.body)));

app.post('/api/auth/register', handleLogin((store, req) => auth.register(store, req.body), 201));

app.post('/api/auth/social', handleLogin((store, req) =>
  auth.socialLogin(store, req.body.provider)));

app.get('/api/auth/session', handle((store, user) => ({
  user: user && auth.toPublicUser(user),
})));

app.post('/api/auth/logout', (req, res, next) => {
  clearSessionCookie(res);
  handle((store) => {
    endSession(store, req);
    return { message: '已登出' };
  })(req, res, next);
});

// 沒有串接寄信服務：信件存在 emails 資料表
app.post('/api/auth/forgot-password', limitFailures, handle((store, user, req) => {
  const { token, email, maskedEmail, minutes } = auth.requestPasswordReset(store, req.body.account);
  addItem(store, 'emails', {
    to: email,
    subject: '重設您的 Triangle 密碼',
    body: `請在 ${minutes} 分鐘內開啟連結設定新密碼：${APP_URL}/reset-password?token=${token}`,
  });
  return { email: maskedEmail, minutes };
}));

app.post('/api/auth/reset-password', limitFailures, handle((store, user, req) => {
  const { userId } = auth.resetPassword(store, req.body);
  // 重設密碼後，所有裝置都要重新登入
  store.save('sessions', store.list('sessions').filter((item) => item.userId !== userId));
  return { message: '密碼重設成功' };
}));

// --- 網站內容 ---
app.get('/api/faqCategories', handle((store) => store.list('faqCategories')));
app.get('/api/quizQuestions', handle((store) => store.list('quizQuestions')));
app.get('/api/testimonials', handle((store) => store.list('testimonials')));
app.get('/api/themes', handle((store) => store.list('themes')));
app.get('/api/popularSearches', handle((store) => store.list('popularSearches')));
app.get('/api/tags', handle((store) => platform.getTags(store)));
app.get('/api/active-ads', handle((store) => platform.getActiveAds(store)));
app.get('/api/payment-methods', handle((store) => platform.getPaymentMethods(store)));

app.post('/api/inquiries', handle((store, user, req) => {
  const inquiry = {
    name: cleanText(req.body.name, '稱呼', 50),
    email: cleanText(req.body.email, '聯絡信箱', 100),
    message: cleanText(req.body.message, '問題描述', 1000),
  };
  if (!auth.isEmail(inquiry.email)) throw fail(400, '請輸入有效 Email');
  addItem(store, 'inquiries', inquiry);
  return { delivered: true };
}, 201));

// --- 課程 ---
app.get('/api/courses', handle((store, user, req) => {
  const params = { ...req.query };
  if (params.status) {
    requireUser(user, ['teacher', 'admin']);
    if (user.role === 'teacher') params.teacherId = user.id;
  }
  return filterCourses(store.list('courses'), params).map(teaching.hideUnits);
}));

app.get('/api/courses/:id', handle((store, user, req) => {
  const course = findCourse(store, req.params.id);
  const canPreview =
    user?.role === 'admin' || (user?.role === 'teacher' && course.teacherId === user.id);
  if (!isLive(course) && !canPreview) throw fail(404, '找不到課程');

  const detail = store.list('courseDetails').find((item) => item.courseId === course.id);
  const merged = teaching.withCourseUnits(
    mergeCourseWithDetail(course, detail ?? buildDefaultCourseDetail(course)),
    course
  );
  return { ...merged, reviews: [...learning.getCourseReviews(store, course.id), ...merged.reviews] };
}));

app.post('/api/recommend', handle((store, user, req) => {
  const { answers } = req.body;
  if (!Array.isArray(answers) || !answers.length) throw fail(400, '請提供測驗答案');
  return { courses: recommendCourses(store.list('courses'), answers) };
}));

// --- 購物車 ---
app.use('/api/cart', guestCookie);

const memberCart = (user) => ({ userId: user.id, guestId: null });
const guestCart = (req) => ({ userId: null, guestId: req.guestId });
const currentCart = (user, req) => (user ? memberCart(user) : guestCart(req));
const isIn = ({ userId, guestId }) => (item) => item.userId === userId && item.guestId === guestId;

function getCart(store, cart) {
  return store
    .list('cartItems')
    .filter(isIn(cart))
    .map(({ courseId, title, price }) => ({ id: courseId, title, price }));
}

function setCart(store, cart, items) {
  const all = store.list('cartItems');
  const saved = all.filter(isIn(cart));
  store.save('cartItems', [
    ...all.filter((item) => !saved.includes(item)),
    ...items.map(
      ({ id: courseId, title, price }) =>
        saved.find((item) => item.courseId === courseId) ?? { ...cart, courseId, title, price }
    ),
  ]);
  return { items };
}

app.get('/api/cart', handle((store, user, req) => ({
  items: getCart(store, currentCart(user, req)),
})));

app.post('/api/cart', handle((store, user, req) => {
  if (!req.body.courseId) throw fail(400, '請提供課程 ID');
  const { id, title, price, ...course } = findCourse(store, req.body.courseId);
  if (!isLive(course)) throw fail(404, '找不到課程');

  const cart = currentCart(user, req);
  const items = getCart(store, cart);
  if (items.some((item) => item.id === id)) throw fail(409, '此課程已在購物車中');
  if (items.length >= CART_MAX) throw fail(400, '購物車已達上限');
  return setCart(store, cart, [...items, { id, title, price }]);
}));

app.delete('/api/cart/:courseId', handle((store, user, req) => {
  const cart = currentCart(user, req);
  const items = getCart(store, cart).filter((item) => item.id !== Number(req.params.courseId));
  return setCart(store, cart, items);
}));

app.delete('/api/cart', handle((store, user, req) => setCart(store, currentCart(user, req), [])));

app.post('/api/cart/merge-guest', handle((store, user, req) => {
  requireUser(user);
  const items = getCart(store, memberCart(user));
  const added = getCart(store, guestCart(req)).filter(
    (guest) => !items.some(({ id }) => id === guest.id)
  );
  setCart(store, guestCart(req), []);
  return setCart(store, memberCart(user), [...items, ...added].slice(0, CART_MAX));
}));

// --- 會員 ---
function buildProfile(store, userId) {
  return auth.buildProfileResponse(
    store.list('users').find((item) => item.id === userId),
    store.getProfile(userId),
    store.list('orders').filter((order) => order.userId === userId)
  );
}

app.get('/api/profile', handle((store, user) => buildProfile(store, requireUser(user).id)));

app.patch('/api/settings/profile', handle((store, user, req) => {
  auth.updateProfile(store, user, req.body);
  return buildProfile(store, user.id);
}));

app.patch('/api/settings/password', handle((store, user, req) => {
  const result = auth.changePassword(store, user, req.body);
  endOtherSessions(store, req, user.id);
  return result;
}));

app.post('/api/likeGoods', handle((store, user, req) => {
  requireUser(user);
  if (!req.body.courseId) throw fail(400, '請提供課程 ID');
  const { id: courseId, title, image, tag, level } = findCourse(store, req.body.courseId);
  const profile = store.getProfile(user.id);
  if (profile.savedCourses.some((item) => item.courseId === courseId)) {
    throw fail(409, '此課程已在收藏中');
  }
  const savedCourses = [...profile.savedCourses, { courseId, title, image, tag, level }];
  store.saveProfile({ ...profile, savedCourses });
  return { savedCourses };
}, 201));

app.delete('/api/likeGoods/:courseId', handle((store, user, req) => {
  requireUser(user);
  const profile = store.getProfile(user.id);
  const savedCourses = profile.savedCourses.filter(
    (item) => item.courseId !== Number(req.params.courseId)
  );
  store.saveProfile({ ...profile, savedCourses });
  return { savedCourses };
}));

// --- 購買 ---
app.post('/api/purchase', handle((store, user, req) => {
  requireUser(user);
  const items = getCart(store, memberCart(user));
  if (!items.length) throw fail(400, '購物車是空的');

  const paymentMethod = platform.findPaymentMethod(store, req.body.paymentMethodId).name;
  const orders = items.map((item) => ({
    id: generateOrderId(),
    userId: user.id,
    courseId: item.id,
    title: item.title,
    price: item.price,
    status: 'completed',
    paymentMethod,
    date: timestamp().slice(0, 10),
  }));
  store.save('orders', [...store.list('orders'), ...orders]);

  const profile = store.getProfile(user.id);
  const added = items
    .filter((item) => !profile.myCourses.some(({ courseId }) => courseId === item.id))
    .map((item) => ({
      courseId: item.id,
      title: item.title,
      image: findCourse(store, item.id).image,
      progress: 0,
      completedLessons: [],
      lastStudy: timestamp(),
    }));
  store.saveProfile({ ...profile, myCourses: [...profile.myCourses, ...added] });
  setCart(store, memberCart(user), []);
  return { orders };
}, 201));

function findOwnOrder(store, user, id) {
  requireUser(user);
  const order = findOrder(store, id);
  if (order.userId !== user.id) throw fail(404, '找不到訂單');
  return order;
}

app.get('/api/purchaseHistory', handle((store, user) => {
  requireUser(user);
  return store.list('orders').filter((order) => order.userId === user.id);
}));

app.get('/api/purchaseHistory/:id', handle((store, user, req) =>
  findOwnOrder(store, user, req.params.id)));

app.patch('/api/purchaseHistory/:id', handle((store, user, req) => {
  const order = findOwnOrder(store, user, req.params.id);
  if (req.body.status !== 'refunded') throw fail(400, '只能申請退款');
  return setOrderStatus(store, order, req.body.status);
}));

// --- 學習 ---
app.get('/api/learning/:courseId', handle((store, user, req) =>
  learning.getLearning(store, user, req.params.courseId)));

app.post('/api/learning/:courseId/progress', handle((store, user, req) =>
  learning.saveProgress(store, user, req.params.courseId, req.body)));

app.put('/api/learning/:courseId/review', handle((store, user, req) =>
  learning.saveReview(store, user, req.params.courseId, req.body)));

app.get('/api/learning/:courseId/discussions', handle((store, user, req) =>
  learning.getDiscussions(store, user, req.params.courseId)));

app.post('/api/learning/:courseId/discussions', handle((store, user, req) =>
  learning.createDiscussion(store, user, req.params.courseId, req.body), 201));

app.post('/api/learning/:courseId/discussions/:discussionId/replies', handle((store, user, req) =>
  learning.addReply(store, user, req.params.courseId, req.params.discussionId, req.body), 201));

// --- 通知 ---
app.get('/api/notifications', handle((store, user) => {
  requireUser(user);
  return store
    .list('notifications')
    .filter((item) => item.userId === user.id)
    .sort((a, b) => b.id - a.id);
}));

app.patch('/api/notifications/read-all', handle((store, user) => {
  requireUser(user);
  store.save(
    'notifications',
    store
      .list('notifications')
      .map((item) => (item.userId === user.id && !item.read ? { ...item, read: true } : item))
  );
  return { message: '已全部標為已讀' };
}));

app.patch('/api/notifications/:id/read', handle((store, user, req) => {
  requireUser(user);
  const notification = store
    .list('notifications')
    .find((item) => item.id === Number(req.params.id) && item.userId === user.id);
  if (!notification) throw fail(404, '找不到通知');
  return replaceItem(store, 'notifications', { ...notification, read: true });
}));

// --- 老師 ---
app.get('/api/teacher/courses', handle((store, user) => {
  requireUser(user, ['teacher']);
  return store.list('courses').filter((item) => item.teacherId === user.id).sort(newestFirst);
}));

app.post('/api/teacher/courses', handle((store, user, req) =>
  teaching.createCourse(store, user, req.body), 201));

app.patch('/api/teacher/courses/:id', handle((store, user, req) =>
  teaching.updateCourse(store, user, req.params.id, req.body)));

app.post('/api/teacher/courses/:id/submit', handle((store, user, req) =>
  teaching.submitCourse(store, user, req.params.id)));

app.get('/api/teacher/courses/:id/reviews', handle((store, user, req) =>
  teaching.getReviewSummary(store, user, req.params.id)));

app.get('/api/teacher/courses/:id/students', handle((store, user, req) => {
  requireUser(user, ['teacher']);
  const course = findCourse(store, req.params.id);
  if (course.teacherId !== user.id) throw fail(404, '找不到課程');
  return store
    .list('orders')
    .filter((order) => order.courseId === course.id && order.status === 'completed')
    .map((order) => {
      const profile = store.getProfile(order.userId);
      const myCourse = profile.myCourses.find((item) => item.courseId === course.id);
      return {
        userId: order.userId,
        name: store.list('users').find((item) => item.id === order.userId).name,
        email: profile.email,
        progress: myCourse?.progress ?? 0,
        lastStudy: myCourse?.lastStudy ?? null,
        purchasedAt: order.date,
      };
    });
}));

const VIDEO_EXTENSIONS = { 'video/mp4': 'mp4', 'video/webm': 'webm' };

async function requireTeacher(req, res, next) {
  try {
    await withStore((store) => requireUser(getSessionUser(store, req), ['teacher']), { readOnly: true });
    next();
  } catch (error) {
    next(error);
  }
}

app.post(
  '/api/media',
  requireTeacher,
  express.raw({ type: Object.keys(VIDEO_EXTENSIONS), limit: '200mb' }),
  (req, res) => {
    if (!Buffer.isBuffer(req.body) || !req.body.length) {
      return res.status(400).json({ message: '格式錯誤，請上傳 MP4 或 WebM 影片' });
    }
    const name = `${randomUUID()}.${VIDEO_EXTENSIONS[req.headers['content-type']]}`;
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
    fs.writeFileSync(path.join(UPLOADS_DIR, name), req.body);
    res.status(201).json({ url: `/api/media/${name}` });
  }
);

app.use('/api/media', express.static(UPLOADS_DIR));

// --- 管理員 ---
app.get('/api/admin/stats', handle((store, user) => {
  requireUser(user, ['admin']);
  return computeAdminStats(store.list('orders'), store.list('platformStats')[0]);
}));

app.get('/api/admin/courses', handle((store, user, req) => {
  requireUser(user, ['admin']);
  const { status } = req.query;
  return store
    .list('courses')
    .filter((course) => !status || course.status === status)
    .sort(newestFirst);
}));

app.patch('/api/admin/courses/:id/review', handle((store, user, req) =>
  platform.reviewCourse(store, user, req.params.id, req.body)));

app.patch('/api/admin/courses/:id/listing', handle((store, user, req) =>
  platform.updateListing(store, user, req.params.id, req.body)));

app.get('/api/admin/orders', handle((store, user) => {
  requireUser(user, ['admin']);
  return [...store.list('orders')].sort((a, b) => b.date.localeCompare(a.date));
}));

app.patch('/api/admin/orders/:id', handle((store, user, req) => {
  requireUser(user, ['admin']);
  return setOrderStatus(store, findOrder(store, req.params.id), req.body.status);
}));

const withoutPassword = ({ password: _password, ...user }) => user;

app.get('/api/admin/users', handle((store, user) => {
  requireUser(user, ['admin']);
  return store.list('users').map(withoutPassword);
}));

app.patch('/api/admin/users/:id', handle((store, user, req) => {
  requireUser(user, ['admin']);
  const target = store.list('users').find((item) => item.id === Number(req.params.id));
  if (!target) throw fail(404, '找不到使用者');
  const { role = target.role, name = target.name } = req.body;
  if (!ROLES.includes(role)) throw fail(400, '角色不正確');
  const updated = { ...target, role, name: cleanText(name, '姓名', 50) };
  return withoutPassword(replaceItem(store, 'users', updated));
}));

app.post('/api/admin/tags', handle((store, user, req) =>
  platform.createTag(store, user, req.body), 201));

app.patch('/api/admin/tags/:id', handle((store, user, req) =>
  platform.updateTag(store, user, req.params.id, req.body)));

app.delete('/api/admin/tags/:id', handle((store, user, req) =>
  platform.deleteTag(store, user, req.params.id)));

app.get('/api/admin/announcements', handle((store, user) =>
  platform.getAnnouncements(store, user)));

app.post('/api/admin/announcements', handle((store, user, req) =>
  platform.createAnnouncement(store, user, req.body), 201));

app.patch('/api/admin/announcements/:id', handle((store, user, req) =>
  platform.updateAnnouncement(store, user, req.params.id, req.body)));

app.post('/api/admin/announcements/:id/publish', handle((store, user, req) =>
  platform.publishAnnouncement(store, user, req.params.id)));

app.delete('/api/admin/announcements/:id', handle((store, user, req) =>
  platform.deleteAnnouncement(store, user, req.params.id)));

app.get('/api/admin/payment-methods', handle((store, user) =>
  platform.getAllPaymentMethods(store, user)));

app.patch('/api/admin/payment-methods/:id', handle((store, user, req) =>
  platform.updatePaymentMethod(store, user, req.params.id, req.body)));

app.get('/api/admin/ads', handle((store, user) => platform.getAllAds(store, user)));

app.post('/api/admin/ads', handle((store, user, req) =>
  platform.createAd(store, user, req.body), 201));

app.patch('/api/admin/ads/:id', handle((store, user, req) =>
  platform.updateAd(store, user, req.params.id, req.body)));

app.delete('/api/admin/ads/:id', handle((store, user, req) =>
  platform.deleteAd(store, user, req.params.id)));

app.use('/api', (req, res) => res.status(404).json({ message: '找不到資源' }));

app.get('/', (req, res) => res.redirect('/docs'));

// Express 以四個參數辨識錯誤處理函式
app.use((error, req, res, _next) => {
  if (error.status) return res.status(error.status).json({ message: error.message });
  // PostgreSQL 22、23 類錯誤：資料不符合欄位格式或限制
  if (/^2[23]/.test(error.code)) {
    console.error('[資料格式錯誤]', error.message);
    return res.status(400).json({ message: '資料格式錯誤' });
  }
  console.error(error);
  res.status(500).json({ message: '伺服器發生錯誤，請稍後再試' });
});

try {
  if (await setupDatabase()) console.log('資料庫已建立，並寫入示範資料');
} catch (error) {
  console.error(`資料庫無法使用。如果還沒啟動，請執行 npm run db:up\n${error.message || error.code}`);
  process.exit(1);
}

app.listen(PORT, () => {
  console.log(`API：       http://localhost:${PORT}/api`);
  console.log(`Swagger UI：http://localhost:${PORT}/docs`);
});

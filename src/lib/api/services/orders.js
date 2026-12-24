import { ownsCourse } from './cart.js';
import { fail, findCourse, isLive, requireUser, timestamp } from './common.js';
import { findUsableCoupon, getDiscount } from './coupons.js';
import { findPaymentMethod } from './platform.js';

const ORDER_STATUSES = ['completed', 'pending', 'refunded', 'cancelled'];
const STATS_DAYS = 30;

function createOrderId(date) {
  const serial = Math.floor(Math.random() * 90_000_000) + 10_000_000;
  return `${date.replaceAll('-', '')}-${serial}`;
}

// 金額一律用課程與優惠碼目前的資料重新計算，不採用前端傳來的數字
export function createOrder(store, user, { courseIds, paymentMethodId, couponCode }) {
  requireUser(user);
  if (!courseIds.length) throw fail(400, '購物車是空的');
  const courses = courseIds.map((id) => findCourse(store, id));
  const unavailable = courses.find((course) => !isLive(course));
  if (unavailable) throw fail(400, `「${unavailable.title}」目前無法購買，請先移出購物車`);

  const owned = courses.find((course) => ownsCourse(store, user, course.id));
  if (owned) throw fail(400, `你已經擁有「${owned.title}」，請先移出購物車`);

  const method = findPaymentMethod(store, paymentMethodId);
  const coupon = couponCode ? findUsableCoupon(store, user, couponCode) : null;
  const subtotal = courses.reduce((sum, course) => sum + course.price, 0);
  if (coupon && subtotal < coupon.minSpend) {
    throw fail(400, `這個優惠碼需要消費滿 $${coupon.minSpend.toLocaleString()}`);
  }
  const discount = getDiscount(coupon, subtotal);
  const date = timestamp().slice(0, 10);
  const order = {
    id: createOrderId(date),
    userId: user.id,
    items: courses.map(({ id, title, price }) => ({ courseId: id, title, price })),
    subtotal,
    discount,
    total: subtotal - discount,
    couponCode: coupon?.code ?? null,
    paymentMethod: method.name,
    status: 'completed',
    date,
  };
  store.save('orders', [...store.list('orders'), order]);

  enroll(store, order);
  return order;
}

function enroll(store, { userId, items }) {
  const profile = store.getProfile(userId);
  const added = items
    .filter(({ courseId }) => !profile.myCourses.some((item) => item.courseId === courseId))
    .map(({ courseId }) => {
      const { title, image } = findCourse(store, courseId);
      return {
        courseId,
        title,
        image,
        progress: 0,
        completedLessons: [],
        lastStudy: timestamp(),
      };
    });
  store.saveProfile({ ...profile, myCourses: [...profile.myCourses, ...added] });
}

// 退款、取消後不能再上課；同一門課還有其他已付款的訂單時保留
function unenroll(store, { userId, items }) {
  const paid = store
    .list('orders')
    .filter((order) => order.userId === userId && order.status === 'completed')
    .flatMap((order) => order.items.map((item) => item.courseId));
  const removed = items.map((item) => item.courseId).filter((id) => !paid.includes(id));
  const profile = store.getProfile(userId);
  store.saveProfile({
    ...profile,
    myCourses: profile.myCourses.filter((item) => !removed.includes(item.courseId)),
  });
}

function setStatus(store, order, status) {
  const updated = { ...order, status };
  store.save(
    'orders',
    store.list('orders').map((item) => (item.id === order.id ? updated : item))
  );
  if (status === 'completed') enroll(store, updated);
  else unenroll(store, updated);
  return updated;
}

export function getMyOrders(store, user) {
  requireUser(user);
  return store
    .list('orders')
    .filter((order) => order.userId === user.id)
    .sort((a, b) => b.date.localeCompare(a.date));
}

export function getMyOrder(store, user, id) {
  const order = getMyOrders(store, user).find((item) => item.id === id);
  if (!order) throw fail(404, '找不到訂單');
  return order;
}

export function refundMyOrder(store, user, id, { status }) {
  const order = getMyOrder(store, user, id);
  if (status !== 'refunded') throw fail(400, '只能申請退款');
  if (order.status !== 'completed') throw fail(400, '只有已付款的訂單可以退款');
  return setStatus(store, order, status);
}

export function getCourseStudents(store, user, courseId) {
  requireUser(user, ['teacher']);
  const course = findCourse(store, courseId);
  if (course.teacherId !== user.id) throw fail(404, '找不到課程');
  return store
    .list('orders')
    .filter(
      (order) =>
        order.status === 'completed' && order.items.some((item) => item.courseId === course.id)
    )
    .map((order) => {
      const profile = store.getProfile(order.userId);
      const myCourse = profile.myCourses.find((item) => item.courseId === course.id);
      return {
        userId: order.userId,
        name: store.list('users').find((item) => item.id === order.userId)?.name ?? '未知',
        email: profile.email,
        progress: myCourse?.progress ?? 0,
        lastStudy: myCourse?.lastStudy ?? null,
        purchasedAt: order.date,
      };
    });
}

// --- 管理員 ---
export function getAllOrders(store, user) {
  requireUser(user, ['admin']);
  return [...store.list('orders')].sort((a, b) => b.date.localeCompare(a.date));
}

export function updateOrderStatus(store, user, id, { status }) {
  requireUser(user, ['admin']);
  const order = store.list('orders').find((item) => item.id === id);
  if (!order) throw fail(404, '找不到訂單');
  if (!ORDER_STATUSES.includes(status)) throw fail(400, '訂單狀態不正確');
  return setStatus(store, order, status);
}

export function getSalesStats(store, user, totalVisits = 0) {
  requireUser(user, ['admin']);
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - STATS_DAYS);
  const since = timestamp(cutoff).slice(0, 10);
  const recent = store
    .list('orders')
    .filter((order) => order.status === 'completed' && order.date >= since);
  const totalSales = recent.reduce((sum, order) => sum + order.total, 0);
  return {
    totalVisits,
    totalSales,
    totalOrders: recent.length,
    avgOrderValue: recent.length ? Math.round(totalSales / recent.length) : 0,
  };
}

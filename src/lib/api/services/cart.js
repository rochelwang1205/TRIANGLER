import { fail, isLive } from './common.js';

export const CART_MAX = 3;

export function ownsCourse(store, user, courseId) {
  if (!user) return false;
  return store.getProfile(user.id).myCourses.some((item) => item.courseId === courseId);
}

// 回傳加入課程後的購物車內容
export function addCartItem(store, user, items, courseId) {
  const course = store.list('courses').find((item) => item.id === Number(courseId));
  if (!course || !isLive(course)) throw fail(404, '找不到課程');
  if (ownsCourse(store, user, course.id)) throw fail(409, '你已經擁有這門課程');
  if (items.some((item) => item.id === course.id)) throw fail(409, '此課程已在購物車中');
  if (items.length >= CART_MAX) throw fail(400, '購物車已達上限');
  return [...items, { id: course.id, title: course.title, price: course.price }];
}

// 登入後把訪客購物車併入會員購物車，略過已經擁有的課程
export function mergeCartItems(store, user, items, guestItems) {
  const added = guestItems.filter(
    (guest) => !items.some((item) => item.id === guest.id) && !ownsCourse(store, user, guest.id)
  );
  return [...items, ...added].slice(0, CART_MAX);
}

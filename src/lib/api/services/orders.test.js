import { beforeEach, describe, expect, it } from 'vitest';
import { createMemoryStore } from '@/test/memoryStore';
import { addCartItem, mergeCartItems } from './cart';
import { createCoupon, findUsableCoupon, getCoupons, getDiscount, updateCoupon } from './coupons';
import {
  createOrder,
  getCourseStudents,
  getMyOrder,
  getSalesStats,
  refundMyOrder,
  updateOrderStatus,
} from './orders';

const student = { id: 1, name: '小明', role: 'student' };
const other = { id: 2, name: '小華', role: 'student' };
const teacher = { id: 4, name: '老師', role: 'teacher' };
const admin = { id: 5, name: '管理員', role: 'admin' };
const percent = { type: 'percent', value: 10, minSpend: 0 };
const amount = { type: 'amount', value: 500, minSpend: 3000 };

let store;
beforeEach(() => {
  const course = { teacherId: 4, status: 'published' };
  store = createMemoryStore({
    users: [student, other, teacher, admin],
    courses: [
      { ...course, id: 7, title: '寫作班', price: 1995 },
      { ...course, id: 8, title: '口說班', price: 2000 },
      { ...course, id: 9, title: '下架的課', price: 100, status: 'archived' },
    ],
    paymentMethods: [{ id: 1, name: '信用卡', enabled: true }],
    coupons: [
      { id: 1, code: 'TEN', name: '九折', ...percent, listed: true, enabled: true },
      { id: 2, code: 'SAVE500', name: '折 500', ...amount, listed: true, enabled: true },
      { id: 3, code: 'SECRET', name: '隱藏', ...percent, listed: false, enabled: true },
      { id: 4, code: 'OLD', name: '過期', ...percent, listed: true, enabled: true, expiresOn: '2020-01-01' },
      { id: 5, code: 'OFF', name: '停用', ...percent, listed: true, enabled: false },
    ],
  });
});

const buy = (user, courseIds, couponCode) =>
  createOrder(store, user, { courseIds, paymentMethodId: 1, couponCode });

describe('coupons', () => {
  it('rounds percentages, needs the minimum spend, and never exceeds the subtotal', () => {
    expect(getDiscount(percent, 1995)).toBe(200);
    expect(getDiscount(amount, 2999)).toBe(0);
    expect(getDiscount(amount, 3000)).toBe(500);
    expect(getDiscount({ ...amount, minSpend: 0 }, 300)).toBe(300);
    expect(getDiscount(null, 300)).toBe(0);
  });

  it('lists only coupons that can be picked, but accepts hidden codes', () => {
    expect(getCoupons(store, null).map((item) => item.code)).toEqual(['TEN', 'SAVE500']);
    expect(findUsableCoupon(store, student, ' secret ').id).toBe(3);
    ['OLD', 'OFF', 'NOPE'].forEach((code) =>
      expect(() => findUsableCoupon(store, student, code)).toThrow('優惠碼不存在或已過期')
    );
  });

  it('can be used once per member, and again after a refund', () => {
    const order = buy(student, [7], 'TEN');
    expect(getCoupons(store, student).map((item) => item.code)).toEqual(['SAVE500']);
    expect(() => buy(student, [8], 'TEN')).toThrow('這個優惠碼已經使用過');
    expect(buy(other, [8], 'TEN').discount).toBe(200);
    refundMyOrder(store, student, order.id, { status: 'refunded' });
    expect(buy(student, [8], 'TEN').discount).toBe(200);
  });

  it('validates what the admin enters and keeps the code unchanged', () => {
    const data = { code: 'new20', name: '八折', type: 'percent', value: '20', listed: true };
    expect(createCoupon(store, admin, data)).toMatchObject({ id: 6, code: 'NEW20', value: 20 });
    expect(() => createCoupon(store, admin, data)).toThrow('優惠碼已存在');
    expect(() => createCoupon(store, admin, { ...data, code: 'X', value: 101 })).toThrow('3 到 20');
    expect(() => updateCoupon(store, admin, 6, { value: 101 })).toThrow('折扣請填寫');
    expect(() => updateCoupon(store, admin, 6, { expiresOn: '2026-02-30' })).toThrow('到期日');
    expect(updateCoupon(store, admin, 6, { code: 'HACK', enabled: false })).toMatchObject({
      code: 'NEW20',
      enabled: false,
    });
    expect(() => createCoupon(store, student, data)).toThrow('權限不足');
  });
});

describe('orders', () => {
  it('creates one order with every course and the discounted total', () => {
    const order = buy(student, [7, 8], 'SAVE500');
    expect(order).toMatchObject({
      items: [
        { courseId: 7, title: '寫作班', price: 1995 },
        { courseId: 8, title: '口說班', price: 2000 },
      ],
      subtotal: 3995,
      discount: 500,
      total: 3495,
      couponCode: 'SAVE500',
      paymentMethod: '信用卡',
      status: 'completed',
    });
    expect(store.getProfile(1).myCourses.map((item) => item.courseId)).toEqual([7, 8]);
  });

  it('rejects empty carts, unavailable courses, and coupons below the minimum', () => {
    expect(() => buy(student, [])).toThrow('購物車是空的');
    expect(() => buy(student, [9])).toThrow('「下架的課」目前無法購買');
    expect(() => buy(student, [7], 'SAVE500')).toThrow('消費滿 $3,000');
    expect(store.list('orders')).toEqual([]);
  });

  it('shows and refunds only your own orders', () => {
    const { id } = buy(student, [7]);
    expect(() => getMyOrder(store, other, id)).toThrow('找不到訂單');
    expect(() => refundMyOrder(store, student, id, { status: 'completed' })).toThrow('只能申請退款');
    expect(() => updateOrderStatus(store, admin, id, { status: 'x' })).toThrow('訂單狀態不正確');
  });

  it('removes the course after a refund, unless another order paid for it', () => {
    const { id } = buy(student, [7, 8]);
    expect(() => buy(student, [7])).toThrow('你已經擁有「寫作班」');
    refundMyOrder(store, student, id, { status: 'refunded' });
    expect(store.getProfile(1).myCourses).toEqual([]);
    expect(() => refundMyOrder(store, student, id, { status: 'refunded' })).toThrow('已付款的訂單');

    buy(student, [7]);
    updateOrderStatus(store, admin, id, { status: 'completed' });
    updateOrderStatus(store, admin, id, { status: 'cancelled' });
    expect(store.getProfile(1).myCourses.map((item) => item.courseId)).toEqual([7]);
  });

  it('counts sales after discounts and lists the students of a course', () => {
    buy(student, [7, 8], 'SAVE500');
    const { id } = buy(other, [8]);
    expect(getSalesStats(store, admin, 9)).toEqual({
      totalVisits: 9,
      totalSales: 5495,
      totalOrders: 2,
      avgOrderValue: 2748,
    });
    expect(getCourseStudents(store, teacher, 8).map((item) => item.name)).toEqual(['小明', '小華']);
    refundMyOrder(store, other, id, { status: 'refunded' });
    expect(getCourseStudents(store, teacher, 8)).toHaveLength(1);
    expect(getSalesStats(store, admin).totalSales).toBe(3495);
  });
});

describe('cart', () => {
  it('rejects duplicates, owned, and unavailable courses', () => {
    const items = addCartItem(store, student, [], '7');
    expect(items).toEqual([{ id: 7, title: '寫作班', price: 1995 }]);
    expect(() => addCartItem(store, student, items, 7)).toThrow('已在購物車中');
    expect(() => addCartItem(store, null, [], 9)).toThrow('找不到課程');
    buy(student, [8]);
    expect(() => addCartItem(store, student, items, 8)).toThrow('你已經擁有');
    expect(addCartItem(store, null, items, 8)).toHaveLength(2);
    expect(mergeCartItems(store, student, items, [{ id: 7 }, { id: 8 }])).toEqual(items);
  });
});

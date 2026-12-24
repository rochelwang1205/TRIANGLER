import { cleanText, fail, isDate, nextId, requireUser, timestamp } from './common.js';

export const DISCOUNT_TYPES = { percent: '折扣 %', amount: '折抵金額' };
const MAX_AMOUNT = 1_000_000;
const today = () => timestamp().slice(0, 10);

export function isExpired(coupon) {
  return Boolean(coupon.expiresOn) && coupon.expiresOn < today();
}

function isUsable(coupon) {
  return coupon.enabled && !isExpired(coupon);
}

// 已退款、已取消的訂單會歸還優惠碼
function isUsedBy(store, userId, code) {
  return store
    .list('orders')
    .some(
      (order) =>
        order.userId === userId &&
        order.couponCode === code &&
        ['completed', 'pending'].includes(order.status)
    );
}

// 未達最低消費時不折抵
export function getDiscount(coupon, subtotal) {
  if (!coupon || subtotal < coupon.minSpend) return 0;
  if (coupon.type === 'percent') return Math.round((subtotal * coupon.value) / 100);
  return Math.min(coupon.value, subtotal);
}

export function getCoupons(store, user) {
  return store
    .list('coupons')
    .filter(
      (coupon) =>
        coupon.listed && isUsable(coupon) && !(user && isUsedBy(store, user.id, coupon.code))
    );
}

export function findUsableCoupon(store, user, code) {
  const name = cleanText(code, '優惠碼', 20).toUpperCase();
  const coupon = store.list('coupons').find((item) => item.code === name);
  if (!coupon || !isUsable(coupon)) throw fail(404, '優惠碼不存在或已過期');
  if (user && isUsedBy(store, user.id, name)) throw fail(400, '這個優惠碼已經使用過');
  return coupon;
}

// --- 管理員 ---
function cleanInteger(value, label, min, max) {
  const number = Number(value);
  if (!Number.isInteger(number) || number < min || number > max) {
    throw fail(400, `${label}請填寫 ${min} 到 ${max.toLocaleString()} 的整數`);
  }
  return number;
}

function cleanCoupon(data) {
  if (!Object.hasOwn(DISCOUNT_TYPES, data.type)) throw fail(400, '請選擇折扣方式');
  if (data.expiresOn && !isDate(data.expiresOn)) throw fail(400, '到期日格式錯誤');
  return {
    name: cleanText(data.name, '名稱', 30),
    type: data.type,
    value: cleanInteger(data.value, '折扣', 1, data.type === 'percent' ? 100 : MAX_AMOUNT),
    minSpend: cleanInteger(data.minSpend ?? 0, '最低消費', 0, MAX_AMOUNT),
    expiresOn: data.expiresOn || null,
    listed: Boolean(data.listed),
    enabled: Boolean(data.enabled ?? true),
  };
}

export function getAllCoupons(store, user) {
  requireUser(user, ['admin']);
  return [...store.list('coupons')].sort((a, b) => b.id - a.id);
}

export function createCoupon(store, user, data) {
  requireUser(user, ['admin']);
  const code = cleanText(data.code, '優惠碼', 20).toUpperCase();
  if (!/^[A-Z0-9]{3,20}$/.test(code)) throw fail(400, '優惠碼請使用 3 到 20 個英文或數字');
  const coupons = store.list('coupons');
  if (coupons.some((item) => item.code === code)) throw fail(409, '優惠碼已存在');
  const coupon = { id: nextId(coupons), code, ...cleanCoupon(data) };
  store.save('coupons', [...coupons, coupon]);
  return coupon;
}

// 優惠碼本身不能修改，避免與舊訂單對不上
export function updateCoupon(store, user, id, data) {
  requireUser(user, ['admin']);
  const coupons = store.list('coupons');
  const coupon = coupons.find((item) => item.id === Number(id));
  if (!coupon) throw fail(404, '找不到優惠碼');
  const updated = { ...coupon, ...cleanCoupon({ ...coupon, ...data }) };
  store.save('coupons', coupons.map((item) => (item.id === coupon.id ? updated : item)));
  return updated;
}

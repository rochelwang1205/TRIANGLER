import { cleanText, fail, isPastDate, nextId, requireUser } from './common.js';
import { getMyOrders } from './orders.js';
import { getAchievements } from './study.js';

const RESET_MINUTES = 30;
const MIN_PASSWORD = 6;
const MAX_PASSWORD = 128;
const ROLES = ['student', 'teacher', 'admin'];
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const SOCIAL_PROVIDERS = { google: 'Google', facebook: 'Facebook', apple: 'Apple' };

export function createDefaultProfile(userId, account) {
  return {
    userId,
    email: `${account}@triangle.com`,
    birthday: null,
    avatar: null,
    myCourses: [],
    savedCourses: [],
  };
}

export function isEmail(value) {
  return EMAIL_PATTERN.test(value);
}

export function toPublicUser(user) {
  return { id: user.id, account: user.account, name: user.name, role: user.role ?? 'student' };
}

export function getMyProfile(store, userId) {
  const user = store.list('users').find((item) => item.id === userId);
  if (!user) throw fail(404, '找不到使用者');
  const profile = store.getProfile(userId);
  return {
    user: toPublicUser(user),
    email: profile.email,
    birthday: profile.birthday ?? null,
    // 快速登入建立的帳號沒有密碼，設定頁不顯示變更密碼
    hasPassword: Boolean(user.password),
    avatar: profile.avatar,
    achievements: getAchievements(store, userId),
    myCourses: profile.myCourses,
    savedCourses: profile.savedCourses,
    orders: getMyOrders(store, user),
  };
}

function checkNewPassword(password, confirmPassword) {
  if (typeof password !== 'string' || !password || !confirmPassword) {
    throw fail(400, '請填寫完整資訊');
  }
  if (password.length < MIN_PASSWORD) throw fail(400, `密碼至少 ${MIN_PASSWORD} 個字元`);
  if (password.length > MAX_PASSWORD) throw fail(400, `密碼最多 ${MAX_PASSWORD} 個字元`);
  if (password !== confirmPassword) throw fail(400, '兩次密碼不一致');
}

function checkBirthday(birthday) {
  if (!isPastDate(birthday)) throw fail(400, '請輸入有效的生日');
}

function addUser(store, data) {
  const users = store.list('users');
  const user = { id: nextId(users), role: 'student', ...data };
  store.save('users', [...users, user]);
  return user;
}

function updateUser(store, id, changes) {
  store.save(
    'users',
    store.list('users').map((item) => (item.id === id ? { ...item, ...changes } : item))
  );
}

export function login(store, { account, password } = {}) {
  if (!account || !password) throw fail(400, '請提供帳號與密碼');
  const user = store.list('users').find((item) => item.account === account);
  // 帳號不存在時也執行一次比對，避免用回應時間判斷帳號是否存在
  if (!store.verifyPassword(password, user?.password)) {
    throw fail(401, '帳號或密碼錯誤');
  }
  return { user: toPublicUser(user) };
}

export function register(store, { account, password, confirmPassword, birthday } = {}) {
  const name = cleanText(account, '帳號', 20);
  checkNewPassword(password, confirmPassword);
  checkBirthday(birthday);
  if (store.list('users').some((item) => item.account === name)) throw fail(409, '帳號已存在');

  const user = addUser(store, { account: name, password: store.hashPassword(password), name });
  store.saveProfile({ ...store.getProfile(user.id), birthday });
  return { user: toPublicUser(user) };
}

// 示範流程：沒有連線到 Google、Facebook 或 Apple，每個平台對應一個示範帳號
export function socialLogin(store, provider) {
  if (!Object.hasOwn(SOCIAL_PROVIDERS, provider)) throw fail(400, '不支援的登入方式');
  const user =
    store.list('users').find((item) => item.provider === provider) ??
    addUser(store, {
      // 註冊帳號不能包含「-」，不會與一般帳號重複
      account: `${provider}-demo`,
      name: `${SOCIAL_PROVIDERS[provider]} 示範用戶`,
      provider,
    });
  return { user: toPublicUser(user) };
}

export function createToken() {
  const bytes = globalThis.crypto.getRandomValues(new Uint8Array(24));
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
}

// 回傳的 token 只能放進信件，不可以回應給提出申請的人。
// 帳號不存在或沒有密碼時不寄信，token 為 null；畫面一律顯示相同訊息，避免被用來查詢帳號
export function requestPasswordReset(store, account, now = Date.now()) {
  const name = cleanText(account, '帳號', 20);
  const user = store.list('users').find((item) => item.account === name);
  if (!user?.password) return { token: null, minutes: RESET_MINUTES };

  const token = createToken();
  const { email } = store.getProfile(user.id);
  // 重新申請時，之前寄出的連結隨即失效
  const others = store
    .list('passwordResets')
    .filter((item) => item.userId !== user.id && item.expiresAt > now);
  store.save('passwordResets', [
    ...others,
    {
      tokenHash: store.hashToken(token),
      userId: user.id,
      expiresAt: now + RESET_MINUTES * 60 * 1000,
    },
  ]);
  return { token, email, minutes: RESET_MINUTES };
}

export function resetPassword(store, { token, password, confirmPassword } = {}, now = Date.now()) {
  checkNewPassword(password, confirmPassword);
  const resets = store.list('passwordResets');
  const tokenHash = typeof token === 'string' ? store.hashToken(token) : null;
  const request = resets.find((item) => item.tokenHash === tokenHash && item.expiresAt > now);
  if (!request) throw fail(400, '連結已失效，請重新申請重設密碼');

  updateUser(store, request.userId, { password: store.hashPassword(password) });
  store.save('passwordResets', resets.filter((item) => item !== request));
  return { userId: request.userId };
}

export function changePassword(store, user, { currentPassword, newPassword, confirmPassword } = {}) {
  requireUser(user);
  if (!currentPassword) throw fail(400, '請填寫完整資訊');
  checkNewPassword(newPassword, confirmPassword);
  if (!user.password || !store.verifyPassword(currentPassword, user.password)) {
    throw fail(400, '目前密碼錯誤');
  }
  updateUser(store, user.id, { password: store.hashPassword(newPassword) });
  return { message: '密碼更新成功' };
}

export function updateProfile(store, user, { name, email, birthday } = {}) {
  requireUser(user);
  const changes = {};
  if (email) {
    if (!isEmail(email)) throw fail(400, '請輸入有效 Email');
    changes.email = email;
  }
  if (birthday) {
    checkBirthday(birthday);
    changes.birthday = birthday;
  }
  if (name !== undefined) updateUser(store, user.id, { name: cleanText(name, '姓名', 50) });
  store.saveProfile({ ...store.getProfile(user.id), ...changes });
}

// --- 管理員 ---
const withoutPassword = ({ password: _password, ...user }) => user;

export function getAllUsers(store, user) {
  requireUser(user, ['admin']);
  return store.list('users').map(withoutPassword);
}

export function updateAccount(store, admin, id, { role, name }) {
  requireUser(admin, ['admin']);
  const target = store.list('users').find((item) => item.id === Number(id));
  if (!target) throw fail(404, '找不到使用者');
  const changes = {};
  if (role !== undefined) {
    if (!ROLES.includes(role)) throw fail(400, '角色不正確');
    // 避免管理員誤改後無法再進入後台
    if (target.id === admin.id && role !== target.role) throw fail(400, '無法變更自己的角色');
    changes.role = role;
  }
  if (name !== undefined) changes.name = cleanText(name, '姓名', 50);
  updateUser(store, target.id, changes);
  return withoutPassword({ ...target, ...changes });
}

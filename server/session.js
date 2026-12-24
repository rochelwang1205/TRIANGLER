// 登入狀態存在 sessions 資料表；瀏覽器只拿到 HttpOnly cookie，資料庫只存 token 的雜湊
import { parseCookie } from 'cookie';
import { createToken } from '../src/lib/api/services/auth.js';

const SESSION_COOKIE = 'triangle_session';
const GUEST_COOKIE = 'triangle_guest';
const SESSION_DAYS = 7;
const DAY = 24 * 60 * 60 * 1000;

const cookieOptions = {
  httpOnly: true,
  sameSite: 'strict',
  secure: process.env.APP_URL?.startsWith('https://') ?? false,
  path: '/api',
};

const readCookie = (req, name) => parseCookie(req.headers.cookie ?? '')[name];

function findSession(store, req) {
  const token = readCookie(req, SESSION_COOKIE);
  if (!token) return null;
  const tokenHash = store.hashToken(token);
  return (
    store
      .list('sessions')
      .find((item) => item.tokenHash === tokenHash && item.expiresAt > Date.now()) ?? null
  );
}

export function getSessionUser(store, req) {
  const session = findSession(store, req);
  if (!session) return null;
  return store.list('users').find((item) => item.id === session.userId) ?? null;
}

// 回傳要寫進 cookie 的 token；順便清掉過期的登入
export function startSession(store, userId) {
  const token = createToken();
  const now = Date.now();
  store.save('sessions', [
    ...store.list('sessions').filter((item) => item.expiresAt > now),
    { tokenHash: store.hashToken(token), userId, expiresAt: now + SESSION_DAYS * DAY },
  ]);
  return token;
}

export function endSession(store, req) {
  const session = findSession(store, req);
  if (session) store.save('sessions', store.list('sessions').filter((item) => item !== session));
}

// 改密碼後登出其他裝置
export function endOtherSessions(store, req, userId) {
  const current = findSession(store, req);
  store.save(
    'sessions',
    store.list('sessions').filter((item) => item.userId !== userId || item === current)
  );
}

export function setSessionCookie(res, token) {
  res.cookie(SESSION_COOKIE, token, { ...cookieOptions, maxAge: SESSION_DAYS * DAY });
}

export function clearSessionCookie(res) {
  res.clearCookie(SESSION_COOKIE, cookieOptions);
}

// 訪客購物車用的識別碼，每個瀏覽器各自一份
export function guestCookie(req, res, next) {
  const guestId = readCookie(req, GUEST_COOKIE);
  if (/^[0-9a-f]{48}$/.test(guestId ?? '')) {
    req.guestId = guestId;
  } else {
    req.guestId = createToken();
    res.cookie(GUEST_COOKIE, req.guestId, { ...cookieOptions, maxAge: 30 * DAY });
  }
  next();
}

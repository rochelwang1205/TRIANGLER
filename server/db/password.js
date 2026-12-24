import { createHash, randomBytes, scryptSync, timingSafeEqual } from 'crypto';

const KEY_LENGTH = 32;

export function hashPassword(password) {
  const salt = randomBytes(16);
  const key = scryptSync(password, salt, KEY_LENGTH);
  return `scrypt$${salt.toString('hex')}$${key.toString('hex')}`;
}

// 帳號不存在時用來比對，花費的時間與一般登入相同
const UNUSED_HASH = hashPassword(randomBytes(16).toString('hex'));

export function verifyPassword(password, hash) {
  if (typeof password !== 'string') return false;
  const [, salt, key] = (hash ?? UNUSED_HASH).split('$');
  const actual = scryptSync(password, Buffer.from(salt, 'hex'), KEY_LENGTH);
  return timingSafeEqual(actual, Buffer.from(key, 'hex'));
}

// token 本身是隨機值，用 SHA-256 即可；資料庫外洩時無法還原成可用的 token
export function hashToken(token) {
  return createHash('sha256').update(token).digest('hex');
}

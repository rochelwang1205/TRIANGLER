// 讓共用的 services（同步函式）使用 PostgreSQL。
// 每個請求是一筆交易：讀進需要的集合 → 執行規則 → 只把有變動的資料寫回。
import { createDefaultProfile } from '../../src/lib/api/services/auth.js';
import { buildDefaultCourseDetail } from '../helpers.js';
import { collections } from './collections.js';
import { hashPassword, hashToken, verifyPassword } from './password.js';
import { transaction } from './pool.js';

// id 取目前最大值加一，因此同一時間只讓一個寫入請求執行
const WRITE_LOCK = 20261224;

class NotLoadedError extends Error {
  constructor(collection) {
    super(`尚未讀取 ${collection}`);
    this.collection = collection;
  }
}

function createStore(loaded) {
  const changed = {};
  const list = (name) => {
    if (changed[name]) return changed[name];
    if (!loaded[name]) throw new NotLoadedError(name);
    return loaded[name];
  };
  const save = (name, items) => {
    list(name);
    changed[name] = items;
  };
  return {
    changed,
    list,
    save,
    getProfile: (userId) => {
      const profile = list('profiles').find((item) => item.userId === userId);
      if (profile) return profile;
      // 這次請求才新增的會員，還沒有寫入資料庫
      const user = list('users').find((item) => item.id === userId);
      return user ? createDefaultProfile(user.id, user.account) : null;
    },
    saveProfile: (profile) =>
      save('profiles', [
        ...list('profiles').filter((item) => item.userId !== profile.userId),
        profile,
      ]),
    getCourseDetail: (course) =>
      list('courseDetails').find((item) => item.courseId === course.id) ??
      buildDefaultCourseDetail(course),
    hashPassword,
    verifyPassword,
    hashToken,
  };
}

async function writeChanges(client, loaded, changed) {
  const names = Object.keys(collections).filter((name) => changed[name]);
  const removed = [];
  for (const name of names) {
    const { key, insert, update, remove } = collections[name];
    const before = new Map(loaded[name].map((item) => [key(item), item]));
    for (const item of changed[name]) {
      const original = before.get(key(item));
      before.delete(key(item));
      if (!original) await insert(client, item);
      else if (original !== item) await update(client, item);
    }
    before.forEach((item) => removed.unshift(() => remove(client, item)));
  }
  for (const run of removed) await run();
}

// action 用到還沒讀取的集合時，會讀取該集合再重新執行，因此 action 內不可以有寫檔、寄信等副作用
export function withStore(action, { readOnly = false } = {}) {
  const begin = readOnly ? 'BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY' : 'BEGIN';
  return transaction(async (client) => {
    if (!readOnly) await client.query('SELECT pg_advisory_xact_lock($1)', [WRITE_LOCK]);
    const loaded = {};
    for (;;) {
      const store = createStore(loaded);
      try {
        const result = action(store);
        await writeChanges(client, loaded, store.changed);
        return result;
      } catch (error) {
        if (!(error instanceof NotLoadedError)) throw error;
        loaded[error.collection] = await collections[error.collection].load(client);
      }
    }
  }, begin);
}

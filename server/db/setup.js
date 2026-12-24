// 建立資料表並寫入示範資料；已經建立過就不變動。
// 直接執行並加上 --reset 會刪除所有資料後重建（npm run db:reset）
import fs from 'fs';
import { createHash } from 'crypto';
import { fileURLToPath } from 'url';
import { pool, transaction } from './pool.js';
import { seed } from './seed.js';

const schema = fs.readFileSync(new URL('./schema.sql', import.meta.url), 'utf8');
const version = createHash('sha256').update(schema.replace(/\r\n/g, '\n')).digest('hex');

export function setupDatabase({ reset = false } = {}) {
  return transaction(async (client) => {
    if (reset) await client.query('DROP SCHEMA public CASCADE; CREATE SCHEMA public;');
    // 結構版本記在 schema 的註解，用來發現 schema.sql 已經更新
    const { rows } = await client.query(
      `SELECT to_regclass('public.users') AS existing,
              obj_description('public'::regnamespace) AS version`
    );
    if (rows[0].existing) {
      if (rows[0].version !== version) {
        throw new Error('資料表結構已經更新，請執行 npm run db:reset 重建（會刪除現有資料）');
      }
      return false;
    }
    await client.query(schema);
    await client.query(`COMMENT ON SCHEMA public IS '${version}'`);
    await seed(client);
    return true;
  });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const created = await setupDatabase({ reset: process.argv.includes('--reset') });
  console.log(created ? '資料庫已建立，並寫入示範資料' : '資料庫已存在，沒有變動');
  await pool.end();
}

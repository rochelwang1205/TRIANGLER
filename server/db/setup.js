// 建立資料表並寫入示範資料；已經建立過就不變動。
// 直接執行並加上 --reset 會刪除所有資料後重建（npm run db:reset）
import fs from 'fs';
import { fileURLToPath } from 'url';
import { pool, transaction } from './pool.js';
import { seed } from './seed.js';

const schema = fs.readFileSync(new URL('./schema.sql', import.meta.url), 'utf8');

export function setupDatabase({ reset = false } = {}) {
  return transaction(async (client) => {
    if (reset) await client.query('DROP SCHEMA public CASCADE; CREATE SCHEMA public;');
    const { rows } = await client.query("SELECT to_regclass('public.users') AS existing");
    if (rows[0].existing) return false;
    await client.query(schema);
    await seed(client);
    return true;
  });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const created = await setupDatabase({ reset: process.argv.includes('--reset') });
  console.log(created ? '資料庫已建立，並寫入示範資料' : '資料庫已存在，沒有變動');
  await pool.end();
}

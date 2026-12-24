import pg from 'pg';

// date 欄位保留 YYYY-MM-DD 字串，避免轉成 Date 後因時區差一天
pg.types.setTypeParser(pg.types.builtins.DATE, (value) => value);

const DEFAULT_URL = 'postgres://triangle:triangle_dev@localhost:5432/triangle';

export const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL ?? DEFAULT_URL,
});

// 閒置連線中斷（例如重啟資料庫容器）時，pool 會自行重連
pool.on('error', (error) => console.error('[資料庫連線中斷]', error.message));

export async function transaction(run, begin = 'BEGIN') {
  const client = await pool.connect();
  let broken;
  try {
    await client.query(begin);
    const result = await run(client);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    await client.query('ROLLBACK').catch((rollbackError) => {
      broken = rollbackError;
    });
    throw error;
  } finally {
    client.release(broken);
  }
}

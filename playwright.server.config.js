// npm run test:e2e:server：測試連接 API 與資料庫的版本（需要先執行 npm run db:up）
process.env.E2E_MODE = 'server';
const { default: config } = await import('./playwright.config.js');

export default config;

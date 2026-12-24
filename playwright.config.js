import { defineConfig, devices } from '@playwright/test';

// 預設測試 GitHub Pages 的靜態版（需要先執行 npm run build）
// 資料庫版使用 playwright.server.config.js
const isServer = process.env.E2E_MODE === 'server';
const desktop = devices['Desktop Chrome'];
const mobile = devices['Pixel 7'];

const webServer = isServer
  ? [
      { command: 'npm run server', url: 'http://localhost:3001/api' },
      { command: 'npm run dev:server', url: 'http://localhost:3000/TRIANGLER/' },
    ]
  : [{ command: 'npm run preview', url: 'http://localhost:4173/TRIANGLER/' }];

export default defineConfig({
  testDir: './e2e',
  forbidOnly: Boolean(process.env.CI),
  fullyParallel: true,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: isServer ? 'http://localhost:3000/TRIANGLER/' : 'http://localhost:4173/TRIANGLER/',
    locale: 'zh-TW',
    timezoneId: 'Asia/Taipei',
    trace: 'on-first-retry',
  },
  projects: [
    { name: 'desktop', use: desktop },
    { name: 'mobile', use: mobile },
  ],
  // CI 的 API 由 Docker 啟動，直接沿用
  webServer: webServer.map((server) => ({ ...server, reuseExistingServer: true })),
});

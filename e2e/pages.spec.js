import fs from 'fs';
import { expect, test } from '@playwright/test';
import { ACCOUNTS, login } from './helpers.js';

// 每個頁面都要能開啟：標題正確、沒有程式錯誤或失敗的請求、不會左右捲動
const PAGES = {
  guest: [
    ['/', /./],
    ['/explore', '尋找課程'],
    ['/course/8', 'GEPT 中高級班'],
    ['/FAQ', 'FAQ'],
    ['/about', '關於我們'],
    ['/contact', '聯絡我們'],
    ['/reset-password', '重設密碼'],
    ['/recommend', '客製化課程推薦'],
    ['/recommend/quiz/1', /./],
    ['/recommend/result', '我的專屬課程'],
    ['/cart', '購物車'],
    ['/not-a-page', '找不到這個頁面'],
  ],
  student: [
    ['/profile', '我的帳戶'],
    ['/settings', '設定'],
    ['/notifications', '通知'],
    ['/learn/2', 'IELTS考試成功策略'],
    ['/checkout', '結帳'],
    ['/checkout/success', '付款成功！'],
    ['/checkout/failure', '付款失敗'],
  ],
  teacher: [
    ['/teacher', '老師中心'],
    ['/teacher/courses/new/edit', '建立新課程'],
    ['/teacher/courses/1/edit', '編輯課程'],
    ['/teacher/courses/2/students', '學生名單'],
    ['/teacher/courses/2/reviews', '課程評價'],
  ],
  admin: [
    ['/admin', '管理後台'],
    ['/admin/courses', '課程審核'],
    ['/admin/orders', '訂單管理'],
    ['/admin/users', '用戶管理'],
    ['/admin/payments', '支付系統管理'],
    ['/admin/coupons', '優惠碼管理'],
    ['/admin/tags', '編輯標籤'],
    ['/admin/announcements', '編輯平台通知'],
    ['/admin/ads', '廣告管理'],
  ],
};
// 需要前一步的資料才能開啟，由 flows.spec.js 測試
const TESTED_IN_FLOWS = ['/recommend/loading', '/checkout/processing'];

for (const [role, pages] of Object.entries(PAGES)) {
  test(`${role} pages`, async ({ page }) => {
    const problems = [];
    if (role !== 'guest') await login(page, ACCOUNTS[role]);
    page.on('pageerror', (error) => problems.push(`${page.url()} ${error.message}`));
    page.on('console', (message) => {
      if (message.type() === 'error') problems.push(`${page.url()} ${message.text()}`);
    });
    page.on('response', (response) => {
      if (response.status() >= 400) problems.push(`${response.status()} ${response.url()}`);
    });

    for (const [path, heading] of pages) {
      await test.step(path, async () => {
        await page.goto(`.${path}`);
        await expect(page.locator('main').getByRole('heading', { name: heading }).first()).toBeVisible();
        await page.waitForLoadState('networkidle');
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth - document.documentElement.clientWidth
        );
        expect(overflow, `${path} 超出畫面寬度`).toBeLessThanOrEqual(0);
      });
    }
    expect(problems).toEqual([]);
  });
}

test('every route is listed above', () => {
  const source = fs.readFileSync(new URL('../src/app/App.jsx', import.meta.url), 'utf8');
  const routes = [...source.matchAll(/<Route path="([^"]+)"/g)].map((match) => match[1]);
  const tested = [...Object.values(PAGES).flat().map(([path]) => path), ...TESTED_IN_FLOWS];
  const missing = routes.filter((route) => {
    const pattern = new RegExp(`^${route.replace('*', '/not-a-page').replace(/:\w+/g, '[^/]+')}$`);
    return !tested.some((path) => pattern.test(path));
  });
  expect(routes.length).toBeGreaterThan(20);
  expect(missing).toEqual([]);
});

test('members-only pages are protected', async ({ page }) => {
  await page.goto('./admin');
  await expect(page.getByRole('heading', { name: '管理後台' })).toBeHidden();
  await login(page, ACCOUNTS.student);
  for (const path of ['./admin/users', './teacher']) {
    await page.goto(path);
    await expect(page).toHaveURL(/\/profile$/);
  }
});

import { fileURLToPath } from 'url';
import { expect, test } from '@playwright/test';
import {
  ACCOUNTS,
  addToCart,
  expectLoggedIn,
  fillLogin,
  login,
  logout,
  pay,
  register,
  unique,
} from './helpers.js';

const VIDEO = fileURLToPath(new URL('./fixtures/chapter.webm', import.meta.url));

test('register, log out, and log in again', async ({ page }) => {
  const account = await register(page);
  await logout(page);
  await page.getByRole('button', { name: '登入', exact: true }).click();
  await fillLogin(page, account, 'wrong-password');
  await expect(page.getByText('帳號或密碼錯誤')).toBeVisible();
  await fillLogin(page, account);
  await expectLoggedIn(page);
  await page.goto('./profile');
  await expect(page.locator('main')).toContainText(account);
  await expect(page.locator('main')).toContainText('尚無訂單紀錄');
});

test('reset a forgotten password', async ({ page }) => {
  // 靜態版直接顯示信件的連結；資料庫版的信件存在 emails 資料表，由 test:api 測試
  test.skip(process.env.E2E_MODE === 'server');
  const account = await register(page);
  await logout(page);
  await page.getByRole('button', { name: '登入', exact: true }).click();
  await page.getByText('忘記帳號/忘記密碼').click();
  await page.locator('#forgot-account').fill(account);
  await page.getByText('發送驗證信').click();
  await page.getByText('點此重設密碼').click();
  await page.locator('#reset-password').fill('NewPassword1');
  await page.locator('#reset-confirm').fill('NewPassword1');
  await page.getByRole('button', { name: '完成' }).click();
  await page.getByText('立即重新登入').click();
  await fillLogin(page, account);
  await expect(page.getByText('帳號或密碼錯誤')).toBeVisible();
  await fillLogin(page, account, 'NewPassword1');
  await expectLoggedIn(page);
});

test('buy courses with a coupon and start learning', async ({ page }) => {
  await register(page);
  await addToCart(page, 8);
  await addToCart(page, 3);
  await page.goto('./cart');
  await page.getByLabel('優惠碼').fill('nope');
  await page.getByRole('button', { name: '套用' }).click();
  await expect(page.getByText('優惠碼不存在或已過期')).toBeVisible();
  await page.getByRole('button', { name: /SAVE500/ }).click();
  await expect(page.locator('.cart-box__total')).toContainText('$ 5,100');
  await page.getByRole('button', { name: '結帳' }).click();
  await pay(page);

  await page.getByRole('link', { name: '查看我的課程' }).click();
  const order = page.locator('.order-item');
  await expect(order).toHaveCount(1);
  await expect(order).toContainText('GEPT 中高級班');
  await expect(order).toContainText('高級會話技巧');
  await expect(order).toContainText('$ 5,100');

  await page.goto('./learn/8');
  await page.getByRole('button', { name: '標記為完成' }).click();
  await expect(page.getByRole('button', { name: '取消完成' })).toBeVisible();
  await page.reload();
  await expect(page.getByText(/已完成 1 \//)).toBeVisible();

  // 用過的優惠碼不再出現
  await addToCart(page, 1);
  await page.goto('./cart');
  await expect(page.getByRole('button', { name: /WELCOME10/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /SAVE500/ })).toBeHidden();
});

test('guest cart is kept after registering', async ({ page }) => {
  await addToCart(page, 8);
  await register(page);
  await page.goto('./cart');
  await expect(page.locator('.cart-item')).toContainText('GEPT 中高級班');
});

test('save a course to favorites', async ({ page }) => {
  await register(page);
  await page.goto('./course/6');
  await page.getByRole('button', { name: '收藏' }).click();
  await expect(page.getByRole('button', { name: '已收藏' })).toBeVisible();
  await page.goto('./profile');
  await expect(page.locator('.saved-course-card')).toHaveCount(1);
});

test('answer the quiz and get recommended courses', async ({ page }) => {
  await page.goto('./recommend/quiz/1');
  for (let step = 1; step <= 6; step += 1) {
    await expect(page.getByText(`${step} / 6`)).toBeVisible();
    await page.locator('.quiz-option').first().click();
    await page.getByRole('button', { name: step < 6 ? '下一題' : '獲得我的專屬課程' }).click();
  }
  await expect(page).toHaveURL(/\/recommend\/result$/);
  await expect(page.locator('.recommend-grid > *')).not.toHaveCount(0);
});

test('a course goes from the teacher to the admin and then to students', async ({ page }) => {
  page.on('dialog', (dialog) => dialog.accept());
  const title = unique('測試課程 ');
  await login(page, ACCOUNTS.teacher);
  await page.goto('./teacher/courses/new/edit');
  await page.getByLabel('課程標題').fill(title);
  await page.getByLabel('價格').fill('1200');
  await page.getByRole('button', { name: '建立課程' }).click();
  await page.getByRole('button', { name: '提交審核' }).click();
  await expect(page.getByText('送審前請補上：課程簡介、至少一個章節')).toBeVisible();

  await page.getByLabel('課程簡介').fill('自動化測試建立的課程');
  await page.getByRole('button', { name: '新增章節' }).click();
  await page.getByLabel('章節名稱').fill('第一章');
  await page.getByLabel('章節影片').first().setInputFiles(VIDEO);
  await expect(page.getByText('上傳成功')).toBeVisible();
  await page.getByRole('button', { name: '提交審核' }).click();
  await expect(page.getByText('已送出申請，請等待管理員審核。')).toBeVisible();
  await logout(page, 'teacher');

  await login(page, ACCOUNTS.admin);
  await page.goto('./admin/courses');
  await page.locator('.review-card', { hasText: title }).getByRole('button', { name: '核准' }).click();
  await page.getByRole('button', { name: '確認', exact: true }).click();
  await expect(page.getByText('設定完成')).toBeVisible();
  await logout(page, 'admin');

  await page.goto(`./explore?q=${encodeURIComponent(title)}`);
  await expect(page.locator('main')).toContainText(title);
});

test('admin creates and disables a coupon', async ({ page }) => {
  const code = unique('E').toUpperCase();
  await login(page, ACCOUNTS.admin);
  await page.goto('./admin/coupons');
  await page.getByRole('button', { name: '新增優惠碼' }).click();
  await page.getByLabel('優惠碼', { exact: true }).fill(code);
  await page.getByLabel('名稱').fill('測試優惠');
  await page.getByLabel('折扣 %').fill('25');
  await page.getByLabel('顯示在購物車').uncheck();
  await page.getByRole('button', { name: '確認' }).click();
  const coupon = page.locator('.ad-item', { hasText: code });
  await expect(coupon).toContainText('折扣 25%');
  await coupon.getByRole('button', { name: '停用' }).click();
  await expect(coupon.getByRole('button', { name: '啟用' })).toBeVisible();
});

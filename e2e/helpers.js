import { expect } from '@playwright/test';

export const ACCOUNTS = { student: 'demo_user', teacher: 'teacher_sarah', admin: 'admin' };
export const PASSWORD = 'TriangleDemo2026';

// 與資料庫連線的測試會保留資料，名稱加上時間避免重複執行時衝突
export const unique = (prefix) => `${prefix}${Date.now().toString(36)}${Math.floor(Math.random() * 1000)}`;

export async function login(page, account, password = PASSWORD) {
  await page.goto('./');
  await page.getByRole('button', { name: '登入', exact: true }).click();
  await fillLogin(page, account, password);
  await expectLoggedIn(page);
}

export async function expectLoggedIn(page) {
  await expect(page.getByRole('link', { name: '我的帳戶' })).toBeVisible();
}

export async function fillLogin(page, account, password = PASSWORD) {
  const form = page.locator('form', { has: page.locator('#login-account') });
  await page.locator('#login-account').fill(account);
  await page.locator('#login-password').fill(password);
  await form.getByRole('button', { name: '登入', exact: true }).click();
}

export async function register(page, account = unique('u')) {
  await page.goto('./');
  await page.getByRole('button', { name: '登入', exact: true }).click();
  await page.getByRole('dialog').getByRole('button', { name: '立即註冊' }).click();
  await page.locator('#reg-account').fill(account);
  await page.locator('#reg-password').fill(PASSWORD);
  await page.locator('#reg-confirm').fill(PASSWORD);
  await page.locator('#reg-birthday').fill('2000-01-31');
  await page.getByRole('button', { name: '註冊', exact: true }).click();
  await page.getByText('開始使用').click();
  await expectLoggedIn(page);
  return account;
}

export async function logout(page, dashboard = 'profile') {
  await page.goto(`./${dashboard}`);
  await page.getByRole('button', { name: '登出' }).click();
  await expect(page.getByRole('button', { name: '登入', exact: true })).toBeVisible();
}

export async function addToCart(page, courseId) {
  await page.goto(`./course/${courseId}`);
  await page.getByRole('button', { name: '加入購物車' }).click();
  await expect(page.getByText('已加入購物車')).toBeVisible();
}

export async function pay(page) {
  await page.getByLabel('LINE Pay').check();
  await page.getByRole('button', { name: '確認付款' }).click();
  await expect(page.getByRole('heading', { name: '付款成功！' })).toBeVisible();
}

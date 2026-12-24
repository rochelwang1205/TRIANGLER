import { expect, it } from 'vitest';
import { getPageTitle } from './PageTitle';

it.each([
  ['/', 'Triangle 英文線上平台'],
  ['/explore', '尋找課程｜Triangle 英文線上平台'],
  ['/recommend', '客製化課程推薦｜Triangle 英文線上平台'],
  ['/recommend/quiz/2', '客製化課程推薦｜Triangle 英文線上平台'],
  ['/checkout', '結帳｜Triangle 英文線上平台'],
  ['/checkout/success', '付款成功｜Triangle 英文線上平台'],
  ['/admin/orders', '管理後台｜Triangle 英文線上平台'],
  ['/nope', '找不到這個頁面｜Triangle 英文線上平台'],
])('%s 的標題是「%s」', (pathname, title) => {
  expect(getPageTitle(pathname)).toBe(title);
});

import { useEffect } from 'react';
import { matchPath, useLocation } from 'react-router-dom';

const SITE_NAME = 'Triangle 英文線上平台';

// 由上往下比對，課程介紹頁載入課程後會再換成課程名稱
const TITLES = [
  ['/explore', '尋找課程'],
  ['/course/:id', '課程介紹'],
  ['/learn/:courseId', '課程學習'],
  ['/recommend/*', '客製化課程推薦'],
  ['/FAQ', 'FAQ'],
  ['/about', '關於我們'],
  ['/contact', '聯絡我們'],
  ['/cart', '購物車'],
  ['/checkout/success', '付款成功'],
  ['/checkout/failure', '付款失敗'],
  ['/checkout/*', '結帳'],
  ['/profile', '我的帳戶'],
  ['/settings', '設定'],
  ['/notifications', '通知'],
  ['/reset-password', '重設密碼'],
  ['/teacher/*', '老師中心'],
  ['/admin/*', '管理後台'],
];

export function formatTitle(title) {
  return `${title}｜${SITE_NAME}`;
}

export function getPageTitle(pathname) {
  if (pathname === '/') return SITE_NAME;
  const match = TITLES.find(([pattern]) => matchPath(pattern, pathname));
  return formatTitle(match ? match[1] : '找不到這個頁面');
}

export default function PageTitle() {
  const { pathname } = useLocation();

  useEffect(() => {
    document.title = getPageTitle(pathname);
  }, [pathname]);

  return null;
}

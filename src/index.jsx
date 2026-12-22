import React from 'react';
import ReactDOM from 'react-dom/client';
import './custom.scss';
import App from './app/App';
import { BrowserRouter } from 'react-router-dom';
import { BASE_PATH } from './config/paths';

// 重新部署後，舊分頁要載入的檔案可能已不存在，重新整理一次以取得新版
window.addEventListener('vite:preloadError', (event) => {
  const lastReload = Number(sessionStorage.getItem('preloadErrorReload'));
  if (Date.now() - lastReload < 10000) return;
  sessionStorage.setItem('preloadErrorReload', String(Date.now()));
  event.preventDefault();
  window.location.reload();
});

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(
  <React.StrictMode>
    <BrowserRouter basename={BASE_PATH || undefined}>
      <App />
    </BrowserRouter>
  </React.StrictMode>
);

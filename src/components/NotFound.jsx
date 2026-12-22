import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <main className="not-found">
      <div className="container text-center">
        <p className="not-found__code" aria-hidden="true">4<span>▲</span>4</p>
        <h1 className="page-title">找不到這個頁面</h1>
        <p className="not-found__message">網址可能輸入錯誤，或頁面已經移除。</p>
        <div className="cart-actions">
          <Link to="/" className="btn-outline">返回首頁</Link>
          <Link to="/explore" className="btn-yellow">尋找課程</Link>
        </div>
      </div>
    </main>
  );
}

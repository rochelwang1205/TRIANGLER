import { Link } from 'react-router-dom';
import { ListSkeleton } from '@/components/Skeleton';

export default function AdminPage({ title, isPending, error, children }) {
  return (
    <main className="profile-page">
      <div className="container">
        <h1 className="page-title">{title}</h1>
        <Link to="/admin" className="back-link">← 返回管理後台</Link>
        {error && <p className="auth-error" role="alert">{error.message}</p>}
        {isPending ? <ListSkeleton /> : children}
      </div>
    </main>
  );
}

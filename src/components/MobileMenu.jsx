import { Link } from 'react-router-dom';
import { MdClose } from 'react-icons/md';
import { getDashboardPath } from '@/features/auth/constants/roles';
import { useDialog } from './useDialog';

function Menu({ onClose, user, onLogin }) {
  const dialogRef = useDialog(onClose);
  const accountPath = user ? getDashboardPath(user.role ?? 'student') : '/profile';

  return (
    <div
      ref={dialogRef}
      className="mobile-menu"
      role="dialog"
      aria-modal="true"
      aria-label="選單"
      tabIndex={-1}
    >
      <button type="button" className="mobile-menu__close" onClick={onClose} aria-label="關閉選單">
        <MdClose size={32} />
      </button>
      <nav className="mobile-menu__nav">
        {user ? (
          <Link to={accountPath} onClick={onClose}>我的帳戶</Link>
        ) : (
          <button type="button" onClick={() => { onLogin(); onClose(); }}>我的帳戶</button>
        )}
        <Link to="/" onClick={onClose}>首頁</Link>
        <Link to="/explore" onClick={onClose}>尋找課程</Link>
        <Link to="/FAQ" onClick={onClose}>FAQ</Link>
        <Link to="/about" onClick={onClose}>關於</Link>
        <Link to="/contact" onClick={onClose}>聯絡我們</Link>
      </nav>
    </div>
  );
}

export default function MobileMenu({ open, ...props }) {
  return open ? <Menu {...props} /> : null;
}

import { Link, useNavigate } from 'react-router-dom';
import { RiShoppingBag4Line } from 'react-icons/ri';
import { MdOutlineAccountCircle, MdMenu } from 'react-icons/md';
import MobileMenu from './MobileMenu';
import { useState } from 'react';
import AuthLoginModal from '@/features/auth/components/AuthLoginModal';
import { useCart } from '@/features/cart/context/CartContext';
import { useAuth } from '@/features/auth/context/AuthContext';
import { getDashboardPath } from '@/features/auth/constants/roles';

export default function Navbar() {
  const navigate = useNavigate();
  const [showLogin, setShowLogin] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const { count } = useCart();
  const { user, role } = useAuth();

  const handleAuthSuccess = (loggedInUser) => {
    setShowLogin(false);
    navigate(getDashboardPath(loggedInUser.role));
  };

  return (
    <>
      <nav className="navbar sticky-top navbar-expand-lg site-navbar">
        <div className="container">
          <Link className="navbar-brand site-logo" to="/">
            Tr<span className="site-logo__i">i</span>angle
          </Link>
          <div className="collapse navbar-collapse justify-content-center d-none d-lg-flex" id="navbarNav">
            <ul className="navbar-nav">
              <li className="nav-item"><Link className="nav-link" to="/">首頁</Link></li>
              <li className="nav-item"><Link className="nav-link" to="/explore">尋找課程</Link></li>
              <li className="nav-item"><Link className="nav-link" to="/FAQ">FAQ</Link></li>
              <li className="nav-item"><Link className="nav-link" to="/about">關於</Link></li>
              <li className="nav-item"><Link className="nav-link" to="/contact">聯絡我們</Link></li>
            </ul>
          </div>
          <div className="navbar-icons">
            <Link to="/cart" className="navbar-icons__cart" aria-label="購物車">
              <RiShoppingBag4Line size={22} />
              {count > 0 && <span className="navbar-icons__badge">{count}</span>}
            </Link>
            {user ? (
              <Link to={getDashboardPath(role)} aria-label="我的帳戶" title={user.name}>
                <MdOutlineAccountCircle size={24} />
              </Link>
            ) : (
              <button type="button" aria-label="登入" onClick={() => setShowLogin(true)}>
                <MdOutlineAccountCircle size={24} />
              </button>
            )}
            <button
              className="navbar-toggler d-lg-none"
              type="button"
              onClick={() => setMenuOpen(true)}
              aria-label="開啟選單"
            >
              <MdMenu size={24} />
            </button>
          </div>
        </div>
      </nav>

      <MobileMenu
        open={menuOpen}
        onClose={() => setMenuOpen(false)}
        user={user}
        onLogin={() => setShowLogin(true)}
      />

      <AuthLoginModal
        show={showLogin}
        onClose={() => setShowLogin(false)}
        onSuccess={handleAuthSuccess}
      />
    </>
  );
}

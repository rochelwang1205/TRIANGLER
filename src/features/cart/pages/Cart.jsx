import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { CART_MAX } from '@/lib/api/services/cart';
import { useAuth } from '@/features/auth/context/AuthContext';
import CouponPicker from '../components/CouponPicker';
import OrderItems from '../components/OrderItems';
import OrderSummary from '../components/OrderSummary';
import AuthLoginModal from '@/features/auth/components/AuthLoginModal';
import { ListSkeleton } from '@/components/Skeleton';

export default function Cart() {
  const { items, isFull, loading } = useCart();
  const { isLoggedIn } = useAuth();
  const navigate = useNavigate();
  const [showLogin, setShowLogin] = useState(false);

  const handleCheckout = () => {
    if (!isLoggedIn) {
      setShowLogin(true);
      return;
    }
    navigate('/checkout');
  };

  const handleLoginSuccess = () => {
    setShowLogin(false);
    navigate('/checkout');
  };

  return (
    <main className="cart-page">
      <div className="container">
        <h1 className="page-title">購物車</h1>

        {isFull && (
          <p className="cart-page__limit">購物車已達上限（最多 {CART_MAX} 門課程）</p>
        )}

        <div className="cart-box">
          {loading ? (
            <ListSkeleton rows={2} />
          ) : items.length === 0 ? (
            <p className="cart-box__empty">還沒有加入任何課程~</p>
          ) : (
            <>
              <OrderItems />
              <CouponPicker />
            </>
          )}
          <OrderSummary />
        </div>

        <div className="cart-actions">
          <Link to="/explore" className="btn-outline">繼續購物</Link>
          <button
            type="button"
            className="btn-yellow"
            disabled={items.length === 0}
            onClick={handleCheckout}
          >
            結帳
          </button>
        </div>

        {!isLoggedIn && showLogin && (
          <p className="auth-gate-hint">請先登入以繼續結帳</p>
        )}
      </div>

      <AuthLoginModal
        show={showLogin}
        onClose={() => setShowLogin(false)}
        onSuccess={handleLoginSuccess}
      />
    </main>
  );
}

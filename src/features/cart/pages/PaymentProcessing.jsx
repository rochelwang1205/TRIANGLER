import { useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { useCart } from '../context/CartContext';
import { useAuth } from '@/features/auth/context/AuthContext';
import LoadingScreen from '@/components/LoadingScreen';
import { api } from '@/lib/api/api';
import { queryKeys } from '@/lib/react-query/queryKeys';

export default function PaymentProcessing() {
  const navigate = useNavigate();
  const { paymentMethodId, couponCode } = useLocation().state ?? {};
  const queryClient = useQueryClient();
  const { clearCart, setCoupon } = useCart();
  const { isLoggedIn } = useAuth();

  useEffect(() => {
    if (!isLoggedIn || !paymentMethodId) {
      navigate('/cart', { replace: true });
      return undefined;
    }

    const timer = setTimeout(async () => {
      try {
        await api.purchase({ paymentMethodId, couponCode });
        await clearCart();
        queryClient.invalidateQueries({ queryKey: queryKeys.profile });
        queryClient.invalidateQueries({ queryKey: ['coupons'] });
        navigate('/checkout/success', { replace: true });
      } catch (error) {
        // 優惠碼可能已失效，重新付款時需要再選一次
        setCoupon(null);
        navigate('/checkout/failure', { replace: true, state: { message: error.message } });
      }
    }, 2000);

    return () => clearTimeout(timer);
  }, [navigate, clearCart, setCoupon, isLoggedIn, paymentMethodId, couponCode, queryClient]);

  return (
    <main className="payment-status-page">
      <LoadingScreen text="付款中" />
    </main>
  );
}

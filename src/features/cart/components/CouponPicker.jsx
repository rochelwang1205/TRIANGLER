import { useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useAuth } from '@/features/auth/context/AuthContext';
import { api } from '@/lib/api/api';
import { queryKeys } from '@/lib/react-query/queryKeys';
import { useCart } from '../context/CartContext';

export default function CouponPicker() {
  const { user } = useAuth();
  const { coupon, setCoupon, subtotal } = useCart();
  const [code, setCode] = useState('');
  const { data: coupons = [] } = useQuery({
    queryKey: queryKeys.coupons(user?.id),
    queryFn: () => api.getCoupons(),
  });
  const checkCoupon = useMutation({
    mutationFn: (value) => api.checkCoupon(value),
    onSuccess: (found) => {
      setCoupon(found);
      setCode('');
    },
  });

  if (coupon) {
    return (
      <div className="coupon-picker">
        <div className="coupon-picker__applied">
          <p>
            <strong>{coupon.code}</strong> {coupon.name}
          </p>
          <button
            type="button"
            className="btn-outline btn-outline--sm"
            onClick={() => setCoupon(null)}
          >
            移除優惠
          </button>
        </div>
        {subtotal < coupon.minSpend && (
          <p className="coupon-picker__error" role="status">
            消費滿 ${coupon.minSpend.toLocaleString()} 才能使用，目前不會折抵
          </p>
        )}
      </div>
    );
  }

  return (
    <div className="coupon-picker">
      <h2 className="coupon-picker__title">適用優惠方案</h2>
      {coupons.length > 0 && (
        <ul className="coupon-picker__list">
          {coupons.map((item) => (
            <li key={item.id}>
              <button
                type="button"
                className="coupon-picker__option"
                disabled={subtotal < item.minSpend}
                onClick={() => setCoupon(item)}
              >
                <strong>{item.code}</strong>
                <span>{item.name}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      <form
        className="coupon-picker__form"
        onSubmit={(event) => {
          event.preventDefault();
          checkCoupon.mutate(code);
        }}
      >
        <input
          aria-label="優惠碼"
          placeholder="輸入優惠碼"
          autoComplete="off"
          maxLength={20}
          value={code}
          onChange={(event) => setCode(event.target.value)}
        />
        <button
          type="submit"
          className="btn-outline btn-outline--sm"
          disabled={!code.trim() || checkCoupon.isPending}
        >
          套用
        </button>
      </form>
      {checkCoupon.error && (
        <p className="coupon-picker__error" role="alert">{checkCoupon.error.message}</p>
      )}
    </div>
  );
}

import { createContext, useContext, useMemo, useState, useCallback, useEffect } from 'react';
import { api } from '@/lib/api/api';
import { CART_MAX } from '@/lib/api/services/cart';
import { getDiscount } from '@/lib/api/services/coupons';
import { useAuth } from '@/features/auth/context/AuthContext';

const CartContext = createContext(null);

export function CartProvider({ children }) {
  const [items, setItems] = useState([]);
  const [coupon, setCoupon] = useState(null);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();

  const refreshCart = useCallback(async () => {
    setLoading(true);
    try {
      if (user) {
        await api.mergeGuestCart();
      }
      const data = await api.getCart();
      setItems(Array.isArray(data) ? data : data.items || []);
    } catch {
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    refreshCart();
  }, [refreshCart]);

  const addItem = useCallback(async (course) => {
    try {
      const data = await api.addToCart(course.id);
      const next = data.items || data;
      setItems(next);
      return null;
    } catch (err) {
      return err.message || '加入購物車失敗';
    }
  }, []);

  const removeItem = useCallback(async (id) => {
    try {
      const data = await api.removeFromCart(id);
      setItems(data.items || data);
    } catch (err) {
      console.error(err);
    }
  }, []);

  const clearCart = useCallback(async () => {
    try {
      await api.clearCart();
      setItems([]);
      setCoupon(null);
    } catch (err) {
      console.error(err);
    }
  }, []);

  const subtotal = items.reduce((sum, item) => sum + item.price, 0);
  const discount = getDiscount(coupon, subtotal);

  const value = useMemo(
    () => ({
      items,
      addItem,
      removeItem,
      clearCart,
      refreshCart,
      coupon,
      setCoupon,
      subtotal,
      discount,
      total: subtotal - discount,
      count: items.length,
      isFull: items.length >= CART_MAX,
      loading,
    }),
    [items, addItem, removeItem, clearCart, refreshCart, coupon, subtotal, discount, loading]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within CartProvider');
  return ctx;
}

import { useCart } from '../context/CartContext';

export default function OrderSummary() {
  const { subtotal, discount, total } = useCart();
  return (
    <div className="cart-box__total">
      {discount > 0 && (
        <>
          <p>小計 $ {subtotal.toLocaleString()}</p>
          <p>優惠折抵 −$ {discount.toLocaleString()}</p>
        </>
      )}
      <span>總計</span>
      <strong>$ {total.toLocaleString()}</strong>
    </div>
  );
}

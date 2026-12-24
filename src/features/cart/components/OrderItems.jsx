import { MdDeleteOutline } from 'react-icons/md';
import { useCart } from '../context/CartContext';

export default function OrderItems() {
  const { items, removeItem } = useCart();
  return (
    <ul className="cart-items">
      {items.map((item) => (
        <li key={item.id} className="cart-item">
          <button
            type="button"
            className="cart-item__remove"
            onClick={() => removeItem(item.id)}
            aria-label={`移除「${item.title}」`}
          >
            <MdDeleteOutline size={20} />
          </button>
          <h5>{item.title}</h5>
          <p className="cart-item__price">$ {item.price.toLocaleString()}</p>
        </li>
      ))}
    </ul>
  );
}

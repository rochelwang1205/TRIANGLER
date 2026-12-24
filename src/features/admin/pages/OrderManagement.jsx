import { Link } from 'react-router-dom';
import { useAuth } from '@/features/auth/context/AuthContext';
import { useAdminOrders, useUpdateAdminOrder } from '@/features/admin/api/useAdmin';
import { ORDER_STATUS_LABELS } from '@/features/courses/constants/courseStatus';
import { ListSkeleton } from '@/components/Skeleton';

export default function OrderManagement() {
  const { isAdmin } = useAuth();
  const { data: orders, isPending } = useAdminOrders({ enabled: isAdmin });
  const updateOrder = useUpdateAdminOrder();

  const handleStatusChange = async (id, status) => {
    const question = '改成這個狀態後，學生會失去課程與學習進度，確定嗎？';
    if (status !== 'completed' && !window.confirm(question)) return;
    try {
      await updateOrder.mutateAsync({ id, status });
    } catch (err) {
      alert(err.message);
    }
  };

  if (!isAdmin) {
    return (
      <main className="profile-page">
        <div className="container"><p>此頁面僅限管理員存取。</p></div>
      </main>
    );
  }

  return (
    <main className="profile-page">
      <div className="container">
        <h1 className="page-title">訂單管理</h1>
        <Link to="/admin" className="back-link">← 返回管理後台</Link>

        {isPending && <ListSkeleton />}

        <div className="admin-order-list">
          {orders?.map((order) => (
            <div key={order.id} className="admin-order-card admin-order-card--full">
              <div>
                <p className="admin-order-card__id">{order.id}</p>
                <p className="admin-order-card__title">{order.items.map((item) => item.title).join('、')}</p>
                <p className="admin-order-card__user">用戶 ID：{order.userId}</p>
                {order.paymentMethod && (
                  <p className="admin-order-card__user">付款方式：{order.paymentMethod}</p>
                )}
                {order.discount > 0 && (
                  <p className="admin-order-card__user">
                    優惠碼：{order.couponCode}，折抵 ${order.discount.toLocaleString()}
                  </p>
                )}
              </div>
              <div className="admin-order-card__meta">
                <strong>${order.total.toLocaleString()}</strong>
                <span>{order.date}</span>
                <select
                  aria-label={`訂單 ${order.id} 的狀態`}
                  value={order.status}
                  onChange={(e) => handleStatusChange(order.id, e.target.value)}
                  disabled={updateOrder.isPending}
                >
                  {Object.entries(ORDER_STATUS_LABELS).map(([value, label]) => (
                    <option key={value} value={value}>{label}</option>
                  ))}
                </select>
              </div>
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}

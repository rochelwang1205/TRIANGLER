import { useState } from 'react';
import AdminPage from '../components/AdminPage';
import { DISCOUNT_TYPES, isExpired } from '@/lib/api/services/coupons';
import { useAdminCoupons, useSaveCoupon } from '../api/useAdmin';

const EMPTY_COUPON = {
  code: '',
  name: '',
  type: 'percent',
  value: '',
  minSpend: 0,
  expiresOn: '',
  listed: true,
};

function describe(coupon) {
  return [
    coupon.type === 'percent'
      ? `折扣 ${coupon.value}%`
      : `折抵 $${coupon.value.toLocaleString()}`,
    coupon.minSpend > 0 && `消費滿 $${coupon.minSpend.toLocaleString()}`,
    coupon.expiresOn ? `${coupon.expiresOn} 到期` : '沒有期限',
    coupon.listed ? '顯示在購物車' : '需要輸入優惠碼',
  ]
    .filter(Boolean)
    .join('・');
}

function CouponStatus({ coupon }) {
  const usable = coupon.enabled && !isExpired(coupon);
  const label = isExpired(coupon) ? '已過期' : '啟用';
  return (
    <span className={`status-tag status-tag--${usable ? 'published' : 'archived'}`}>
      {coupon.enabled ? label : '停用'}
    </span>
  );
}

function CouponForm({ coupon, onClose, onSaved }) {
  const [form, setForm] = useState({ ...coupon, expiresOn: coupon.expiresOn ?? '' });
  const saveCoupon = useSaveCoupon();
  const bind = (name) => ({
    id: `coupon-${name}`,
    value: form[name],
    onChange: (event) => setForm((current) => ({ ...current, [name]: event.target.value })),
  });

  const handleSubmit = (event) => {
    event.preventDefault();
    saveCoupon.mutate(form, { onSuccess: onSaved });
  };

  return (
    <form className="course-editor admin-form" onSubmit={handleSubmit}>
      <div className="course-editor__field">
        <label htmlFor="coupon-code">優惠碼</label>
        <input
          {...bind('code')}
          maxLength={20}
          placeholder="3 到 20 個英文或數字"
          disabled={Boolean(coupon.id)}
        />
      </div>
      <div className="course-editor__field">
        <label htmlFor="coupon-name">名稱</label>
        <input {...bind('name')} maxLength={30} />
      </div>
      <div className="course-editor__field">
        <label htmlFor="coupon-type">折扣方式</label>
        <select {...bind('type')}>
          {Object.entries(DISCOUNT_TYPES).map(([value, label]) => (
            <option key={value} value={value}>{label}</option>
          ))}
        </select>
      </div>
      <div className="course-editor__field">
        <label htmlFor="coupon-value">{DISCOUNT_TYPES[form.type]}</label>
        <input {...bind('value')} type="number" min={1} max={form.type === 'percent' ? 100 : undefined} />
      </div>
      <div className="course-editor__field">
        <label htmlFor="coupon-minSpend">最低消費</label>
        <input {...bind('minSpend')} type="number" min={0} />
      </div>
      <div className="course-editor__field">
        <label htmlFor="coupon-expiresOn">到期日（選填）</label>
        <input {...bind('expiresOn')} type="date" />
      </div>
      <label className="admin-form__check">
        <input
          type="checkbox"
          checked={form.listed}
          onChange={(event) => setForm((current) => ({ ...current, listed: event.target.checked }))}
        />
        顯示在購物車，讓學生直接選用
      </label>
      {saveCoupon.error && (
        <p className="inquiry-form__error" role="alert">{saveCoupon.error.message}</p>
      )}
      <div className="course-editor__actions">
        <button type="submit" className="btn-primary" disabled={saveCoupon.isPending}>確認</button>
        <button type="button" className="btn-outline" onClick={onClose}>取消</button>
      </div>
    </form>
  );
}

export default function CouponManagement() {
  const { data: coupons, isPending, error } = useAdminCoupons();
  const toggleCoupon = useSaveCoupon();
  const [editing, setEditing] = useState(null);
  const [message, setMessage] = useState(null);

  const edit = (coupon) => {
    setMessage(null);
    setEditing(coupon);
  };

  return (
    <AdminPage title="優惠碼管理" isPending={isPending} error={error ?? toggleCoupon.error}>
      <p className="course-editor__hint">每位學生每個優惠碼可以使用一次，退款後可以再次使用。</p>
      {editing ? (
        <CouponForm
          key={editing.id ?? 'new'}
          coupon={editing}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setMessage(editing.id ? '已更新優惠碼' : '新增成功');
            setEditing(null);
          }}
        />
      ) : (
        <div className="admin-toolbar">
          <button type="button" className="btn-primary" onClick={() => edit(EMPTY_COUPON)}>
            新增優惠碼
          </button>
        </div>
      )}
      {message && <p className="settings-message" role="status">{message}</p>}
      {coupons?.length === 0 && <p>還沒有優惠碼</p>}
      <div className="ad-list">
        {coupons?.map((coupon) => (
          <div key={coupon.id} className="ad-item">
            <div>
              <strong>{coupon.code}</strong>
              <p>{coupon.name}</p>
              <p>{describe(coupon)}</p>
            </div>
            <div className="ad-item__actions">
              <CouponStatus coupon={coupon} />
              <button type="button" className="btn-outline btn-outline--sm" onClick={() => edit(coupon)}>
                編輯
              </button>
              <button
                type="button"
                className="btn-outline btn-outline--sm"
                disabled={toggleCoupon.isPending}
                onClick={() => toggleCoupon.mutate({ id: coupon.id, enabled: !coupon.enabled })}
              >
                {coupon.enabled ? '停用' : '啟用'}
              </button>
            </div>
          </div>
        ))}
      </div>
    </AdminPage>
  );
}

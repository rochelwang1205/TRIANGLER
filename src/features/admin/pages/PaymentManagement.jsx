import { useState } from 'react';
import AdminPage from '../components/AdminPage';
import { useAdminPaymentMethods, useUpdatePaymentMethod } from '../api/useAdmin';

function PaymentItem({ method }) {
  const [note, setNote] = useState(method.note);
  const updateMethod = useUpdatePaymentMethod();
  const save = (data) => updateMethod.mutate({ id: method.id, ...data });

  return (
    <div className="ad-item">
      <div>
        <strong>{method.name}</strong>
        <form
          className="payment-item__note"
          onSubmit={(event) => { event.preventDefault(); save({ note }); }}
        >
          <input
            aria-label={`${method.name}的說明`}
            placeholder="結帳頁的說明（選填）"
            maxLength={60}
            value={note}
            onChange={(event) => setNote(event.target.value)}
          />
          <button
            type="submit"
            className="btn-outline btn-outline--sm"
            disabled={updateMethod.isPending || note.trim() === method.note}
          >
            儲存說明
          </button>
        </form>
        {updateMethod.error && (
          <p className="inquiry-form__error" role="alert">{updateMethod.error.message}</p>
        )}
      </div>
      <div className="ad-item__actions">
        <span className={`status-tag status-tag--${method.enabled ? 'published' : 'archived'}`}>
          {method.enabled ? '啟用' : '停用'}
        </span>
        <button
          type="button"
          className="btn-outline btn-outline--sm"
          disabled={updateMethod.isPending}
          onClick={() => save({ enabled: !method.enabled })}
        >
          {method.enabled ? '停用' : '啟用'}
        </button>
      </div>
    </div>
  );
}

export default function PaymentManagement() {
  const { data: methods, isPending, error } = useAdminPaymentMethods();

  return (
    <AdminPage title="支付系統管理" isPending={isPending} error={error}>
      <p className="course-editor__hint">停用後，學生結帳時不會看到這個付款方式。</p>
      <div className="ad-list">
        {methods?.map((method) => <PaymentItem key={method.id} method={method} />)}
      </div>
    </AdminPage>
  );
}

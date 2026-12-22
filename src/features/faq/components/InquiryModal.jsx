import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { MdCheckCircle, MdClose } from 'react-icons/md';
import ModalOverlay from '@/components/ModalOverlay';
import { api } from '@/lib/api/api';
import { inquirySchema } from '@/lib/validation/schemas';

function FieldError({ id, message }) {
  return message ? <p id={id} className="inquiry-form__error" role="alert">{message}</p> : null;
}

export default function InquiryModal({ onClose }) {
  const [result, setResult] = useState(null);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(inquirySchema),
    defaultValues: { name: '', email: '', message: '' },
  });

  const onSubmit = async (values) => {
    try {
      setResult(await api.submitInquiry(values));
    } catch (error) {
      setError('root', { message: error.message });
    }
  };

  const field = (name) => ({
    id: `inquiry-${name}`,
    'aria-invalid': Boolean(errors[name]),
    'aria-describedby': errors[name] ? `inquiry-${name}-error` : undefined,
    ...register(name),
  });

  return (
    <ModalOverlay show onClose={onClose} size="form" label="來信詢問">
      <div className="inquiry-form">
        <div className="policy-modal__header">
          <h2>來信詢問</h2>
          <button type="button" className="policy-modal__close" onClick={onClose} aria-label="關閉">
            <MdClose size={24} />
          </button>
        </div>
        {result ? (
          <div className="inquiry-form__done" role="status">
            <MdCheckCircle size={56} aria-hidden="true" />
            <h3>填寫完成</h3>
            <p>
              {result.delivered
                ? '我們已收到你的問題，會盡快以信箱回覆你。'
                : '這是示範網站，內容不會寄出，也不會被保存。'}
            </p>
            <button type="button" className="btn-yellow" onClick={onClose}>完成</button>
          </div>
        ) : (
          <form onSubmit={handleSubmit(onSubmit)} noValidate>
            <label htmlFor="inquiry-name">稱呼</label>
            <input type="text" autoComplete="name" autoFocus {...field('name')} />
            <FieldError id="inquiry-name-error" message={errors.name?.message} />

            <label htmlFor="inquiry-email">聯絡信箱</label>
            <input type="email" autoComplete="email" {...field('email')} />
            <FieldError id="inquiry-email-error" message={errors.email?.message} />

            <label htmlFor="inquiry-message">問題描述</label>
            <textarea rows={5} {...field('message')} />
            <FieldError id="inquiry-message-error" message={errors.message?.message} />

            <FieldError message={errors.root?.message} />
            <button type="submit" className="btn-yellow btn-yellow--full" disabled={isSubmitting}>
              {isSubmitting ? '送出中…' : '送出'}
            </button>
          </form>
        )}
      </div>
    </ModalOverlay>
  );
}

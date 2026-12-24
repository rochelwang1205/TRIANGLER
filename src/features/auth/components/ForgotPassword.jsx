import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { MdArrowBack } from 'react-icons/md';
import ModalOverlay from '@/components/ModalOverlay';
import { api } from '@/lib/api/api';
import { forgotAccountSchema } from '@/lib/validation/schemas';
import { FieldError } from './Login';

function MailSent({ mail, onClose }) {
  return (
    <>
      <h5>已收到重設密碼的申請</h5>
      <p className="auth-note">
        如果帳號存在，信件會寄到註冊的信箱，請在 {mail.minutes} 分鐘內點擊信中的連結設定新密碼。
        使用快速登入的帳號沒有密碼，不會收到信件。
      </p>
      {mail.demoToken && (
        <div className="auth-mail">
          <p>示範網站不會真的寄信，信件內容如下：</p>
          <p><strong>重設您的 Triangle 密碼</strong></p>
          <Link className="auth-link" to={`/reset-password?token=${mail.demoToken}`} onClick={onClose}>
            點此重設密碼
          </Link>
        </div>
      )}
    </>
  );
}

export default function ForgotPassword({ onBack, onClose }) {
  const [mail, setMail] = useState(null);
  const [error, setError] = useState(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(forgotAccountSchema),
    defaultValues: { account: '' },
  });

  const onSubmit = async ({ account }) => {
    setError(null);
    try {
      setMail(await api.requestPasswordReset(account));
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <ModalOverlay show onClose={onClose} label="忘記密碼">
      <div className="auth-modal auth-modal--simple">
        <button type="button" className="auth-back" onClick={onBack}>
          <MdArrowBack size={16} /> 返回登入頁
        </button>
        {mail ? (
          <MailSent mail={mail} onClose={onClose} />
        ) : (
          <>
            <h5>忘記密碼</h5>
            <form className="auth-modal__form" onSubmit={handleSubmit(onSubmit)} autoComplete="off">
              <div className="auth-field">
                <input type="text" id="forgot-account" placeholder=" " autoComplete="off" data-lpignore="true" {...register('account')} />
                <label htmlFor="forgot-account">帳號</label>
              </div>
              <FieldError message={errors.account?.message ?? error} />
              <button type="submit" className="btn-yellow btn-yellow--full" disabled={isSubmitting}>
                {isSubmitting ? '發送中...' : '發送驗證信'}
              </button>
            </form>
          </>
        )}
      </div>
    </ModalOverlay>
  );
}

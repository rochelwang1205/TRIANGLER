import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { api } from '@/lib/api/api';
import { resetPasswordSchema } from '@/lib/validation/schemas';
import AuthLoginModal from '../components/AuthLoginModal';
import { FieldError } from '../components/Login';
import { getDashboardPath } from '../constants/roles';

export default function ResetPassword() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');
  const [done, setDone] = useState(false);
  const [showLogin, setShowLogin] = useState(false);
  const [error, setError] = useState(token ? null : '連結不完整，請重新申請重設密碼');
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { password: '', confirmPassword: '' },
  });

  const onSubmit = async (values) => {
    setError(null);
    try {
      await api.resetPassword({ token, ...values });
      setDone(true);
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <main className="profile-page">
      <div className="container">
        <section className="reset-page">
          <h1 className="page-title">{done ? '重設密碼成功！' : '重設密碼'}</h1>
          {done ? (
            <button type="button" className="btn-yellow btn-yellow--full" onClick={() => setShowLogin(true)}>
              立即重新登入
            </button>
          ) : (
            <form className="auth-modal__form" onSubmit={handleSubmit(onSubmit)}>
              <div className="auth-field">
                <input type="password" id="reset-password" placeholder=" " autoComplete="new-password" {...register('password')} />
                <label htmlFor="reset-password">新密碼</label>
              </div>
              <FieldError message={errors.password?.message} />
              <div className="auth-field">
                <input type="password" id="reset-confirm" placeholder=" " autoComplete="new-password" {...register('confirmPassword')} />
                <label htmlFor="reset-confirm">再輸入新密碼</label>
              </div>
              <FieldError message={errors.confirmPassword?.message} />
              <FieldError message={error} />
              <button type="submit" className="btn-yellow btn-yellow--full" disabled={!token || isSubmitting}>
                {isSubmitting ? '處理中...' : '完成'}
              </button>
            </form>
          )}
        </section>
      </div>
      <AuthLoginModal
        show={showLogin}
        onClose={() => setShowLogin(false)}
        onSuccess={(user) => navigate(getDashboardPath(user.role))}
      />
    </main>
  );
}

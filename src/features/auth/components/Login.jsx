import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import ModalOverlay from '@/components/ModalOverlay';
import SocialLogin from './SocialLogin';
import { MdArrowBack } from 'react-icons/md';
import { api } from '@/lib/api/api';
import { DEMO_ACCOUNT, DEMO_PASSWORD } from '../constants/demoAuth';
import { loginSchema, registerSchema } from '@/lib/validation/schemas';

export function FieldError({ message }) {
  return message ? <p className="auth-error">{message}</p> : null;
}

export function Login({ show, onClose, onRegister, onForgotPassword, onSocial, onSuccess }) {
  const [error, setError] = useState(null);
  const [verifying, setVerifying] = useState(false);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: { account: DEMO_ACCOUNT, password: DEMO_PASSWORD },
  });

  useEffect(() => {
    if (show) {
      reset({ account: DEMO_ACCOUNT, password: DEMO_PASSWORD });
      setError(null);
    }
  }, [show, reset]);

  const onSubmit = async ({ account, password }) => {
    setError(null);
    setVerifying(true);
    try {
      onSuccess(await api.login(account, password));
    } catch {
      setError('登入失敗，帳號或密碼錯誤');
    } finally {
      setVerifying(false);
    }
  };

  if (verifying) {
    return (
      <ModalOverlay show={show} label="登入" onClose={() => {}}>
        <div className="auth-modal auth-modal--simple auth-modal--center">
          <h5>登入驗證中...</h5>
        </div>
      </ModalOverlay>
    );
  }

  return (
    <ModalOverlay show={show} label="登入" onClose={onClose}>
      <div className="auth-modal">
        <div className="auth-modal__header">
          <h5>登入</h5>
          <p>
            還沒有帳號？
            <button type="button" className="auth-link" onClick={onRegister}>立即註冊</button>
          </p>
        </div>
        <form className="auth-modal__form" onSubmit={handleSubmit(onSubmit)} autoComplete="off">
          <div className="auth-field">
            <input
              type="text"
              id="login-account"
              placeholder=" "
              autoComplete="off"
              data-lpignore="true"
              data-1p-ignore
              {...register('account')}
            />
            <label htmlFor="login-account">帳號</label>
          </div>
          <FieldError message={errors.account?.message} />
          <div className="auth-field">
            <input
              type="password"
              id="login-password"
              placeholder=" "
              autoComplete="new-password"
              data-lpignore="true"
              data-1p-ignore
              {...register('password')}
            />
            <label htmlFor="login-password">密碼</label>
          </div>
          <FieldError message={errors.password?.message} />
          {error && <p className="auth-error">{error}</p>}
          <button type="submit" className="btn-yellow btn-yellow--full">登入</button>
          <button type="button" className="auth-link auth-link--center" onClick={onForgotPassword}>
            忘記帳號/忘記密碼
          </button>
        </form>
        <SocialLogin verb="登入" onSelect={onSocial} />
      </div>
    </ModalOverlay>
  );
}

const EMPTY_REGISTER = { account: '', password: '', confirmPassword: '', birthday: '' };

export function Register({ show, onClose, onLogin, onSocial, onSuccess }) {
  const [error, setError] = useState(null);
  const [verifying, setVerifying] = useState(false);
  const [registered, setRegistered] = useState(null);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(registerSchema),
    defaultValues: EMPTY_REGISTER,
  });

  useEffect(() => {
    if (show) {
      reset(EMPTY_REGISTER);
      setError(null);
      setRegistered(null);
    }
  }, [show, reset]);

  const onSubmit = async (values) => {
    setError(null);
    setVerifying(true);
    try {
      setRegistered(await api.register(values));
    } catch (err) {
      setError(err.message === '帳號已存在' ? '重複註冊，此帳號已被使用' : err.message);
    } finally {
      setVerifying(false);
    }
  };

  if (verifying) {
    return (
      <ModalOverlay show={show} label="註冊" onClose={() => {}}>
        <div className="auth-modal auth-modal--simple auth-modal--center">
          <h5>註冊驗證中...</h5>
        </div>
      </ModalOverlay>
    );
  }

  if (registered) {
    const finish = () => onSuccess(registered);
    return (
      <ModalOverlay show={show} label="註冊" onClose={finish}>
        <div className="auth-modal auth-modal--simple auth-modal--center">
          <h5>註冊成功！</h5>
          <button type="button" className="btn-yellow btn-yellow--full" onClick={finish}>開始使用</button>
        </div>
      </ModalOverlay>
    );
  }

  return (
    <ModalOverlay show={show} label="註冊" onClose={onClose}>
      <div className="auth-modal">
        <div className="auth-modal__header">
          <h5>註冊</h5>
          <p>
            已經有帳號了？
            <button type="button" className="auth-link" onClick={onLogin}>立即登入</button>
          </p>
        </div>
        <form className="auth-modal__form" onSubmit={handleSubmit(onSubmit)} autoComplete="off">
          <div className="auth-field">
            <input type="text" id="reg-account" placeholder=" " autoComplete="off" data-lpignore="true" {...register('account')} />
            <label htmlFor="reg-account">帳號</label>
          </div>
          <FieldError message={errors.account?.message} />
          <div className="auth-field">
            <input type="password" id="reg-password" placeholder=" " autoComplete="new-password" data-lpignore="true" {...register('password')} />
            <label htmlFor="reg-password">密碼</label>
          </div>
          <FieldError message={errors.password?.message} />
          <div className="auth-field">
            <input type="password" id="reg-confirm" placeholder=" " autoComplete="new-password" data-lpignore="true" {...register('confirmPassword')} />
            <label htmlFor="reg-confirm">再輸入密碼</label>
          </div>
          <FieldError message={errors.confirmPassword?.message} />
          <div className="auth-field auth-field--date">
            <input type="date" id="reg-birthday" min="1900-01-01" {...register('birthday')} />
            <label htmlFor="reg-birthday">生日</label>
          </div>
          <FieldError message={errors.birthday?.message} />
          {error && <p className="auth-error">{error}</p>}
          <button type="submit" className="btn-yellow btn-yellow--full">註冊</button>
        </form>
        <SocialLogin verb="註冊" onSelect={onSocial} />
      </div>
    </ModalOverlay>
  );
}

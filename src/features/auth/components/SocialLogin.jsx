import { useState } from 'react';
import { FaApple, FaFacebook, FaGoogle } from 'react-icons/fa';
import { MdArrowBack } from 'react-icons/md';
import ModalOverlay from '@/components/ModalOverlay';
import { api } from '@/lib/api/api';
import { SOCIAL_PROVIDERS } from '@/lib/api/services/auth';

const ICONS = [
  { provider: 'facebook', Icon: FaFacebook, color: '#1877F2' },
  { provider: 'google', Icon: FaGoogle, color: '#DB4437' },
  { provider: 'apple', Icon: FaApple, color: '#000' },
];

export default function SocialLogin({ verb, onSelect }) {
  return (
    <div className="auth-modal__social">
      <p>快速{verb}</p>
      <div className="auth-modal__social-icons">
        {ICONS.map(({ provider, Icon, color }) => (
          <button
            key={provider}
            type="button"
            aria-label={`${SOCIAL_PROVIDERS[provider]} ${verb}`}
            onClick={() => onSelect(provider)}
          >
            <Icon size={28} color={color} />
          </button>
        ))}
      </div>
    </div>
  );
}

export function SocialConfirm({ provider, onBack, onClose, onSuccess }) {
  const [verifying, setVerifying] = useState(false);
  const [error, setError] = useState(null);
  const name = SOCIAL_PROVIDERS[provider];

  const handleConfirm = async () => {
    setError(null);
    setVerifying(true);
    try {
      onSuccess(await api.socialLogin(provider));
    } catch (err) {
      setError(err.message);
      setVerifying(false);
    }
  };

  return (
    <ModalOverlay show onClose={onClose} label={`${name} 快速登入`}>
      <div className="auth-modal auth-modal--simple">
        <button type="button" className="auth-back" onClick={onBack}>
          <MdArrowBack size={16} /> 返回
        </button>
        <h5>{name} 快速登入（示範）</h5>
        <p className="auth-note">
          這是示範流程，不會連線到 {name}，也不需要輸入 {name} 的帳號密碼。
          繼續後會以「{name} 示範用戶」登入 Triangle。
        </p>
        {error && <p className="auth-error" role="alert">{error}</p>}
        <button
          type="button"
          className="btn-yellow btn-yellow--full"
          disabled={verifying}
          onClick={handleConfirm}
        >
          {verifying ? '登入驗證中...' : '繼續'}
        </button>
      </div>
    </ModalOverlay>
  );
}

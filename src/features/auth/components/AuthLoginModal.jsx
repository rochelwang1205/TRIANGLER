import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import ForgotPassword from './ForgotPassword';
import { Login, Register } from './Login';
import { SocialConfirm } from './SocialLogin';

export default function AuthLoginModal({ show, onClose, onSuccess, initialModal = 'login' }) {
  const { login } = useAuth();
  const [modal, setModal] = useState(initialModal);
  const [social, setSocial] = useState(null);

  const resetModal = () => {
    setModal(initialModal);
    setSocial(null);
  };

  const closeAll = () => {
    resetModal();
    onClose();
  };

  const handleSuccess = ({ user, token }) => {
    login(user, token);
    resetModal();
    onSuccess?.(user);
  };

  if (!show) return null;

  if (social) {
    return (
      <SocialConfirm
        provider={social}
        onBack={() => setSocial(null)}
        onClose={closeAll}
        onSuccess={handleSuccess}
      />
    );
  }

  if (modal === 'forgot') {
    return <ForgotPassword onBack={() => setModal('login')} onClose={closeAll} />;
  }

  return (
    <>
      <Login
        show={modal === 'login'}
        onClose={closeAll}
        onRegister={() => setModal('register')}
        onForgotPassword={() => setModal('forgot')}
        onSocial={setSocial}
        onSuccess={handleSuccess}
      />
      <Register
        show={modal === 'register'}
        onClose={closeAll}
        onLogin={() => setModal('login')}
        onSocial={setSocial}
        onSuccess={handleSuccess}
      />
    </>
  );
}

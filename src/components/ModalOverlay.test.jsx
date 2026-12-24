import { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ModalOverlay from './ModalOverlay';

function Example({ onClose = () => {} }) {
  const [step, setStep] = useState(null);
  const close = () => {
    onClose();
    setStep(null);
  };
  return (
    <>
      <button type="button" onClick={() => setStep('login')}>開啟</button>
      <ModalOverlay show={step === 'login'} onClose={close} label="登入">
        <button type="button" onClick={() => setStep('register')}>註冊</button>
        <input aria-label="帳號" />
      </ModalOverlay>
      <ModalOverlay show={step === 'register'} onClose={close} label="註冊">
        <button type="button">送出</button>
      </ModalOverlay>
    </>
  );
}

describe('ModalOverlay', () => {
  afterEach(cleanup);

  it('moves focus in, keeps Tab inside and returns focus after Escape', async () => {
    const user = userEvent.setup();
    render(<Example />);
    await user.click(screen.getByRole('button', { name: '開啟' }));
    expect(screen.getByRole('dialog', { name: '登入' })).toHaveFocus();
    expect(document.body.style.overflow).toBe('hidden');

    await user.tab();
    expect(screen.getByRole('button', { name: '註冊' })).toHaveFocus();
    await user.tab({ shift: true });
    expect(screen.getByLabelText('帳號')).toHaveFocus();
    await user.tab();
    expect(screen.getByRole('button', { name: '註冊' })).toHaveFocus();

    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.getByRole('button', { name: '開啟' })).toHaveFocus();
    expect(document.body.style.overflow).toBe('');
  });

  it('returns focus to the first opener after switching between two dialogs', async () => {
    const user = userEvent.setup();
    render(<Example />);
    await user.click(screen.getByRole('button', { name: '開啟' }));
    await user.click(screen.getByRole('button', { name: '註冊' }));
    expect(screen.getByRole('dialog', { name: '註冊' })).toHaveFocus();
    await user.keyboard('{Escape}');
    expect(screen.getByRole('button', { name: '開啟' })).toHaveFocus();
  });

  it('closes on a backdrop click, but not when a drag starts inside', async () => {
    const onClose = vi.fn();
    render(<Example onClose={onClose} />);
    await userEvent.click(screen.getByRole('button', { name: '開啟' }));
    const backdrop = screen.getByRole('dialog').parentElement;

    fireEvent.mouseDown(screen.getByLabelText('帳號'));
    fireEvent.click(backdrop);
    expect(onClose).not.toHaveBeenCalled();

    fireEvent.mouseDown(backdrop);
    fireEvent.click(backdrop);
    expect(onClose).toHaveBeenCalledOnce();
  });
});

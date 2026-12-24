import { useEffect, useRef, useState } from 'react';

const FOCUSABLE = 'a[href], button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled)';

function keepTabInside(event, dialog) {
  const items = dialog.querySelectorAll(FOCUSABLE);
  const first = items[0];
  const last = items[items.length - 1];
  const current = document.activeElement;
  const isOutside = current === dialog || !dialog.contains(current);
  const edge = event.shiftKey ? first : last;
  if (items.length && !isOutside && current !== edge) return;
  event.preventDefault();
  (event.shiftKey ? last : first)?.focus();
}

// 供開啟時才掛載的視窗使用：鎖住背景捲動、把鍵盤焦點留在視窗內、按 Esc 關閉，
// 關閉後焦點回到原本的位置。回傳的 ref 要放在 tabIndex={-1} 的視窗元素上
export function useDialog(onClose) {
  const ref = useRef(null);
  const latestOnClose = useRef(onClose);
  // 要在 autoFocus 移動焦點之前記錄，所以在第一次 render 時讀取
  const [opener] = useState(() => document.activeElement);

  useEffect(() => {
    latestOnClose.current = onClose;
  }, [onClose]);

  useEffect(() => {
    const dialog = ref.current;
    const { style } = document.body;
    const { overflow, paddingRight } = style;
    // 從另一個視窗切換過來時，原本的按鈕已經移除，改用那個視窗還原後的焦點
    const returnTo = opener?.isConnected ? opener : document.activeElement;

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') latestOnClose.current();
      if (event.key === 'Tab') keepTabInside(event, dialog);
    };

    // 補上捲軸消失後的寬度，避免背景左右位移
    style.paddingRight = `${window.innerWidth - document.documentElement.clientWidth}px`;
    style.overflow = 'hidden';
    if (!dialog.contains(document.activeElement)) dialog.focus();
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      style.overflow = overflow;
      style.paddingRight = paddingRight;
      returnTo?.focus?.({ preventScroll: true });
    };
  }, [opener]);

  return ref;
}

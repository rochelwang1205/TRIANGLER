import { useRef } from 'react';
import { useDialog } from './useDialog';

function Modal({ onClose, children, size, label }) {
  const dialogRef = useDialog(onClose);
  const pressedBackdrop = useRef(false);

  // 在輸入框內拖曳選字、到視窗外才放開時，不算點擊背景
  const handleMouseDown = (e) => {
    pressedBackdrop.current = e.target === e.currentTarget;
  };
  const handleClick = (e) => {
    if (pressedBackdrop.current && e.target === e.currentTarget) onClose();
  };

  return (
    <div className="modal-overlay" onMouseDown={handleMouseDown} onClick={handleClick} role="presentation">
      <div
        ref={dialogRef}
        className={`modal-box modal-box--${size}`}
        role="dialog"
        aria-modal="true"
        aria-label={label}
        tabIndex={-1}
      >
        {children}
      </div>
    </div>
  );
}

export default function ModalOverlay({ show, size = 'md', ...props }) {
  return show ? <Modal size={size} {...props} /> : null;
}

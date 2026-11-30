// ---------------------------------------------------------------------------
// components/CloseButton.tsx -- Shared icon close control for dialogs and panels
// ---------------------------------------------------------------------------
// Brings its own stylesheet so it is styled wherever it renders.

import '../styles/close-button.css';
import { CloseIcon } from './icons';

interface CloseButtonProps {
  onClick: () => void;
  label?: string;
  className?: string;
}

export default function CloseButton({ onClick, label = 'Close', className }: CloseButtonProps) {
  return (
    <button
      type="button"
      className={className ? `close-button ${className}` : 'close-button'}
      onClick={onClick}
      aria-label={label}
      title={label}
    >
      <CloseIcon size={18} strokeWidth={2.25} />
    </button>
  );
}

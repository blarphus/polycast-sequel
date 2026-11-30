// ---------------------------------------------------------------------------
// components/BackButton.tsx -- Shared "Back" control for full-page views
// ---------------------------------------------------------------------------
// Brings its own stylesheet so it is styled on every route that renders it,
// including lazily loaded pages that do not import another page's CSS.

import '../styles/back-button.css';
import { ChevronLeftIcon } from './icons';

interface BackButtonProps {
  onClick: () => void;
  label?: string;
  ariaLabel?: string;
}

export default function BackButton({ onClick, label = 'Back', ariaLabel }: BackButtonProps) {
  return (
    <button type="button" className="back-button" onClick={onClick} aria-label={ariaLabel}>
      <ChevronLeftIcon size={16} strokeWidth={2.25} className="back-button-icon" />
      <span>{label}</span>
    </button>
  );
}

// ---------------------------------------------------------------------------
// components/ArticleLevelMenu.tsx -- Reading-level picker for the article reader
// ---------------------------------------------------------------------------
// "Original" shows the article as published; a CEFR level asks the server to
// rewrite it at that level. Styles live in styles/read.css.

import { useCallback, useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { CheckIcon, ChevronDownIcon } from './icons';
import { useClickOutside } from '../hooks/useClickOutside';

export const ORIGINAL_LEVEL = 'Original';

export const ARTICLE_LEVELS: ReadonlyArray<{ value: string; name: string; description: string }> = [
  { value: ORIGINAL_LEVEL, name: 'Original', description: 'As published' },
  { value: 'A1', name: 'A1', description: 'Beginner' },
  { value: 'A2', name: 'A2', description: 'Elementary' },
  { value: 'B1', name: 'B1', description: 'Intermediate' },
  { value: 'B2', name: 'B2', description: 'Upper intermediate' },
  { value: 'C1', name: 'C1', description: 'Advanced' },
  { value: 'C2', name: 'C2', description: 'Proficient' },
];

interface ArticleLevelMenuProps {
  value: string;
  onChange: (level: string) => void;
  disabled?: boolean;
}

export default function ArticleLevelMenu({ value, onChange, disabled = false }: ArticleLevelMenuProps) {
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const optionRefs = useRef<Array<HTMLLIElement | null>>([]);

  const selectedIndex = Math.max(0, ARTICLE_LEVELS.findIndex((level) => level.value === value));
  const selected = ARTICLE_LEVELS[selectedIndex];

  const close = useCallback(() => setOpen(false), []);
  useClickOutside(rootRef, close);

  useEffect(() => {
    if (disabled) setOpen(false);
  }, [disabled]);

  useEffect(() => {
    if (open) optionRefs.current[activeIndex]?.focus();
  }, [open, activeIndex]);

  function openMenu() {
    setActiveIndex(selectedIndex);
    setOpen(true);
  }

  function choose(index: number) {
    const level = ARTICLE_LEVELS[index];
    setOpen(false);
    triggerRef.current?.focus();
    if (level.value !== value) onChange(level.value);
  }

  function handleTriggerKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      openMenu();
    }
  }

  function handleListKeyDown(event: KeyboardEvent<HTMLUListElement>) {
    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault();
        setActiveIndex((index) => (index + 1) % ARTICLE_LEVELS.length);
        break;
      case 'ArrowUp':
        event.preventDefault();
        setActiveIndex((index) => (index - 1 + ARTICLE_LEVELS.length) % ARTICLE_LEVELS.length);
        break;
      case 'Home':
        event.preventDefault();
        setActiveIndex(0);
        break;
      case 'End':
        event.preventDefault();
        setActiveIndex(ARTICLE_LEVELS.length - 1);
        break;
      case 'Enter':
      case ' ':
        event.preventDefault();
        choose(activeIndex);
        break;
      case 'Escape':
        event.preventDefault();
        setOpen(false);
        triggerRef.current?.focus();
        break;
      case 'Tab':
        setOpen(false);
        break;
      default:
        break;
    }
  }

  return (
    <div className="read-level-menu" ref={rootRef}>
      <button
        ref={triggerRef}
        type="button"
        className={`read-level-trigger${open ? ' read-level-trigger--open' : ''}`}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`Reading level: ${selected.name}`}
        disabled={disabled}
        onClick={() => (open ? setOpen(false) : openMenu())}
        onKeyDown={handleTriggerKeyDown}
      >
        <span className="read-level-trigger-label">Level</span>
        <span className="read-level-trigger-value">{selected.name}</span>
        <ChevronDownIcon size={16} strokeWidth={2.25} className="read-level-trigger-chevron" />
      </button>

      {open && (
        <ul
          className="read-level-options"
          role="listbox"
          aria-label="Reading level"
          aria-activedescendant={`read-level-option-${ARTICLE_LEVELS[activeIndex].value}`}
          onKeyDown={handleListKeyDown}
        >
          {ARTICLE_LEVELS.map((level, index) => {
            const isSelected = level.value === value;
            return (
              <li
                key={level.value}
                id={`read-level-option-${level.value}`}
                ref={(element) => { optionRefs.current[index] = element; }}
                role="option"
                aria-selected={isSelected}
                tabIndex={index === activeIndex ? 0 : -1}
                className={[
                  'read-level-option',
                  isSelected ? 'read-level-option--selected' : '',
                  index === activeIndex ? 'read-level-option--active' : '',
                  index === 0 ? 'read-level-option--original' : '',
                ].filter(Boolean).join(' ')}
                onMouseEnter={() => setActiveIndex(index)}
                onClick={() => choose(index)}
              >
                <span className="read-level-option-name">{level.name}</span>
                <span className="read-level-option-description">{level.description}</span>
                <span className="read-level-option-check" aria-hidden="true">
                  {isSelected && <CheckIcon size={16} strokeWidth={2.5} />}
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

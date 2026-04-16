import React, { useEffect, useRef, useState } from 'react';
import styles from './Dropdown.module.css';

interface DropdownOption {
  value: string;
  label: string;
  count?: number;
}

interface DropdownProps {
  label: string;
  options: DropdownOption[];
  selected: string[];
  onToggle: (value: string) => void;
  align?: 'left' | 'right';
}

export function Dropdown({ label, options, selected, onToggle, align = 'left' }: DropdownProps) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  return (
    <div className={styles.wrapper} ref={ref}>
      <button
        className={`${styles.trigger} ${open ? styles.triggerOpen : ''}`}
        onClick={() => setOpen((v) => !v)}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
      >
        <span className={styles.labelText}>{label}</span>
        {selected.length > 0 ? (
          <span className={styles.countBadge}>{selected.length}</span>
        ) : (
          <span className={styles.allLabel}>All</span>
        )}
        <svg className={`${styles.chevron} ${open ? styles.chevronUp : ''}`} width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
          <polyline points="6 9 12 15 18 9" />
        </svg>
      </button>

      {open && (
        <div className={`${styles.menu} ${align === 'right' ? styles.menuRight : ''}`} role="listbox">
          <div className={styles.scroll}>
            {options.map((opt) => {
              const checked = selected.includes(opt.value);
              return (
                <label key={opt.value} className={`${styles.item} ${checked ? styles.itemChecked : ''}`}>
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => onToggle(opt.value)}
                    className={styles.checkbox}
                  />
                  <span className={styles.optionLabel}>{opt.label}</span>
                  {opt.count !== undefined && (
                    <span className={styles.optionCount}>{opt.count}</span>
                  )}
                </label>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

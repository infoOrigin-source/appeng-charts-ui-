import React from 'react';
import ReactDOM from 'react-dom';
import { useToast } from '../../hooks/useToast';
import styles from './Toast.module.css';

function ToastItem({ id, title, description, variant = 'default' }: { id: string; title: string; description?: string; variant?: string }) {
  const { dismiss } = useToast();
  return (
    <div className={`${styles.toast} ${styles[variant]}`} role="alert">
      <div className={styles.content}>
        <p className={styles.title}>{title}</p>
        {description && <p className={styles.description}>{description}</p>}
      </div>
      <button className={styles.closeBtn} onClick={() => dismiss(id)} aria-label="Dismiss">
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
          <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
        </svg>
      </button>
    </div>
  );
}

export function Toaster() {
  const { toasts } = useToast();
  if (toasts.length === 0) return null;
  return ReactDOM.createPortal(
    <div className={styles.container} aria-live="polite">
      {toasts.map((t) => (
        <ToastItem key={t.id} {...t} />
      ))}
    </div>,
    document.body,
  );
}

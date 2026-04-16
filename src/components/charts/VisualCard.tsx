import React from 'react';
import styles from './VisualCard.module.css';

interface VisualCardProps {
  title: string;
  children: React.ReactNode;
  action?: React.ReactNode;
  minWidth?: number;
}

export function VisualCard({ title, children, action, minWidth = 380 }: VisualCardProps) {
  return (
    <div className={styles.card} style={{ minWidth }}>
      <div className={styles.header}>
        <span className={styles.title}>{title}</span>
        {action && <div className={styles.action}>{action}</div>}
      </div>
      <div className={styles.body}>{children}</div>
    </div>
  );
}

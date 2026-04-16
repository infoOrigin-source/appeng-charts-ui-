import React from 'react';
import styles from './Badge.module.css';

export type BadgeVariant = 'status' | 'severity' | 'aging' | 'count' | 'accent';

interface BadgeProps {
  children: React.ReactNode;
  style?: React.CSSProperties;
  className?: string;
  variant?: BadgeVariant;
  onClick?: () => void;
}

export function Badge({ children, style, className = '', variant = 'count', onClick }: BadgeProps) {
  return (
    <span
      className={`${styles.badge} ${styles[variant]} ${className} ${onClick ? styles.clickable : ''}`}
      style={style}
      onClick={onClick}
    >
      {children}
    </span>
  );
}

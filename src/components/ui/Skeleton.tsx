import React from 'react';
import styles from './Skeleton.module.css';

// ─── Single skeleton line ─────────────────────────────────────────────────────
interface SkeletonProps {
  width?:   string | number;
  height?:  string | number;
  radius?:  string;
  style?:   React.CSSProperties;
  className?: string;
}

export function Skeleton({ width = '100%', height = 16, radius = '6px', style, className }: SkeletonProps) {
  return (
    <div
      className={`${styles.skeleton} ${className ?? ''}`}
      style={{ width, height, borderRadius: radius, ...style }}
    />
  );
}

// ─── Table skeleton ──────────────────────────────────────────────────────────
export function TableSkeleton({ rows = 8, cols = 9 }: { rows?: number; cols?: number }) {
  return (
    <div className={styles.tableSkeletonRoot}>
      {/* Header */}
      <div className={styles.tableSkeletonHeader}>
        {Array.from({ length: cols }).map((_, i) => (
          <Skeleton key={i} height={12} width={i === 1 ? '30%' : `${60 + Math.random() * 40}px`} />
        ))}
      </div>
      {/* Rows */}
      {Array.from({ length: rows }).map((_, ri) => (
        <div key={ri} className={styles.tableSkeletonRow}>
          {Array.from({ length: cols }).map((_, ci) => (
            <Skeleton key={ci} height={14}
              width={ci === 1 ? `${50 + Math.random() * 30}%` : ci === 0 ? '70px' : `${40 + Math.random() * 60}px`}
            />
          ))}
        </div>
      ))}
    </div>
  );
}

// ─── Chart strip skeleton ────────────────────────────────────────────────────
export function ChartStripSkeleton({ cards = 5 }: { cards?: number }) {
  return (
    <div className={styles.chartStripSkeleton}>
      {Array.from({ length: cards }).map((_, i) => (
        <div key={i} className={styles.chartCardSkeleton}>
          <Skeleton height={14} width="55%" />
          <Skeleton height={180} radius="8px" style={{ marginTop: 16 }} />
        </div>
      ))}
    </div>
  );
}

// ─── Filter bar skeleton ─────────────────────────────────────────────────────
export function FilterBarSkeleton() {
  return (
    <div className={styles.filterBarSkeleton}>
      {[100, 110, 90, 80, 95, 88, 115, 105].map((w, i) => (
        <Skeleton key={i} height={34} width={w} radius="20px" />
      ))}
    </div>
  );
}

import React, { useCallback, useMemo } from 'react';
import { Badge } from '../ui/Badge';
import { getAgingBucket } from '../../utils';
import { formatDate }     from '../../utils/entity.utils';
import type {
  EntityScreenConfig,
  SchemaField,
  SortState,
  FilterState,
} from '../../types/entity-screen.types';
import styles from './EntityTable.module.css';

// ─── Props ────────────────────────────────────────────────────────────────────

interface EntityTableProps {
  items:          Record<string, any>[];
  config:         EntityScreenConfig;
  loading?:       boolean;
  sort:           SortState;
  onSortChange:   (key: string) => void;
  page:           number;
  pageSize:       number;
  onPageChange:   (page: number) => void;
  onPageSizeChange?: (size: number) => void;
  filters?:       FilterState;
  onRowClick?:    (item: Record<string, any>) => void;
  onEdit:         (item: Record<string, any>) => void;
  onDelete:       (id: string) => void;
}

// ─── Cell renderers ───────────────────────────────────────────────────────────

function renderCell(
  col:      SchemaField & { renderer?: string },
  item:     Record<string, any>,
  config:   EntityScreenConfig,
  onEdit:   (item: Record<string, any>) => void,
  onDelete: (id: string) => void,
): React.ReactNode {
  const val     = item[col.key];
  const valStr  = val !== undefined && val !== null ? String(val) : '–';
  const renderer = col.tableRenderer;

  switch (renderer) {
    case 'mono':
      return <span className={styles.mono}>{valStr}</span>;

    case 'bold-truncate':
      return <span className={styles.boldTruncate} title={valStr}>{valStr}</span>;

    case 'truncate':
      return <span className={styles.truncate} title={valStr}>{valStr}</span>;

    case 'status-badge': {
      const cm = config.colorMaps?.['status']?.[valStr];
      return (
        <Badge
          variant="status"
          style={cm ? { color: cm.color, background: cm.bg, border: `1px solid ${cm.color}22` } : undefined}
        >
          {valStr}
        </Badge>
      );
    }

    case 'severity-badge': {
      const cm = config.colorMaps?.['severity']?.[valStr];
      return (
        <Badge
          variant="severity"
          style={cm ? { color: cm.color, background: cm.bg, border: `1px solid ${cm.color}22` } : undefined}
        >
          {valStr}
        </Badge>
      );
    }

    case 'generic-badge': {
      const cm = config.colorMaps?.[col.key]?.[valStr];
      return (
        <Badge
          variant="status"
          style={cm ? { color: cm.color, background: cm.bg, border: `1px solid ${cm.color}22` } : undefined}
        >
          {valStr}
        </Badge>
      );
    }

    case 'env-pill':
      return <span className={styles.envPill}>{valStr}</span>;

    case 'aging-badge': {
      const bucket = getAgingBucket(Number(val ?? 0));
      const ageNum = Number(val ?? 0);
      const cls =
        ageNum > 7  ? styles.agingHigh :
        ageNum > 2  ? styles.agingMid  : styles.agingLow;
      return <span className={`${styles.agingBadge} ${cls}`}>{bucket.label}</span>;
    }

    case 'date':
      return <span className={styles.dateCell}>{formatDate(valStr)}</span>;

    case 'number':
      return <span className={styles.numCell}>{val ?? '–'}</span>;

    case 'actions':
      return (
        <span className={styles.actions}>
          <button
            type="button"
            className={styles.actionBtn}
            onClick={(e) => { e.stopPropagation(); onEdit(item); }}
            title={`Edit ${config.entity.labelSingular}`}
          >
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
              <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
            </svg>
          </button>
          <button
            type="button"
            className={`${styles.actionBtn} ${styles.actionBtnDanger}`}
            onClick={(e) => { e.stopPropagation(); onDelete(String(item[config.entity.idField])); }}
            title={`Delete ${config.entity.labelSingular}`}
          >
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/>
              <path d="M10 11v6"/><path d="M14 11v6"/>
              <path d="M9 6V4h6v2"/>
            </svg>
          </button>
        </span>
      );

    default:
      return <span className={styles.truncate} title={valStr}>{valStr}</span>;
  }
}

// ─── Pagination page range ────────────────────────────────────────────────────

function buildPageRange(current: number, total: number): (number | '…')[] {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  const pages: (number | '…')[] = [1];
  if (current > 3)  pages.push('…');
  for (let p = Math.max(2, current - 1); p <= Math.min(total - 1, current + 1); p++) pages.push(p);
  if (current < total - 2) pages.push('…');
  pages.push(total);
  return pages;
}

// ─── Main component ───────────────────────────────────────────────────────────

export function EntityTable({
  items, config, loading, sort, onSortChange,
  page, pageSize, onPageChange, onPageSizeChange,
  filters, onRowClick, onEdit, onDelete,
}: EntityTableProps) {
  const idField  = config.entity.idField;
  const columns  = config.table.columns;
  const fieldMap = useMemo(
    () => new Map(config.schema.map((f) => [f.key, f])),
    [config.schema],
  );

  const totalPages = Math.ceil(items.length / pageSize) || 1;
  const start      = (page - 1) * pageSize;
  const pagedItems = items.slice(start, start + pageSize);
  const pageRange  = buildPageRange(page, totalPages);

  const handleSort = useCallback(
    (key: string) => { if (fieldMap.get(key)?.sortable) onSortChange(key); },
    [fieldMap, onSortChange],
  );

  const summaryTpl = config.table.pagination.summaryTemplate ?? '{start}–{end} of {total} items';
  const summary    = summaryTpl
    .replace('{start}', String(items.length ? start + 1 : 0))
    .replace('{end}',   String(Math.min(start + pageSize, items.length)))
    .replace('{total}', String(items.length));

  if (loading) {
    return (
      <div className={styles.root}>
        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead>
              <tr>
                {columns.map((colKey) => (
                  <th key={colKey} className={styles.th}>
                    {colKey === '__actions' ? 'Actions' : (fieldMap.get(colKey)?.label ?? colKey)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {Array.from({ length: pageSize }).map((_, i) => (
                <tr key={i} className={styles.tr}>
                  {columns.map((colKey) => (
                    <td key={colKey} className={styles.td}>
                      <span className={styles.skeleton} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className={styles.emptyState}>
        <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" className={styles.emptyIcon}>
          <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
        </svg>
        <p>{config.table.emptyStateLabel}</p>
      </div>
    );
  }

  return (
    <div className={styles.root}>
      <div className={styles.tableWrap}>
        <table className={styles.table}>
          <thead>
            <tr>
              {columns.map((colKey) => {
                if (colKey === '__actions') {
                  return (
                    <th key="__actions" className={`${styles.th} ${styles.thActions}`}>
                      Actions
                    </th>
                  );
                }
                const field  = fieldMap.get(colKey);
                const isSorted = sort.key === colKey;
                return (
                  <th
                    key={colKey}
                    className={`${styles.th} ${field?.sortable ? styles.sortable : ''}`}
                    style={{
                      width:    field?.width    ? `${field.width}px`    : undefined,
                      minWidth: field?.minWidth ? `${field.minWidth}px` : undefined,
                      maxWidth: field?.maxWidth ? `${field.maxWidth}px` : undefined,
                    }}
                    onClick={() => handleSort(colKey)}
                  >
                    {field?.label ?? colKey}
                    {field?.sortable && (
                      <span className={styles.sortIcon}>
                        {isSorted
                          ? sort.dir === 'asc' ? ' ↑' : ' ↓'
                          : ' ↕'}
                      </span>
                    )}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {pagedItems.map((item) => (
              <tr
                key={String(item[idField])}
                className={`${styles.tr} ${onRowClick ? styles.trClickable : ''}`}
                onClick={() => onRowClick?.(item)}
              >
                {columns.map((colKey) => {
                  if (colKey === '__actions') {
                    return (
                      <td key="__actions" className={styles.td} onClick={(e) => e.stopPropagation()}>
                        {renderCell(
                          { key: '__actions', label: 'Actions', dataType: 'string', tableRenderer: 'actions' },
                          item, config, onEdit, onDelete,
                        )}
                      </td>
                    );
                  }
                  const field = fieldMap.get(colKey);
                  if (!field) return <td key={colKey} className={styles.td}>–</td>;
                  return (
                    <td key={colKey} className={styles.td}>
                      {renderCell(field, item, config, onEdit, onDelete)}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Pagination bar */}
      <div className={styles.pager}>
        <div className={styles.pagerLeft}>
          <span className={styles.summary}>{summary}</span>
          {config.table.pagination.pageSizeOptions.length > 1 && (
            <select
              className={styles.pageSizeSelect}
              value={pageSize}
              onChange={(e) => { onPageSizeChange?.(Number(e.target.value)); onPageChange(1); }}
              title={config.table.pagination.pageSizeLabel ?? 'Rows per page'}
            >
              {config.table.pagination.pageSizeOptions.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          )}
        </div>

        <div className={styles.pages}>
          <button
            className={styles.pageBtn}
            disabled={page === 1}
            onClick={() => onPageChange(page - 1)}
            type="button"
            aria-label="Previous page"
          >
            ‹
          </button>
          {pageRange.map((p, i) =>
            p === '…' ? (
              <span key={`ellipsis-${i}`} className={styles.ellipsis}>…</span>
            ) : (
              <button
                key={p}
                type="button"
                className={`${styles.pageBtn} ${p === page ? styles.pageBtnActive : ''}`}
                onClick={() => onPageChange(p as number)}
              >
                {p}
              </button>
            ),
          )}
          <button
            className={styles.pageBtn}
            disabled={page === totalPages}
            onClick={() => onPageChange(page + 1)}
            type="button"
            aria-label="Next page"
          >
            ›
          </button>
        </div>
      </div>
    </div>
  );
}

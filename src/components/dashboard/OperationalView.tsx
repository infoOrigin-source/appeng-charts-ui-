import React, { useState, useMemo } from 'react';
import { Defect } from '../../types';
import { getAgingBucket } from '../../utils';
import { Badge } from '../ui/Badge';
import { UIConfig, TableColumnConfig } from '../../types/config.types';
import styles from './OperationalView.module.css';

interface Props {
  defects: Defect[];
  config: UIConfig;
  onSelectDefect: (defect: Defect) => void;
  onEditDefect: (defect: Defect) => void;
  onDeleteDefect: (id: string) => void;
}

// ─── Cell renderer dispatcher ─────────────────────────────────────────────────
function renderCell(
  col: TableColumnConfig,
  defect: Defect,
  colorMaps: UIConfig['colorMaps'],
  onEdit: (d: Defect) => void,
  onDelete: (id: string) => void,
  cellStyles: Record<string, string>,
): React.ReactNode {
  const val = (defect as any)[col.key];

  switch (col.renderer) {
    case 'mono':
      return <td key={col.key} className={`${cellStyles.td} ${cellStyles.tdId}`}>{val}</td>;

    case 'bold-truncate':
      return (
        <td key={col.key} className={`${cellStyles.td} ${cellStyles.tdTitle}`}>
          <span className={cellStyles.titleText} title={val}>{val}</span>
        </td>
      );

    case 'truncate':
      return (
        <td key={col.key} className={`${cellStyles.td} ${cellStyles.tdAssignee}`} title={val}>
          <span className={cellStyles.assignee}>{val}</span>
        </td>
      );

    case 'status-badge': {
      const entry = colorMaps.status[val as string] ?? {};
      return (
        <td key={col.key} className={cellStyles.td}>
          <Badge variant="status" style={{ color: entry.color, background: entry.bg }}>{val}</Badge>
        </td>
      );
    }

    case 'severity-badge': {
      const entry = colorMaps.severity[val as string] ?? {};
      return (
        <td key={col.key} className={cellStyles.td}>
          <Badge variant="severity" style={{ color: entry.color, background: entry.bg }}>{val}</Badge>
        </td>
      );
    }

    case 'env-pill':
      return (
        <td key={col.key} className={`${cellStyles.td} ${cellStyles.tdEnv}`} title={val}>
          <span className={cellStyles.env}>{val}</span>
        </td>
      );

    case 'aging-badge': {
      const bucket = getAgingBucket(defect.agingDays);
      return (
        <td key={col.key} className={cellStyles.td}>
          <Badge variant="aging">{bucket.label}</Badge>
        </td>
      );
    }

    case 'actions':
      return (
        <td key={col.key} className={`${cellStyles.td} ${cellStyles.tdActions}`} onClick={(e) => e.stopPropagation()}>
          {(col.actions ?? []).map((action) =>
            action.id === 'edit' ? (
              <button key="edit" className={cellStyles.actionBtn} title={action.label} onClick={() => onEdit(defect)}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                  <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
                  <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
                </svg>
              </button>
            ) : (
              <button key="delete" className={`${cellStyles.actionBtn} ${cellStyles.actionBtnDanger}`} title={action.label} onClick={() => onDelete(defect.id)}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                  <polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/>
                  <path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/>
                </svg>
              </button>
            )
          )}
        </td>
      );

    default:
      return <td key={col.key} className={cellStyles.td}>{String(val ?? '')}</td>;
  }
}

// ─── Smart page range with ellipsis ──────────────────────────────────────────
function buildPageRange(current: number, total: number): (number | -1)[] {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  const delta = 2;
  const range: number[] = [];
  for (let i = Math.max(2, current - delta); i <= Math.min(total - 1, current + delta); i++) range.push(i);
  const pages: (number | -1)[] = [1];
  if (range[0] > 2) pages.push(-1);
  pages.push(...range);
  if (range[range.length - 1] < total - 1) pages.push(-1);
  pages.push(total);
  return pages;
}

export function OperationalView({ defects, config, onSelectDefect, onEditDefect, onDeleteDefect }: Props) {
  const { columns, defaultSortKey, defaultSortDir, pagination, emptyStateLabel, clickRowLabel } = config.table;
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(pagination.defaultPageSize);
  const [sortKey, setSortKey] = useState<string>(defaultSortKey);
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>(defaultSortDir);

  const total = defects.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const safePage = Math.min(page, totalPages);

  const sortedDefects = useMemo(() => {
    return [...defects].sort((a, b) => {
      const av = (a as any)[sortKey] ?? '';
      const bv = (b as any)[sortKey] ?? '';
      const cmp = av < bv ? -1 : av > bv ? 1 : 0;
      return sortDir === 'asc' ? cmp : -cmp;
    });
  }, [defects, sortKey, sortDir]);

  const pageDefects = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return sortedDefects.slice(start, start + pageSize);
  }, [sortedDefects, safePage, pageSize]);

  const handleSort = (key: string) => {
    if (sortKey === key) setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    else { setSortKey(key); setSortDir('asc'); }
    setPage(1);
  };

  const SortIcon = ({ col }: { col: string }) => {
    if (sortKey !== col) return <span className={styles.sortNeutral}>↕</span>;
    return <span className={styles.sortActive}>{sortDir === 'asc' ? '↑' : '↓'}</span>;
  };

  // Pagination summary from config template
  const startRow = total === 0 ? 0 : (safePage - 1) * pageSize + 1;
  const endRow = Math.min(safePage * pageSize, total);
  const summaryText = total === 0
    ? 'No results'
    : pagination.summaryTemplate
        .replace('{start}', String(startRow))
        .replace('{end}', String(endRow))
        .replace('{total}', String(total));

  const pageRange = buildPageRange(safePage, totalPages);

  return (
    <div className={styles.root}>
      <div className={styles.tableWrapper}>
        <table className={styles.table}>
          <thead>
            <tr>
              {columns.map((col) => (
                <th
                  key={col.key}
                  className={`${styles.th} ${col.key === 'id' ? styles.thId : ''} ${col.key === 'title' ? styles.thTitle : ''} ${col.key === '__actions' ? styles.thActions : ''}`}
                  style={{ width: col.width, minWidth: col.minWidth, maxWidth: col.maxWidth }}
                  onClick={col.sortable ? () => handleSort(col.key) : undefined}
                >
                  {col.label}{col.sortable && <SortIcon col={col.key} />}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {pageDefects.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className={styles.empty}>
                  <div className={styles.emptyContent}>
                    <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#cbd5e1" strokeWidth="1.5">
                      <circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/>
                    </svg>
                    <p>{emptyStateLabel}</p>
                  </div>
                </td>
              </tr>
            ) : (
              pageDefects.map((d) => (
                <tr key={d.id} className={styles.tr} onClick={() => onSelectDefect(d)} title={clickRowLabel}>
                  {columns.map((col) => renderCell(col, d, config.colorMaps, onEditDefect, onDeleteDefect, styles))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      <div className={styles.pagination}>
        <div className={styles.paginationInfo}>
          <span className={styles.paginationText}>{summaryText}</span>
          <div className={styles.pageSizeSelect}>
            <label className={styles.pageSizeLabel}>{pagination.pageSizeLabel}</label>
            <select
              className={styles.pageSizeDropdown}
              value={pageSize}
              onChange={(e) => { setPageSize(Number(e.target.value)); setPage(1); }}>
              {pagination.pageSizeOptions.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>
        </div>
        <div className={styles.pageNav}>
          <button className={styles.pageBtn} disabled={safePage <= 1} onClick={() => setPage(1)}>«</button>
          <button className={styles.pageBtn} disabled={safePage <= 1} onClick={() => setPage((p) => p - 1)}>‹</button>
          {pageRange.map((pg, i) =>
            pg === -1 ? (
              <span key={`ellipsis-${i}`} className={styles.pageEllipsis}>…</span>
            ) : (
              <button
                key={pg}
                className={`${styles.pageBtn} ${pg === safePage ? styles.pageBtnActive : ''}`}
                onClick={() => setPage(pg)}>
                {pg}
              </button>
            )
          )}
          <button className={styles.pageBtn} disabled={safePage >= totalPages} onClick={() => setPage((p) => p + 1)}>›</button>
          <button className={styles.pageBtn} disabled={safePage >= totalPages} onClick={() => setPage(totalPages)}>»</button>
        </div>
      </div>
    </div>
  );
}

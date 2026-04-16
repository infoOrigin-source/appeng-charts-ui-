import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import type {
  EntityScreenConfig,
  FilterState,
  SchemaField,
  OptionItem,
} from '../../types/entity-screen.types';
import styles from './EntityFilters.module.css';

// ─── Props ────────────────────────────────────────────────────────────────────

interface EntityFiltersProps {
  items:          Record<string, any>[];
  config:         EntityScreenConfig;
  filters:        FilterState;
  onFilterChange: (key: string, values: string[]) => void;
  onReset:        () => void;
}

// ─── Single filter dropdown ───────────────────────────────────────────────────

interface FilterDropdownProps {
  field:    SchemaField;
  options:  OptionItem[];
  selected: string[];
  onToggle: (value: string) => void;
  counts?:  Record<string, number>;
}

function FilterDropdown({ field, options, selected, onToggle, counts }: FilterDropdownProps) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [open]);

  const selCount = selected.length;

  return (
    <div className={styles.dropdown} ref={ref}>
      <button
        type="button"
        className={`${styles.trigger} ${selCount > 0 ? styles.triggerActive : ''} ${open ? styles.triggerOpen : ''}`}
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="listbox"
        aria-expanded={open}
      >
        <span className={styles.triggerLabel}>{field.label}</span>
        {selCount > 0 && <span className={styles.triggerBadge}>{selCount}</span>}
        <svg
          className={`${styles.chevron} ${open ? styles.chevronOpen : ''}`}
          width="10" height="10" viewBox="0 0 10 10" fill="none"
          aria-hidden="true"
        >
          <path d="M2 3.5L5 6.5L8 3.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
      </button>

      {open && (
        <div className={styles.menu} role="listbox" aria-multiselectable="true">
          {options.map((opt) => {
            const checked = selected.includes(opt.value);
            const count   = counts?.[opt.value];
            return (
              <label
                key={opt.value}
                className={`${styles.option} ${checked ? styles.optionChecked : ''}`}
              >
                <span className={`${styles.checkboxBox} ${checked ? styles.checkboxChecked : ''}`}>
                  {checked && (
                    <svg width="9" height="9" viewBox="0 0 9 9" fill="none" aria-hidden="true">
                      <path d="M1.5 4.5L3.5 6.5L7.5 2.5" stroke="#fff" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                  )}
                </span>
                <input
                  type="checkbox"
                  className={styles.checkboxNative}
                  checked={checked}
                  onChange={() => onToggle(opt.value)}
                />
                <span className={styles.optionLabel}>{opt.label}</span>
                {count !== undefined && (
                  <span className={styles.optionCount}>{count}</span>
                )}
              </label>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────

export function EntityFilters({
  items, config, filters, onFilterChange, onReset,
}: EntityFiltersProps) {
  const fieldMap = useMemo(
    () => new Map(config.schema.map((f) => [f.key, f])),
    [config.schema],
  );

  const handleToggle = useCallback(
    (filterKey: string, value: string) => {
      const current = filters[filterKey] ?? [];
      const next    = current.includes(value)
        ? current.filter((v) => v !== value)
        : [...current, value];
      onFilterChange(filterKey, next);
    },
    [filters, onFilterChange],
  );

  // Compute item counts per field value (used for multi-select options)
  const countsCache = useMemo(() => {
    const cache: Record<string, Record<string, number>> = {};
    for (const filterKey of config.filters.groups) {
      const field = fieldMap.get(filterKey);
      if (!field) continue;
      const itemKey = field.filterDynamicFrom ?? filterKey;
      const counts: Record<string, number> = {};
      for (const item of items) {
        const v = String(item[itemKey] ?? '');
        if (v) counts[v] = (counts[v] ?? 0) + 1;
      }
      cache[filterKey] = counts;
    }
    return cache;
  }, [items, config.filters.groups, fieldMap]);

  const activeCount = Object.values(filters).reduce((s, v) => s + v.length, 0);
  const resetLabel  = (config.filters.resetLabel ?? 'Clear {count}').replace(
    '{count}', String(activeCount),
  );

  return (
    <div className={styles.panel}>
      <div className={styles.header}>
        <span className={styles.headerTitle}>Filters</span>
        {activeCount > 0 && (
          <button type="button" className={styles.resetBtn} onClick={onReset}>
            {resetLabel}
          </button>
        )}
      </div>

      <div className={styles.groups}>
        {config.filters.groups.map((filterKey) => {
          const field = fieldMap.get(filterKey);
          if (!field || !field.filterable) return null;

          let options: OptionItem[] = [];

          if (field.filterType === 'multi-select' && field.filterOptionsKey) {
            options = config.options[field.filterOptionsKey] ?? [];
          } else if (field.filterType === 'multi-select-dynamic') {
            const counts = countsCache[filterKey] ?? {};
            options = Object.entries(counts)
              .sort((a, b) => b[1] - a[1])
              .map(([val]) => ({ value: val, label: val }));
          } else if (field.filterType === 'range-bucket' && field.buckets) {
            options = field.buckets.map((b) => ({ value: b.value, label: b.label }));
          }

          if (options.length === 0) return null;

          return (
            <FilterDropdown
              key={filterKey}
              field={field}
              options={options}
              selected={filters[filterKey] ?? []}
              onToggle={(val) => handleToggle(filterKey, val)}
              counts={
                field.filterType !== 'range-bucket' ? countsCache[filterKey] : undefined
              }
            />
          );
        })}
      </div>
    </div>
  );
}

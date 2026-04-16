import React, { useMemo } from 'react';
import { Defect, DefectFilters as DefectFiltersType } from '../../types';
import { Dropdown } from '../ui/Dropdown';
import { countActiveFilters } from '../../utils';
import { EMPTY_FILTERS } from '../../types';
import { UIConfig } from '../../types/config.types';
import styles from './DefectFilters.module.css';

interface Props {
  defects: Defect[];
  filters: DefectFiltersType;
  config: UIConfig;
  onFilterChange: (f: DefectFiltersType) => void;
}

export function DefectFilters({ defects, filters, config, onFilterChange }: Props) {
  const activeCount = countActiveFilters(filters);

  // Build per-option counts for static option keys
  const optionCounts = useMemo(() => {
    const result: Record<string, Record<string, number>> = {};
    config.filters
      .filter((f) => f.optionsKey && config.options[f.optionsKey])
      .forEach((f) => {
        const fieldKey = f.key as keyof Defect;
        result[f.key] = Object.fromEntries(
          (config.options[f.optionsKey!] ?? []).map((o) => [
            o.value,
            defects.filter((d) => (d as any)[fieldKey] === o.value).length,
          ])
        );
      });
    return result;
  }, [defects, config]);

  // Build dynamic options for assignee/createdBy style dynamic filters
  const dynamicOptions = useMemo(() => {
    const result: Record<string, { value: string; label: string; count: number }[]> = {};
    config.filters
      .filter((f) => f.type === 'multi-dropdown-dynamic' && f.dynamicField)
      .forEach((f) => {
        const field = f.dynamicField as keyof Defect;
        const unique = Array.from(new Set(defects.map((d) => String((d as any)[field]))));
        result[f.key] = unique.map((v) => ({
          value: v,
          label: v,
          count: defects.filter((d) => (d as any)[field] === v).length,
        }));
      });
    return result;
  }, [defects, config]);

  const toggle = (key: keyof DefectFiltersType, val: string) => {
    const current = (filters[key] as string[]) ?? [];
    onFilterChange({
      ...filters,
      [key]: current.includes(val) ? current.filter((v) => v !== val) : [...current, val],
    });
  };

  const resetLabel = config.filterResetLabel.replace('{count}', String(activeCount));

  return (
    <div className={styles.root}>
      <div className={styles.filterBar}>
        {config.filters.map((f) => {
          const currentSelected = ((filters as any)[f.key] as string[]) ?? [];
          let options: { value: string; label: string; count?: number }[];
          if (f.type === 'multi-dropdown-dynamic') {
            options = dynamicOptions[f.key] ?? [];
          } else {
            const staticOpts = (config.options[f.optionsKey!] ?? []) as { value: string; label: string }[];
            const counts = optionCounts[f.key] ?? {};
            options = staticOpts.map((o) => ({ ...o, count: counts[o.value] ?? 0 }));
          }
          return (
            <Dropdown
              key={f.key}
              label={f.label}
              options={options}
              selected={currentSelected}
              onToggle={(v) => toggle(f.key as keyof DefectFiltersType, v)}
            />
          );
        })}

        {activeCount > 0 && (
          <button className={styles.resetBtn} onClick={() => onFilterChange(EMPTY_FILTERS)}>
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
              <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
            </svg>
            {resetLabel}
          </button>
        )}
      </div>
    </div>
  );
}



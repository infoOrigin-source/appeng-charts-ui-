import type {
  EntityScreenConfig,
  FilterState,
  SortState,
  SchemaField,
  BucketDef,
} from '../types/entity-screen.types';

// ─── Filtering ────────────────────────────────────────────────────────────────

/**
 * Filter an array of generic entity items using the active FilterState and
 * the schema definitions from EntityScreenConfig.
 */
export function filterItems<T extends Record<string, any>>(
  items: T[],
  filters: FilterState,
  config: EntityScreenConfig,
): T[] {
  const activeKeys = Object.keys(filters).filter((k) => filters[k].length > 0);
  if (activeKeys.length === 0) return items;

  // Build a lookup of schema fields by key for O(1) access
  const fieldMap = new Map<string, SchemaField>(config.schema.map((f) => [f.key, f]));

  return items.filter((item) =>
    activeKeys.every((filterKey) => {
      const values  = filters[filterKey];
      const field   = fieldMap.get(filterKey);
      if (!field || values.length === 0) return true;

      if (field.filterType === 'range-bucket') {
        // Numeric range filter — uses rangeKey (defaults to filterKey)
        const numVal = Number(item[field.rangeKey ?? filterKey] ?? 0);
        return values.some((bucketValue) => {
          const bucket = (field.buckets ?? []).find((b: BucketDef) => b.value === bucketValue);
          if (!bucket) return false;
          const min = bucket.min ?? 0;
          const max = bucket.max ?? Number.MAX_SAFE_INTEGER;
          return numVal >= min && numVal <= max;
        });
      }

      if (field.filterType === 'multi-select' || field.filterType === 'multi-select-dynamic') {
        // The dynamicFrom may differ from the filter key (e.g. filterKey="assignee", dynamicFrom="assignee")
        const itemKey = field.filterDynamicFrom ?? filterKey;
        const itemVal = String(item[itemKey] ?? '');
        return values.includes(itemVal);
      }

      // Fallback: plain string match
      return values.includes(String(item[filterKey] ?? ''));
    }),
  );
}

// ─── Sorting ──────────────────────────────────────────────────────────────────

export function sortItems<T extends Record<string, any>>(
  items: T[],
  sort: SortState,
): T[] {
  if (!sort.key) return items;
  const { key, dir } = sort;
  return [...items].sort((a, b) => {
    const av = a[key];
    const bv = b[key];
    if (av === bv) return 0;
    if (av === undefined || av === null) return 1;
    if (bv === undefined || bv === null) return -1;
    const cmp =
      typeof av === 'number' && typeof bv === 'number'
        ? av - bv
        : String(av).localeCompare(String(bv), undefined, { numeric: true, sensitivity: 'base' });
    return dir === 'asc' ? cmp : -cmp;
  });
}

// ─── Filter metadata ──────────────────────────────────────────────────────────

/** Total number of active filter selections across all groups. */
export function countActiveFilters(filters: FilterState): number {
  return Object.values(filters).reduce((sum, vals) => sum + vals.length, 0);
}

/** Human-readable summary string for the command bar. */
export function buildFilterSummary(
  filters: FilterState,
  config: EntityScreenConfig,
): string {
  const fieldMap = new Map(config.schema.map((f) => [f.key, f]));
  const parts: string[] = [];

  for (const [key, vals] of Object.entries(filters)) {
    if (vals.length === 0) continue;
    const label = fieldMap.get(key)?.label ?? key;
    parts.push(`${label}: ${vals.join(', ')}`);
  }
  return parts.join(' · ');
}

// ─── Chart aggregation ────────────────────────────────────────────────────────

export interface AggregateEntry {
  name:   string;
  value:  number;
  color?: string;
}

/**
 * Count items by a field value (for pie/bar charts).
 * Optionally looks up colorMaps[fieldKey][name].color for per-segment colours.
 */
export function aggregateByField<T extends Record<string, any>>(
  items: T[],
  fieldKey: string,
  colorMap?: Record<string, { color: string; bg: string }>,
): AggregateEntry[] {
  const counts = new Map<string, number>();
  for (const item of items) {
    const val = String(item[fieldKey] ?? '(none)');
    counts.set(val, (counts.get(val) ?? 0) + 1);
  }
  return Array.from(counts.entries())
    .map(([name, value]) => ({
      name,
      value,
      color: colorMap?.[name]?.color,
    }))
    .sort((a, b) => b.value - a.value);
}

/**
 * Aggregate by range buckets (for aging / numeric range charts).
 * Uses the BucketDef array from the schema field.
 */
export function aggregateByBuckets<T extends Record<string, any>>(
  items: T[],
  rangeKey: string,
  buckets: BucketDef[],
): AggregateEntry[] {
  const counts = new Map<string, number>(buckets.map((b) => [b.label, 0]));

  for (const item of items) {
    const num = Number(item[rangeKey] ?? 0);
    for (const bucket of buckets) {
      const min = bucket.min ?? 0;
      const max = bucket.max ?? Number.MAX_SAFE_INTEGER;
      if (num >= min && num <= max) {
        counts.set(bucket.label, (counts.get(bucket.label) ?? 0) + 1);
        break;
      }
    }
  }
  return buckets.map((b) => ({ name: b.label, value: counts.get(b.label) ?? 0 }));
}

// ─── ID generation ────────────────────────────────────────────────────────────

/** Generate a random entity ID in the format "PREFIX-NNNN", e.g. "TASK-4523". */
export function generateEntityId(labelSingular: string): string {
  const prefix = labelSingular.toUpperCase().slice(0, 6).replace(/\s+/g, '');
  return `${prefix}-${Math.floor(1000 + Math.random() * 9000)}`;
}

// ─── Date formatting ──────────────────────────────────────────────────────────

export function formatDate(iso: string): string {
  if (!iso) return '–';
  try {
    return new Date(iso).toLocaleDateString(undefined, {
      year: 'numeric', month: 'short', day: 'numeric',
    });
  } catch {
    return iso;
  }
}

// ─── Chart data helpers ───────────────────────────────────────────────────────

function getTimePeriod(isoDate: string, granularity: 'day' | 'week' | 'month'): string {
  if (!isoDate) return '';
  try {
    const d = new Date(isoDate);
    if (isNaN(d.getTime())) return '';

    if (granularity === 'month') {
      return d.toLocaleDateString('en-US', { year: 'numeric', month: 'short' });
    }
    if (granularity === 'week') {
      const day = d.getDay();
      const diff = d.getDate() - day + (day === 0 ? -6 : 1);
      const monday = new Date(d);
      monday.setDate(diff);
      return monday.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    }
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  } catch {
    return '';
  }
}

export function groupByTime(
  items: Record<string, any>[],
  dateField: string,
  granularity: 'day' | 'week' | 'month' = 'month',
): { period: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const item of items) {
    const period = getTimePeriod(String(item[dateField] ?? ''), granularity);
    if (!period) continue;
    counts.set(period, (counts.get(period) ?? 0) + 1);
  }
  return Array.from(counts.entries())
    .map(([period, count]) => ({ period, count }))
    .sort((a, b) => new Date(a.period).getTime() - new Date(b.period).getTime());
}

export function buildStackedAreaData(
  items: Record<string, any>[],
  dateField: string,
  stackByField: string,
  granularity: 'day' | 'week' | 'month' = 'month',
): { period: string; [key: string]: number | string }[] {
  const stackValues = Array.from(new Set(items.map((i) => String(i[stackByField] ?? '(none)'))));
  const map = new Map<string, Map<string, number>>();

  for (const item of items) {
    const period = getTimePeriod(String(item[dateField] ?? ''), granularity);
    if (!period) continue;
    const sv = String(item[stackByField] ?? '(none)');
    if (!map.has(period)) map.set(period, new Map());
    const periodMap = map.get(period)!;
    periodMap.set(sv, (periodMap.get(sv) ?? 0) + 1);
  }

  return Array.from(map.entries())
    .map(([period, svMap]) => {
      const row: { period: string; [key: string]: number | string } = { period };
      for (const sv of stackValues) row[sv] = svMap.get(sv) ?? 0;
      return row;
    })
    .sort((a, b) => new Date(a.period as string).getTime() - new Date(b.period as string).getTime());
}

export function buildHistogramBins(
  items: Record<string, any>[],
  field: string,
  binCount: number = 8,
): { range: string; count: number }[] {
  const values = items
    .map((i) => Number(i[field]))
    .filter((v) => !isNaN(v) && v > 0);

  if (values.length === 0) return [];

  const min = Math.min(...values);
  const max = Math.max(...values);
  if (min === max) return [{ range: String(min), count: values.length }];

  const binSize = (max - min) / binCount;

  const fmt = (n: number): string => {
    if (n >= 1000) return `${(n / 1000).toFixed(0)}k`;
    return String(Math.round(n));
  };

  const bins: { range: string; count: number }[] = Array.from({ length: binCount }, (_, i) => ({
    range: `${fmt(min + i * binSize)}-${fmt(min + (i + 1) * binSize)}`,
    count: 0,
  }));

  for (const v of values) {
    const idx = Math.min(Math.floor((v - min) / binSize), binCount - 1);
    bins[idx].count++;
  }
  return bins;
}

export interface HeatmapMatrix {
  rows: string[];
  cols: string[];
  cells: { row: string; col: string; value: number }[];
  max: number;
}

export function buildHeatmapMatrix(
  items: Record<string, any>[],
  rowField: string,
  colField: string,
): HeatmapMatrix {
  const rowSet = new Set<string>();
  const colSet = new Set<string>();
  const countMap = new Map<string, number>();

  for (const item of items) {
    const row = String(item[rowField] ?? '(none)');
    const col = String(item[colField] ?? '(none)');
    rowSet.add(row);
    colSet.add(col);
    const key = `${row}||${col}`;
    countMap.set(key, (countMap.get(key) ?? 0) + 1);
  }

  const rows = Array.from(rowSet);
  const cols = Array.from(colSet);
  const cells = rows.flatMap((row) =>
    cols.map((col) => ({ row, col, value: countMap.get(`${row}||${col}`) ?? 0 })),
  );
  const max = cells.reduce((m, c) => Math.max(m, c.value), 0);

  return { rows, cols, cells, max };
}

export function computeKpi(
  items: Record<string, any>[],
  aggregation: 'count' | 'sum' | 'avg' = 'count',
  field?: string,
): number {
  if (aggregation === 'count') return items.length;
  if (!field) return items.length;

  const values = items.map((i) => Number(i[field] ?? 0)).filter((v) => !isNaN(v));
  if (values.length === 0) return 0;

  if (aggregation === 'sum') return values.reduce((s, v) => s + v, 0);
  if (aggregation === 'avg') return values.reduce((s, v) => s + v, 0) / values.length;
  return 0;
}

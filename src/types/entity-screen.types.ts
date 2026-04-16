// ─── Primitive enumerations ───────────────────────────────────────────────────

export type DataType =
  | 'string' | 'number' | 'date' | 'enum' | 'text' | 'boolean' | 'computed' | 'array';

export type FilterType =
  | 'multi-select'           // static options from config.options[filterOptionsKey]
  | 'multi-select-dynamic'   // unique values built live from items[filterDynamicFrom]
  | 'range-bucket';          // numeric ranges via rangeKey + buckets[]

export type FormFieldType = 'text' | 'textarea' | 'select' | 'date' | 'number';

export type TableRenderer =
  | 'mono'           // fixed-width font (IDs)
  | 'bold-truncate'  // bold + ellipsis
  | 'truncate'       // ellipsis
  | 'status-badge'   // looks up colorMaps.status
  | 'severity-badge' // looks up colorMaps.severity
  | 'env-pill'       // environment accent pill
  | 'aging-badge'    // calls getAgingBucket()
  | 'date'           // locale date string
  | 'number'         // numeric
  | 'generic-badge'  // looks up colorMaps[col.key] — for any enum field
  | 'actions';       // edit / delete action buttons

export type ChartType =
  | 'pie'
  | 'bar'
  | 'horizontal-bar'
  | 'donut'
  | 'line'
  | 'stacked-area'
  | 'histogram'
  | 'heatmap'
  | 'chart-table'
  | 'kpi-card';

// ─── Value objects ────────────────────────────────────────────────────────────

export interface OptionItem { value: string; label: string; }
export interface ColorEntry { color: string; bg: string; }
export interface BucketDef  { value: string; label: string; min?: number; max?: number; }

// ─── Schema field ─────────────────────────────────────────────────────────────
// Single source of truth: controls table columns, filter panel, and form fields.

export interface SchemaField {
  key:       string;
  label:     string;
  dataType:  DataType;

  // ── Table ──────────────────────────────────────────────────────────────────
  inTable?:       boolean;
  sortable?:      boolean;
  tableRenderer?: TableRenderer;
  width?:         number;
  minWidth?:      number;
  maxWidth?:      number;

  // ── Filter ─────────────────────────────────────────────────────────────────
  filterable?:        boolean;
  filterType?:        FilterType;
  filterOptionsKey?:  string;   // key into config.options
  filterDynamicFrom?: string;   // item field to derive dynamic options
  filterIcon?:        string;   // icon name hint
  rangeKey?:          string;   // numeric field for range-bucket, defaults to key
  buckets?:           BucketDef[];

  // ── Form ───────────────────────────────────────────────────────────────────
  inForm?:            boolean;
  formType?:          FormFieldType;
  required?:          boolean;
  placeholder?:       string;
  maxLength?:         number;
  rows?:              number;
  optionsKey?:        string;   // key into config.options
  defaultValue?:      string;
  colSpan?:           1 | 2;
  autoFocusOnCreate?: boolean;
  aiClassifyTrigger?: boolean;
}

// ─── API ─────────────────────────────────────────────────────────────────────

export interface ApiEndpoints {
  list:   string;  // e.g. "GET /defects"
  create: string;  // e.g. "POST /defects"
  update: string;  // e.g. "PUT /defects/:id"
  delete: string;  // e.g. "DELETE /defects/:id"
}

// ─── Entity metadata ──────────────────────────────────────────────────────────

export interface EntityMeta {
  key:            string;
  label:          string;
  labelSingular:  string;
  labelPlural:    string;
  description?:   string;
  icon?:          string;
  idField:        string;
  defaultSortKey?: string;
  defaultSortDir?: 'asc' | 'desc';
  eventsField?:   string;
}

// ─── Table config ─────────────────────────────────────────────────────────────

export interface TableConfig {
  columns:         string[];   // schema field keys + "__actions"
  emptyStateLabel: string;
  clickRowLabel?:  string;
  pagination: {
    defaultPageSize:  number;
    pageSizeOptions:  number[];
    pageSizeLabel?:   string;
    summaryTemplate?: string;  // "{start}–{end} of {total} items"
  };
}

// ─── Filters config ───────────────────────────────────────────────────────────

export interface FiltersConfig {
  groups:      string[];  // schema field keys
  resetLabel?: string;
}

// ─── Form config ─────────────────────────────────────────────────────────────

export interface FormAiConfig {
  enabled:       boolean;
  triggerField:  string;
  buttonLabel:   string;
  loadingLabel:  string;
  successToast:  string;
  errorToast:    string;
}

export interface FormConfig {
  fields:       string[];  // schema field keys
  createTitle:  string;
  editTitle:    string;
  ai?:          FormAiConfig;
  actions?: {
    cancel?: { label: string };
    save?:   { label: string };
    create?: { label: string };
  };
}

// ─── Timeline config ──────────────────────────────────────────────────────────

export interface TimelineStage {
  id:       string;
  label:    string;
  statuses: string[];
}

export interface TimelineDetailField {
  key:     string;
  label:   string;
  format?: string;
}

export interface TimelineConfig {
  stateField:    string;
  eventsField?:  string;
  stages:        TimelineStage[];
  detailFields:  TimelineDetailField[];
  stagesLabel?:  string;
  eventsLabel?:  string;
  detailsLabel?: string;
}

// ─── Charts config ────────────────────────────────────────────────────────────

export interface ChartCard {
  id:           string;
  title:        string;
  type:         ChartType;
  dataKey:      string;   // schema field key (or "agingBuckets" for range-bucket)
  filterKey?:   string;   // filter group to toggle on click
  minWidth?:    number;
  maxWidth?:    number;
  maxRows?:     number;   // horizontal-bar truncation
  colors?:      string[];
  colorScheme?: string;

  // ── KPI card ────────────────────────────────────────────────────────────
  kpi?: {
    field?:        string;
    aggregation:   'count' | 'sum' | 'avg';
    icon?:         string;
    colorTheme?:   string;
    format?:       'number' | 'percent' | 'duration';
    subtitle?:     string;
  };

  // ── Time-series (line, stacked-area) ────────────────────────────────────
  timeField?:       string;                    // date field for x-axis
  timeGranularity?: 'day' | 'week' | 'month';

  // ── Stacked-area ────────────────────────────────────────────────────────
  stackByField?:    string;                    // field whose enum values become stacks

  // ── Histogram ────────────────────────────────────────────────────────────
  histogramField?:  string;                    // numeric field to bin
  histogramBins?:   number;

  // ── Heatmap ───────────────────────────────────────────────────────────────
  heatmapRowField?: string;
  heatmapColField?: string;

  // ── Chart-table ───────────────────────────────────────────────────────────
  tableFields?:     string[];                  // columns to show
  tableMaxRows?:    number;

  // ── Donut center label ────────────────────────────────────────────────────
  centerLabel?:     string;                    // override center text (default: total)

  // ── Display flags ─────────────────────────────────────────────────────────
  showGrid?:        boolean;
  showLegend?:      boolean;
}

export interface ChartsConfig {
  scrollStep?: number;
  cards:       ChartCard[];
}

// ─── Header / command bar ─────────────────────────────────────────────────────

export interface HeaderConfig {
  sticky?:   boolean;
  statsBar?: { visible: boolean; label: string };
}

export interface CommandBarTool {
  id:          string;
  label:       string;
  defaultOn:   boolean;
  showBadge?:  boolean;
}

export interface CommandBarConfig {
  tools:     CommandBarTool[];
  addLabel?: string;
}

// ─── Root entity screen config ────────────────────────────────────────────────

export interface EntityScreenConfig {
  entity:       EntityMeta;
  api:          { endpoints: ApiEndpoints; mockDelayMs?: number };
  app:          { title: string; subtitle?: string };
  header?:      HeaderConfig;
  commandBar?:  CommandBarConfig;
  schema:       SchemaField[];
  table:        TableConfig;
  filters:      FiltersConfig;
  form:         FormConfig;
  charts?:      ChartsConfig;
  timeline?:    TimelineConfig;
  options:      Record<string, OptionItem[]>;
  colorMaps?:   Record<string, Record<string, ColorEntry>>;
}

// ─── Runtime state types ──────────────────────────────────────────────────────

export type FilterState = Record<string, string[]>;
export interface SortState { key: string; dir: 'asc' | 'desc'; }

export interface UseEntityResult<T> {
  items:    T[];
  loading:  boolean;
  mutating: boolean;    // true while any create/update/remove is in flight
  error:    string | null;
  create:   (item: Partial<T>) => Promise<void>;
  update:   (id: string, item: Partial<T>) => Promise<void>;
  remove:   (id: string) => Promise<void>;
  refetch:  () => void; // re-trigger the initial load
}

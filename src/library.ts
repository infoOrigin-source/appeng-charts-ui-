/**
 * studio-ui — Library entry point
 *
 * Every public symbol is re-exported from here.
 * Consumers import from 'studio-ui' (or the local package name).
 *
 * Also remember to import the stylesheet:
 *   import 'studio-ui/dist/index.css';
 */

// ─── UI Primitives ────────────────────────────────────────────────────────────
export { Button }          from './components/ui/Button';
export type { ButtonVariant, ButtonSize } from './components/ui/Button';

export { Badge }           from './components/ui/Badge';
export type { BadgeVariant } from './components/ui/Badge';

export { Modal }           from './components/ui/Modal';
export { Drawer }          from './components/ui/Drawer';
export { Dropdown }        from './components/ui/Dropdown';
export { SelectField }     from './components/ui/SelectField';
export { Skeleton, TableSkeleton } from './components/ui/Skeleton';
export { Toaster }         from './components/ui/Toast';

// ─── Toast context + hook ─────────────────────────────────────────────────────
export { ToastProvider, useToast } from './hooks/useToast';
export type { ToastVariant, ToastMessage } from './types/index';

// ─── Error boundary ───────────────────────────────────────────────────────────
export { default as ErrorBoundary } from './components/ErrorBoundary';

// ─── Entity screen (config-driven) ───────────────────────────────────────────
export { EntityScreen }          from './components/entity-screen/EntityScreen';
export { EntityTable }           from './components/entity-screen/EntityTable';
export { EntityFilters }         from './components/entity-screen/EntityFilters';
export { EntityFormModal }       from './components/entity-screen/EntityFormModal';
export { EntityCharts }          from './components/entity-screen/EntityCharts';
export { EntityTimelineDrawer }  from './components/entity-screen/EntityTimelineDrawer';

// ─── Hooks ────────────────────────────────────────────────────────────────────
export { useEntity }       from './hooks/useEntity';

// ─── API layer ────────────────────────────────────────────────────────────────
// createEntityApi: build a typed CRUD client from endpoint strings.
// studioApiClient: the underlying Axios instance — set baseURL here.
export { createEntityApi } from './api/entity.api';
export type { EntityApi }  from './api/entity.api';
export { default as studioApiClient } from './api/api.client';



// ─── Types — Entity screen ────────────────────────────────────────────────────
export type {
  // Config shape
  EntityScreenConfig,
  EntityMeta,
  ApiEndpoints,

  // Schema / field definitions
  SchemaField,
  DataType,
  FilterType,
  FormFieldType,
  TableRenderer,
  ChartType,

  // Value objects
  OptionItem,
  ColorEntry,
  BucketDef,

  // Runtime state
  FilterState,
  SortState,

  // Hook return
  UseEntityResult,

  // Timeline
  TimelineConfig,
  TimelineStage,
  TimelineDetailField,
} from './types/entity-screen.types';

// ─── Types — Config ───────────────────────────────────────────────────────────
export type {
  UIConfig,
  TableColumnConfig,
  FilterGroupConfig,
  FormFieldConfig,
  TimelineStageConfig,
  ChartCardConfig,
} from './types/config.types';

// ─── Utils — Generic entity helpers ──────────────────────────────────────────
export {
  filterItems,
  sortItems,
  countActiveFilters,
  buildFilterSummary,
  generateEntityId,
  formatDate,
  aggregateByField,
  aggregateByBuckets,
  groupByTime,
  buildStackedAreaData,
  buildHistogramBins,
  buildHeatmapMatrix,
  computeKpi,
} from './utils/entity.utils';
export type { AggregateEntry, HeatmapMatrix } from './utils/entity.utils';

// ─── Utils — General helpers ──────────────────────────────────────────────────
export { getAgingBucket, generateId } from './utils/index';

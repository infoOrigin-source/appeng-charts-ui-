/**
 * config.types.ts
 * TypeScript interfaces matching ui-config.json shape.
 * Using a permissive record type for deeply nested
 * sections so consumers can cast to what they need.
 */

export interface OptionItem {
  value: string;
  label: string;
}

export interface ColorEntry {
  color: string;
  bg:    string;
}

export interface TableColumnConfig {
  key:       string;
  label:     string;
  sortable:  boolean;
  width?:    number;
  minWidth?: number;
  maxWidth?: number;
  renderer:  string;
  actions?:  { id: string; icon: string; label: string; variant: string }[];
}

export interface FilterGroupConfig {
  key:           string;
  label:         string;
  type:          string;
  icon?:         string;
  optionsKey?:   string;
  dynamicField?: string;
}

export interface FormFieldConfig {
  key:                string;
  label:              string;
  type:               'text' | 'textarea' | 'select';
  required?:          boolean;
  placeholder?:       string;
  maxLength?:         number;
  rows?:              number;
  optionsKey?:        string;
  default?:           string;
  colSpan?:           1 | 2;
  autoFocusOnCreate?: boolean;
  aiClassify?:        boolean;
}

export interface TimelineStageConfig {
  id:       string;
  label:    string;
  statuses: string[];
}

export interface TimelineDetailField {
  key:     string;
  label:   string;
  format?: string;
}

export interface ChartCardConfig {
  id:            string;
  title:         string;
  type:          string;
  dataKey:       string;
  filterKey:     string;
  minWidth:      number;
  colors?:       string[];
  colorScheme?:  string;
  configurable?: boolean;
}

export interface UIConfig {
  app:        Record<string, any>;
  theme:      Record<string, any>;
  header:     Record<string, any>;
  commandBar: Record<string, any>;
  table: {
    columns:          TableColumnConfig[];
    defaultSortKey:   string;
    defaultSortDir:   'asc' | 'desc';
    emptyStateLabel:  string;
    clickRowLabel:    string;
    pagination: {
      defaultPageSize:  number;
      pageSizeOptions:  number[];
      pageSizeLabel:    string;
      summaryTemplate:  string;
    };
  };
  filters:          FilterGroupConfig[];
  filterResetLabel: string;
  form: {
    createTitle: string;
    editTitle:   string;
    fields:      FormFieldConfig[];
    ai:          Record<string, any>;
    actions:     Record<string, any>;
  };
  timeline: {
    drawerTitle:  string;
    stagesLabel:  string;
    eventsLabel:  string;
    detailsLabel: string;
    stages:       TimelineStageConfig[];
    detailFields: TimelineDetailField[];
  };
  charts: {
    scrollStep:          number;
    maxAssigneeRows:     number;
    maxCreatorRows:      number;
    attentionThresholds: { crash: number; major: number; stale: number };
    cards:               ChartCardConfig[];
  };
  options:    Record<string, OptionItem[]>;
  colorMaps:  { status: Record<string, ColorEntry>; severity: Record<string, ColorEntry> };
  toast:      Record<string, any>;
  api:        Record<string, any>;
}

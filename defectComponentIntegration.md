# Defect Management App — Component & Integration Guide

> **Stack:** React 19 · TypeScript · CRA + CRACO · Axios · CSS Modules · Recharts  
> **Build status:** `Compiled successfully.` — zero errors, zero warnings

---

## Table of Contents

1. [Architecture Overview](#1-architecture-overview)
2. [Folder Structure](#2-folder-structure)
3. [Configuration System — `ui-config.json`](#3-configuration-system--ui-configjson)
   - [3.1 Config Sections Reference](#31-config-sections-reference)
   - [3.2 Full Config Schema](#32-full-config-schema)
4. [Type Definitions](#4-type-definitions)
   - [4.1 Domain Types (`types/index.ts`)](#41-domain-types-typesindexts)
   - [4.2 Config Types (`types/config.types.ts`)](#42-config-types-typesconfigtypests)
5. [API Layer](#5-api-layer)
   - [5.1 Axios Instance (`api.client.ts`)](#51-axios-instance-apiclientts)
   - [5.2 Mock Adapter (`mock.adapter.ts`)](#52-mock-adapter-mockadapterts)
   - [5.3 Defects API (`defects.api.ts`)](#53-defects-api-defectsapits)
   - [5.4 Config API (`config.api.ts`)](#54-config-api-configapits)
6. [Custom Hooks](#6-custom-hooks)
   - [6.1 `useAppConfig`](#61-useappconfig)
   - [6.2 `useDefects`](#62-usedefects)
7. [Components](#7-components)
   - [7.1 `App.tsx` — Root Orchestrator](#71-apptsx--root-orchestrator)
   - [7.2 `VisualsRow` — Chart Dashboard](#72-visualsrow--chart-dashboard)
   - [7.3 `OperationalView` — Data Table](#73-operationalview--data-table)
   - [7.4 `DefectFilters` — Filter Panel](#74-defectfilters--filter-panel)
   - [7.5 `DefectFormModal` — Create / Edit Form](#75-defectformmodal--create--edit-form)
   - [7.6 `DefectTimelineDrawer` — Timeline & History](#76-defecttimelinedrawer--timeline--history)
8. [Services](#8-services)
   - [8.1 AI Classify Service](#81-ai-classify-service)
9. [Data Flow Diagrams](#9-data-flow-diagrams)
   - [9.1 Boot / Config Load Flow](#91-boot--config-load-flow)
   - [9.2 Defect Data Load Flow](#92-defect-data-load-flow)
   - [9.3 Create / Edit Defect Flow (Optimistic)](#93-create--edit-defect-flow-optimistic)
   - [9.4 Delete Defect Flow (Optimistic)](#94-delete-defect-flow-optimistic)
   - [9.5 Filter → Table → Drawer Interaction Flow](#95-filter--table--drawer-interaction-flow)
   - [9.6 AI Classify Flow](#96-ai-classify-flow)
   - [9.7 Component Prop Dependency Tree](#97-component-prop-dependency-tree)
10. [Config-to-Component Mapping](#10-config-to-component-mapping)
11. [Switching to a Real Backend](#11-switching-to-a-real-backend)
12. [Extending the App](#12-extending-the-app)
13. [Styling System](#13-styling-system)
    - [13.1 Styling Approach](#131-styling-approach)
    - [13.2 Global Design Tokens (`index.css`)](#132-global-design-tokens-indexcss)
    - [13.3 Typography System](#133-typography-system)
    - [13.4 Color System](#134-color-system)
    - [13.5 Spacing, Radius & Shadow Scale](#135-spacing-radius--shadow-scale)
    - [13.6 Animation & Transitions](#136-animation--transitions)
    - [13.7 Component-Level CSS Modules](#137-component-level-css-modules)
    - [13.8 Responsive Breakpoints](#138-responsive-breakpoints)
    - [13.9 Badge Color Reference](#139-badge-color-reference)

---

## 1. Architecture Overview

The application follows a **config-driven, API-first** architecture. Every label, column, filter, form field, chart, color, and option is declared in a single JSON configuration (`ui-config.json`). Components are stateless shells — they receive `config: UIConfig` and render themselves entirely from it.

```
┌─────────────────────────────────────────────────────────────────────┐
│                            App.tsx                                  │
│                                                                     │
│   useAppConfig()  ─────▶  ui-config.json (via API / fallback)      │
│   useDefects()    ─────▶  defect store   (via mock / real API)     │
│                                                                     │
│   ┌───────────┐  ┌──────────────────┐  ┌──────────────────────┐   │
│   │VisualsRow │  │OperationalView   │  │   DefectFilters      │   │
│   │(9 charts) │  │(sortable table)  │  │(8 filter groups)     │   │
│   └───────────┘  └──────────────────┘  └──────────────────────┘   │
│                                                                     │
│   ┌─────────────────────┐   ┌──────────────────────────────────┐   │
│   │  DefectFormModal    │   │   DefectTimelineDrawer           │   │
│   │(7 config-driven     │   │(stage progress + history +       │   │
│   │ fields + AI button) │   │ detail fields)                   │   │
│   └─────────────────────┘   └──────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────────────┘
             │                         │
             ▼                         ▼
     ┌──────────────┐         ┌──────────────────┐
     │  api.client  │         │  mock.adapter.ts │
     │  (axios)     │         │  (intercepts all │
     │              │─────────│  requests)       │
     └──────────────┘         └──────────────────┘
```

**Key design goals:**

| Goal | Mechanism |
|---|---|
| Everything driven by JSON | `ui-config.json` → `UIConfig` → `config` prop on every component |
| Data from API (mockable) | `mock.adapter.ts` intercepts all axios calls at adapter level |
| Optimistic UI | `useDefects` — instant state update, server reconcile, snapshot rollback |
| Config fallback | `useAppConfig` falls back to local JSON if API call fails |
| Zero coupling to mock | Remove `import './mock.adapter'` to connect to a real backend |

---

## 2. Folder Structure

```
cra-defect/
├── public/
└── src/
    ├── App.tsx                        Root + state orchestration
    ├── App.module.css
    ├── index.tsx                      React entry point
    ├── index.css                      Global CSS custom properties (design tokens)
    │
    ├── config/
    │   └── ui-config.json             ◀ Single source of truth for ALL UI config
    │
    ├── types/
    │   ├── index.ts                   Domain types: Defect, DefectFilters, DefectEvent
    │   └── config.types.ts            TypeScript interfaces matching ui-config.json
    │
    ├── api/
    │   ├── api.client.ts              Axios instance with retry + interceptors
    │   ├── mock.adapter.ts            Overrides axios adapter — serves mock data
    │   ├── defects.api.ts             CRUD calls for /defects
    │   └── config.api.ts              GET /config call
    │
    ├── hooks/
    │   ├── useAppConfig.ts            Loads UIConfig from API (+ local fallback)
    │   ├── useDefects.ts              Defect CRUD with optimistic mutations
    │   └── useToast.ts                Toast notification system
    │
    ├── services/
    │   └── ai.service.ts              Keyword-based AI classify (mock)
    │
    ├── data/
    │   └── mock-defects.json          Seed data loaded by mock.adapter
    │
    ├── components/
    │   ├── dashboard/
    │   │   ├── VisualsRow.tsx         9 Recharts charts, scrollable row
    │   │   ├── VisualsRow.module.css
    │   │   ├── OperationalView.tsx    Sortable, paginated data table
    │   │   └── OperationalView.module.css
    │   │
    │   ├── defects/
    │   │   ├── DefectFilters.tsx      8 multi-select filter groups
    │   │   ├── DefectFilters.module.css
    │   │   ├── DefectFormModal.tsx    Create/Edit form (config-driven fields)
    │   │   ├── DefectFormModal.module.css
    │   │   ├── DefectTimelineDrawer.tsx  Stage progress + event history + details
    │   │   └── DefectTimelineDrawer.module.css
    │   │
    │   ├── charts/
    │   │   └── VisualCard.tsx         Wrapper card for each chart
    │   │
    │   └── ui/
    │       ├── Badge.tsx              Status / severity / aging badge
    │       ├── Button.tsx
    │       ├── Modal.tsx              Generic modal shell (used by DefectFormModal)
    │       ├── Drawer.tsx             Slide-in drawer shell (used by Timeline)
    │       ├── Dropdown.tsx           Multi-select dropdown (used by DefectFilters)
    │       ├── SelectField.tsx        Labelled select input
    │       ├── Skeleton.tsx           Loading skeleton blocks
    │       ├── ErrorBoundary.tsx      React error boundary wrapper
    │       └── Toast.tsx + Toaster.tsx
    │
    └── utils/
        └── index.ts                   filterDefects, getAgingBucket, formatDate, etc.
```

---

## 3. Configuration System — `ui-config.json`

`src/config/ui-config.json` is the **single source of truth**. All components read from it via the `config: UIConfig` prop. The file is also served over the mock API (`GET /config`) so that in production it can be served from a server, enabling runtime config changes without redeployment.

### 3.1 Config Sections Reference

| Section | Key | What it controls |
|---|---|---|
| **App identity** | `app` | Title, subtitle, logo icon + color, favicon |
| **Theme tokens** | `theme` | Accent, background, surface, border, text, success/warning/danger, radius scale, shadow scale |
| **Header** | `header` | Show logo, show subtitle, sticky flag, action buttons array, stats bar label template |
| **Command bar** | `commandBar.tools[]` | Toggle buttons (Visual Analytics, Filters) — id, label, icon, defaultOn, showBadge |
| **Table** | `table` | Column definitions, default sort key + direction, empty state label, click row label |
| **Table pagination** | `table.pagination` | Default page size, page size options, pageSizeLabel, summaryTemplate |
| **Filters** | `filters[]` | 8 filter groups — key, label, type, icon, optionsKey / dynamicField |
| **Filter reset** | `filterResetLabel` | Template string (e.g., `"Clear {count}"`) |
| **Form** | `form` | createTitle, editTitle, fields array, AI config, action button labels |
| **Timeline** | `timeline` | Drawer title, section labels, stages array (id/label/statuses), detail fields |
| **Charts** | `charts` | scrollStep, maxAssigneeRows, maxCreatorRows, attentionThresholds, cards array |
| **Options** | `options` | Dropdown option lists (status, severity, environment, category, source, aging, assigneeFull) |
| **Color maps** | `colorMaps` | Status → `{color, bg}` and severity → `{color, bg}` lookup maps |
| **API config** | `api` | `mockDelayMs` (default 600ms) |

### 3.2 Full Config Schema

```
ui-config.json
├── app
│   ├── title:    string              "Defect Management"
│   ├── subtitle: string              "Smart Defect Control Center"
│   └── logo: { icon, color }
│
├── theme
│   ├── accent, accentHover, accentLight, accentFg
│   ├── bg, surface, surfaceSubtle, surfaceMuted
│   ├── border, borderLight
│   ├── textPrimary, textSecondary, textMuted
│   ├── success, warning, danger, dangerLight
│   ├── radius: { xs, sm, md, lg, xl, full }
│   └── shadow: { xs, sm, md, lg, xl }
│
├── header
│   ├── showLogo:     boolean
│   ├── showSubtitle: boolean
│   ├── sticky:       boolean
│   ├── actions[]:    { id, label, icon, variant }
│   └── statsBar:     { visible, label: "{filtered} / {total} defects" }
│
├── commandBar
│   └── tools[]:      { id, label, icon, defaultOn, showBadge? }
│
├── table
│   ├── emptyStateLabel:  string
│   ├── clickRowLabel:    string
│   ├── defaultSortKey:   string       "agingDays"
│   ├── defaultSortDir:   "asc"|"desc" "desc"
│   ├── columns[]:
│   │   ├── key:      string           Defect property key (or "__actions")
│   │   ├── label:    string
│   │   ├── sortable: boolean
│   │   ├── width?:   number           Fixed px width
│   │   ├── minWidth?:number
│   │   ├── maxWidth?:number
│   │   ├── renderer: string           See cell renderer table below
│   │   └── actions?: { id, icon, label, variant }[]  (renderer=="actions" only)
│   └── pagination:
│       ├── defaultPageSize:  number   20
│       ├── pageSizeOptions:  number[] [10, 20, 30, 50]
│       ├── pageSizeLabel:    string
│       └── summaryTemplate:  string   "{start}–{end} of {total} defects"
│
├── filters[]:
│   ├── key:          string           Maps to Defect field key
│   ├── label:        string
│   ├── type:         "multi-dropdown" | "multi-dropdown-dynamic"
│   ├── icon?:        string
│   ├── optionsKey?:  string           Key into options{} (static filter)
│   └── dynamicField?:string          Defect field to build options from (dynamic)
│
├── filterResetLabel: string           "Clear {count}"
│
├── form
│   ├── createTitle:  string
│   ├── editTitle:    string
│   ├── fields[]:
│   │   ├── key:                string  Defect field key
│   │   ├── label:              string
│   │   ├── type:               "text" | "textarea" | "select"
│   │   ├── required?:          boolean
│   │   ├── placeholder?:       string
│   │   ├── maxLength?:         number
│   │   ├── rows?:              number  (textarea only)
│   │   ├── optionsKey?:        string  (select only)
│   │   ├── default?:           string
│   │   ├── colSpan?:           1 | 2   Grid column span
│   │   ├── autoFocusOnCreate?: boolean
│   │   └── aiClassify?:        boolean Triggers AI button on this field
│   ├── ai:
│   │   ├── enabled:      boolean
│   │   ├── buttonLabel:  string
│   │   ├── loadingLabel: string
│   │   ├── successToast: string
│   │   ├── errorToast:   string
│   │   └── mockDelayMs:  number
│   └── actions:
│       ├── cancel: { label, variant }
│       ├── save:   { label, variant }
│       └── create: { label, variant }
│
├── timeline
│   ├── drawerTitle:   string
│   ├── stagesLabel:   string          Section heading for lifecycle bar
│   ├── eventsLabel:   string          Section heading for history list
│   ├── detailsLabel:  string          Section heading for detail fields
│   ├── stages[]:
│   │   ├── id:       string
│   │   ├── label:    string
│   │   └── statuses: string[]         Defect statuses that map to this stage
│   └── detailFields[]:
│       ├── key:     string            Defect field key
│       ├── label:   string
│       └── format?: "date"            Formats value with formatDate() when present
│
├── charts
│   ├── scrollStep:          number    420px per scroll click
│   ├── maxAssigneeRows:     number    6 — max bars in assignee chart
│   ├── maxCreatorRows:      number    6 — max bars in added-by chart
│   ├── attentionThresholds: { crash: number; major: number; stale: number }
│   └── cards[]:                       Chart card definitions (see VisualsRow section)
│
├── options:
│   ├── status[]:       { value, label }[]
│   ├── severity[]:     { value, label }[]
│   ├── environment[]:  { value, label }[]
│   ├── category[]:     { value, label }[]
│   ├── source[]:       { value, label }[]
│   ├── aging[]:        { value, label }[]
│   └── assigneeFull[]: { value, label }[]
│
├── colorMaps:
│   ├── status:   { [statusValue]: { color: string; bg: string } }
│   └── severity: { [severityValue]: { color: string; bg: string } }
│
└── api:
    └── mockDelayMs: number            600
```

**Cell renderer types** (used in `table.columns[].renderer`):

| Renderer value | Output | Description |
|---|---|---|
| `mono` | `<td>` plain text | ID column — monospace font |
| `bold-truncate` | `<td>` with bold + title tooltip | Long text truncated, e.g. Defect Title |
| `truncate` | `<td>` truncated with tooltip | Shorter text e.g. Assignee |
| `status-badge` | `<Badge>` colored from `colorMaps.status` | Status column |
| `severity-badge` | `<Badge>` colored from `colorMaps.severity` | Severity column |
| `env-pill` | Styled pill | Environment column |
| `aging-badge` | `<Badge variant="aging">` | Aging bucket label |
| `actions` | Edit + Delete icon buttons | Last column, uses `col.actions[]` metadata |

---

## 4. Type Definitions

### 4.1 Domain Types (`types/index.ts`)

```typescript
// Defect status values — used by colorMaps.status and timeline.stages[].statuses
type DefectStatus =
  | 'New' | 'Assigned' | 'Open'
  | 'Fix In-Progress' | 'Waiting for PR'
  | 'In Verification' | 'Verification in Progress'
  | 'Ready For Testing' | 'Waiting for QA Review'
  | 'Rejected';

type DefectSeverity  = 'Crash/Data Loss' | 'Major Problem' | 'Minor Problem' | 'Cosmetic' | 'None';
type DefectPriority  = 'Resolve Immediate' | 'High Attention' | 'Normal' | 'Low';
type DefectEnvironment = 'BCBSKS PROD' | 'DEV' | 'Info Origin PROD' | 'QA' | 'Swiss Re PROD' | 'UAT' | 'Upgrade';
type DefectCategory  = 'App' | 'Report' | 'Agent' | 'Misc.';
type DefectSource    = 'User Story' | 'Non-Prod/Prod';

interface DefectEvent {
  id:        string;
  status:    DefectStatus;
  timestamp: string;        // ISO 8601
  user:      string;
  note?:     string;
}

interface Defect {
  id:          string;      // e.g. "DEF-001"
  title:       string;
  description: string;
  status:      DefectStatus;
  severity:    DefectSeverity;
  priority:    DefectPriority;
  environment: DefectEnvironment;
  category:    DefectCategory;
  assignee:    string;
  createdBy:   string;
  createdAt:   string;      // ISO 8601
  updatedAt:   string;
  agingDays:   number;
  events:      DefectEvent[];
  source:      DefectSource;
}

// Filter state — one array per filterable dimension
interface DefectFilters {
  status:       DefectStatus[];
  severity:     DefectSeverity[];
  environment:  DefectEnvironment[];
  category:     DefectCategory[];
  assignee:     string[];
  createdBy:    string[];
  agingBuckets: string[];
  defectSource: DefectSource[];
}

const EMPTY_FILTERS: DefectFilters = { /* all arrays empty */ };

interface AISuggestion {
  category:          string;
  severity:          string;
  potentialAssignee: string;
}
```

### 4.2 Config Types (`types/config.types.ts`)

```typescript
interface OptionItem        { value: string; label: string; }
interface ColorEntry        { color: string; bg:    string; }
interface TableColumnConfig { key; label; sortable; width?; minWidth?; maxWidth?; renderer; actions?[] }
interface FilterGroupConfig { key; label; type; icon?; optionsKey?; dynamicField?; }
interface FormFieldConfig   { key; label; type; required?; placeholder?; maxLength?; rows?;
                              optionsKey?; default?; colSpan?; autoFocusOnCreate?; aiClassify? }
interface TimelineStageConfig    { id; label; statuses: string[]; }
interface TimelineDetailField    { key; label; format?: string; }
interface ChartCardConfig        { id; title; type; dataKey; filterKey; minWidth; colors?; colorScheme?; configurable? }

interface UIConfig {
  app;           // Record<string, any>
  theme;         // Record<string, any>
  header;        // Record<string, any>
  commandBar;    // Record<string, any>
  table: {
    columns:         TableColumnConfig[];
    defaultSortKey:  string;
    defaultSortDir:  'asc' | 'desc';
    emptyStateLabel: string;
    clickRowLabel:   string;
    pagination:      { defaultPageSize; pageSizeOptions; pageSizeLabel; summaryTemplate };
  };
  filters:          FilterGroupConfig[];
  filterResetLabel: string;
  form: {
    createTitle; editTitle;
    fields:  FormFieldConfig[];
    ai:      Record<string, any>;
    actions: Record<string, any>;
  };
  timeline: {
    drawerTitle; stagesLabel; eventsLabel; detailsLabel;
    stages:       TimelineStageConfig[];
    detailFields: TimelineDetailField[];
  };
  charts: {
    scrollStep; maxAssigneeRows; maxCreatorRows;
    attentionThresholds: { crash: number; major: number; stale: number };
    cards: ChartCardConfig[];
  };
  options:   Record<string, OptionItem[]>;
  colorMaps: { status: Record<string, ColorEntry>; severity: Record<string, ColorEntry> };
  api:       Record<string, any>;
}
```

---

## 5. API Layer

All HTTP communication passes through a single Axios instance. In mock mode the real HTTP adapter is replaced — no network requests are made yet the calling code is identical to production.

### 5.1 Axios Instance (`api.client.ts`)

```
api.client.ts
├── baseURL:  '/api'
├── timeout:  8000ms
├── headers:  Content-Type: application/json, X-Client: defect-ui/1.0
│
├── Request interceptor
│   └── (future) inject Authorization: Bearer <token>
│
└── Response interceptor
    ├── success → pass through
    └── error
        ├── if 5xx/network AND retries < 2
        │   ├── increment _retries counter on config
        │   ├── sleep(500ms × 2^(retry-1))  [exponential backoff]
        │   └── retry request
        └── normalize error: { message, status, code }
```

**Retry schedule:**

| Attempt | Delay before retry |
|---|---|
| 1st retry | 500ms |
| 2nd retry | 1000ms |
| After 2 retries | Reject with normalized error |

### 5.2 Mock Adapter (`mock.adapter.ts`)

The mock adapter **replaces `client.defaults.adapter`** — all axios calls are intercepted before any HTTP socket is opened.

```
mock.adapter.ts
│
├── In-memory store: Defect[]  (seeded from data/mock-defects.json)
│
├── Route handler table:
│   ├── GET  /config          → returns rawConfig (ui-config.json)  [delay: mockDelayMs]
│   ├── GET  /defects         → returns [...defectStore]             [delay: mockDelayMs]
│   ├── POST /defects         → push new defect, return it          [delay: 300ms]
│   ├── PUT  /defects/:id     → merge patch, return updated         [delay: 300ms]
│   ├── DELETE /defects/:id   → filter out, return { id }           [delay: 200ms]
│   ├── POST /ai/classify     → keyword classification stub          [delay: 1500ms]
│   └── * (unmatched)         → 404 error response
│
├── buildResponse(data, config, status)
│   └── Returns axios-compatible object: { data, status, statusText,
│         headers, config, request: {} }
│
└── mockDelay<T>(data, ms)
    └── Promise that resolves after ms milliseconds
```

> **Production switch:** Delete/remove the line `import './mock.adapter'` from `defects.api.ts` and `config.api.ts`. The axios client then routes to the real `baseURL`.

### 5.3 Defects API (`defects.api.ts`)

```typescript
defectsApi.getAll()              → GET  /defects        → Promise<Defect[]>
defectsApi.create(defect)        → POST /defects        → Promise<Defect>
defectsApi.update(id, defect)    → PUT  /defects/:id    → Promise<Defect>
defectsApi.remove(id)            → DELETE /defects/:id  → Promise<{ id: string }>
defectsApi.classify(description) → POST /ai/classify    → Promise<AISuggestion>
```

### 5.4 Config API (`config.api.ts`)

```typescript
configApi.getUIConfig()  → GET /config  → Promise<UIConfig>
```

---

## 6. Custom Hooks

### 6.1 `useAppConfig`

**Purpose:** Load `UIConfig` from the API once on mount. Fall back to local `ui-config.json` if the API call fails.

```
useAppConfig()
│
├── State:
│   ├── config: UIConfig     (starts as local FALLBACK_CONFIG)
│   ├── status: 'idle' | 'loading' | 'success' | 'error'
│   ├── error:  string | null
│   └── tick:   number       (increment to trigger reload)
│
├── Mount effect (runs on tick change):
│   ├── setStatus('loading')
│   ├── configApi.getUIConfig()
│   │   ├── onSuccess → setConfig(data), setStatus('success')
│   │   └── onError   → setConfig(FALLBACK_CONFIG), setStatus('error'), setError(msg)
│   └── cleanup: cancelled = true  (prevents stale updates after unmount)
│
└── Returns: { config, status, error, reload: () => setTick(t+1) }
```

**Fallback logic:** If the API call rejects for any reason (network down, 500, timeout), the hook silently logs a warning and uses the bundled `ui-config.json`. The app always renders — it never blocks on config.

### 6.2 `useDefects`

**Purpose:** Manage defect array with full optimistic CRUD. All mutations update local state immediately and reconcile with the server response asynchronously.

```
useDefects()
│
├── State:
│   ├── defects: Defect[]
│   ├── status:  'idle' | 'loading' | 'success' | 'error'
│   ├── error:   string | null
│   └── tick:    number
│
├── Load effect (runs on tick change):
│   └── defectsApi.getAll() → setDefects(data) | setError(msg)
│
├── createDefect(defect):
│   ├── setDefects([defect, ...prev])           ← optimistic add
│   ├── await defectsApi.create(defect)
│   │   ├── onSuccess → replace temp with saved (id reconcile)
│   │   └── onError   → filter out temp defect   ← rollback
│   └── rethrows error for UI handling
│
├── updateDefect(defect):
│   ├── setDefects(prev.map(d => d.id===defect.id ? defect : d))  ← optimistic replace
│   ├── await defectsApi.update(defect.id, defect)
│   │   ├── onSuccess → replace with saved
│   │   └── onError   → setTick(t+1)  [refetch to restore]       ← rollback
│   └── rethrows
│
├── deleteDefect(id):
│   ├── snapshot = [...defects]
│   ├── setDefects(prev.filter(d => d.id !== id))                 ← optimistic remove
│   ├── await defectsApi.remove(id)
│   │   └── onError → setDefects(snapshot)                        ← rollback
│   └── rethrows
│
└── Returns: { defects, status, error, reload, createDefect, updateDefect, deleteDefect }
```

---

## 7. Components

All components are **export named functions**, importable individually, and carry no internal data-fetching logic. They accept `config: UIConfig` and render from it.

### 7.1 `App.tsx` — Root Orchestrator

**File:** `src/App.tsx`

**Responsibility:** Owns all shared UI state. Wires hooks to child components.

```
App (with ToastProvider)
└── AppContent
    │
    ├── Hooks:
    │   ├── useAppConfig()     → config
    │   └── useDefects()       → allDefects, createDefect, updateDefect, deleteDefect
    │
    ├── Local state:
    │   ├── filters: DefectFilters      (EMPTY_FILTERS)
    │   ├── showVisuals: boolean        (true)
    │   ├── showFilters: boolean        (false)
    │   ├── formOpen: boolean
    │   ├── editDefect: Defect | null
    │   └── selectedDefect: Defect | null
    │
    ├── Derived (useMemo):
    │   ├── filteredDefects   = filterDefects(allDefects, filters)
    │   ├── activeFilterCount = countActiveFilters(filters)
    │   └── filterSummary     = buildFilterSummary(filters)
    │
    ├── Handlers:
    │   ├── handleSave(saved)  → createDefect | updateDefect → close modal
    │   ├── handleDelete(id)   → confirm → deleteDefect → clear selectedDefect
    │   ├── handleEdit(defect) → setEditDefect + open modal
    │   └── handleAddNew()     → clear editDefect + open modal
    │
    ├── Rendered structure:
    │   ├── <header>           title/subtitle from config.app, stats from config.header.statsBar
    │   ├── <commandBar>       tools from config.commandBar.tools[] — toggles showVisuals/showFilters
    │   ├── [FilterPanel]      shown when showFilters=true
    │   ├── [VisualsRow]       shown when showVisuals=true
    │   ├── [OperationalView]  always shown — filteredDefects
    │   ├── <Modal>            wraps DefectFormModal (formOpen)
    │   └── <Drawer>           wraps DefectTimelineDrawer (selectedDefect !== null)
    │
    └── Props passed to all components:
        config={config}
```

**Config fields consumed by App directly:**

| What | Config path |
|---|---|
| App title | `config.app.title` |
| App subtitle | `config.app.subtitle` |
| Stats bar label template | `config.header.statsBar.label` → `{filtered}/{total}` |
| Add button label | `config.header.actions[0].label` |
| Toolbar button labels | `config.commandBar.tools[].label` |
| Form create/edit modal title | `config.form.createTitle / editTitle` |
| Drawer title | `config.timeline.drawerTitle` |

---

### 7.2 `VisualsRow` — Chart Dashboard

**File:** `src/components/dashboard/VisualsRow.tsx`

**Props:**
```typescript
interface VisualsRowProps {
  defects:       Defect[];
  activeFilters: DefectFilters;
  config:        UIConfig;
  onFilterToggle:(filters: DefectFilters) => void;
}
```

**Responsibility:** Horizontally scrollable row of 9 Recharts charts. Each chart reacts to `activeFilters` to highlight filtered segments. Clicking a chart segment toggles the corresponding filter dimension.

**Charts (9):**

| # | Chart | Library Component | Data source |
|---|---|---|---|
| 1 | Status Distribution | `PieChart` | Count by `status` |
| 2 | Severity Breakdown | `PieChart` | Count by `severity` |
| 3 | Environment Split | `BarChart` (horizontal) | Count by `environment` |
| 4 | Category Mix | `PieChart` | Count by `category` |
| 5 | Source Breakdown | `PieChart` | Count by `source` |
| 6 | Aging Buckets | `BarChart` | `getAgingBucket()` distribution |
| 7 | Assignee Workload | `BarChart` | Top `maxAssigneeRows` assignees |
| 8 | Added By Distribution | `BarChart` | Top `maxCreatorRows` creators |
| 9 | Attention Required | `RadarChart` | Crash/major/stale above threshold counts |

**Config consumed:**
```
config.charts.scrollStep          → px moved per scroll button click
config.charts.maxAssigneeRows     → max bars in chart #7
config.charts.maxCreatorRows      → max bars in chart #8
config.charts.attentionThresholds → { crash, major, stale } — initial threshold values
                                     (user can adjust via settings popover at runtime)
```

**Scroll mechanism:** Uses `useRef` on the scroll container + `scrollLeft` increments of `scrollStep`. Left/right arrow buttons appear when `canScrollLeft` / `canScrollRight` state is true.

---

### 7.3 `OperationalView` — Data Table

**File:** `src/components/dashboard/OperationalView.tsx`

**Props:**
```typescript
interface Props {
  defects:        Defect[];
  config:         UIConfig;
  onSelectDefect: (defect: Defect) => void;
  onEditDefect:   (defect: Defect) => void;
  onDeleteDefect: (id: string) => void;
}
```

**Responsibility:** Fully config-driven sortable, paginated table.

**Rendering pipeline:**
```
config.table.columns[]
    │
    ├─ Header row ← col.label, col.sortable, col.width/minWidth/maxWidth
    │
    └─ Body rows — each cell dispatched through renderCell():
           col.renderer = "mono"           → plain <td> (ID)
           col.renderer = "bold-truncate"  → bold truncated text (Title)
           col.renderer = "truncate"       → truncated with tooltip (Assignee)
           col.renderer = "status-badge"   → Badge with config.colorMaps.status[val]
           col.renderer = "severity-badge" → Badge with config.colorMaps.severity[val]
           col.renderer = "env-pill"       → Pill span (Environment)
           col.renderer = "aging-badge"    → Badge with getAgingBucket().label
           col.renderer = "actions"        → Edit + Delete buttons from col.actions[]
```

**Sort state:** `sortKey: string` (matches `col.key`), `sortDir: 'asc' | 'desc'`. Defaults from `config.table.defaultSortKey` and `config.table.defaultSortDir`.

**Pagination:** `buildPageRange(current, total)` generates smart ellipsis page numbers:
```
pages = 1 2 3 … 8 9 10  (when deep inside range)
pages = 1 2 3 4 5        (when few pages)
```
Page size options from `config.table.pagination.pageSizeOptions`. Summary label from `summaryTemplate` with `{start}`, `{end}`, `{total}` interpolated.

---

### 7.4 `DefectFilters` — Filter Panel

**File:** `src/components/defects/DefectFilters.tsx`

**Props:**
```typescript
interface Props {
  defects:        Defect[];
  filters:        DefectFiltersType;
  config:         UIConfig;
  onFilterChange: (f: DefectFiltersType) => void;
}
```

**Responsibility:** Renders a row of multi-select dropdown filters from `config.filters[]`.

**Two filter types:**

| Type | Mechanism | Example |
|---|---|---|
| `multi-dropdown` | Options from `config.options[f.optionsKey]` | Status, Severity, Environment |
| `multi-dropdown-dynamic` | Options built from unique values in `defects[f.dynamicField]` | Assignee, Added By |

**Option counts (useMemo):** For every static filter, counts how many defects match each option value. This count is displayed next to each option in the dropdown.

**Reset button:** Label from `config.filterResetLabel` template — `{count}` replaced with `activeCount`. Shown only when `activeCount > 0`.

---

### 7.5 `DefectFormModal` — Create / Edit Form

**File:** `src/components/defects/DefectFormModal.tsx`

**Props:**
```typescript
interface Props {
  defect?:  Defect | null;   // null/undefined = create mode; populated = edit mode
  config:   UIConfig;
  onSave:   (defect: Defect) => void;
  onClose:  () => void;
}
```

**Responsibility:** Config-driven form. Fields are rendered from `config.form.fields[]`. No hardcoded inputs.

**Field rendering:**
```
config.form.fields[]
    │
    ├── type = "text"     → <input type="text"> with maxLength, autoFocus, placeholder
    ├── type = "textarea" → <textarea> with rows, placeholder, aiClassify button
    └── type = "select"   → <SelectField> with config.options[f.optionsKey]
    │
    └── colSpan = 2       → spans full grid width (e.g. Title, Description)
        colSpan = 1       → half width (e.g. Severity + Environment side by side)
```

**Form grid layout (CSS):**
```css
.formGrid   { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
.colSpan2   { grid-column: span 2; }
.colSpan1   { grid-column: span 1; }
/* colSpan1 collapses to full width on mobile (≤ 600px) */
```

**State:**
- `form: Record<string, string>` — one key per `field.key`
- `errors: Record<string, string>` — per-field validation errors
- `isClassifying: boolean` — AI button loading state
- `aiSuggestion: AISuggestion | null`
- `isSaving: boolean`

**Lifecycle:**
```
Mount / defect prop change
    → if defect: populate form from defect fields
    → if null:   populate from config field defaults

Validation (on submit):
    → required fields: error if empty/whitespace
    → maxLength fields: error if over limit

AI Classify (on button click on description field):
    → setIsClassifying(true)
    → aiClassifyDefect(form.description)
    → apply AISuggestion to form.severity, form.category
    → show success/error toast from config.form.ai labels

Save:
    → validate → build Defect object → onSave(defect)
```

---

### 7.6 `DefectTimelineDrawer` — Timeline & History

**File:** `src/components/defects/DefectTimelineDrawer.tsx`

**Props:**
```typescript
interface Props {
  defect:  Defect;
  config:  UIConfig;
  onClose: () => void;
}
```

**Responsibility:** Shows lifecycle stage progress, event history, and detail metadata.

**Stage resolution:**
```typescript
const stageIdx = stages.findIndex(s => s.statuses.includes(defect.status));
const progress = Math.round(((stageIdx + 1) / stages.length) * 100);
```

Each stage in `config.timeline.stages[]` maps one or more `defect.status` values to a display stage:
```
New        → stage[0] "New"         (statuses: ["New"])
Assigned   → stage[1] "Assigned"    (statuses: ["Assigned", "Open"])
In Progress→ stage[2] "In Progress" (statuses: ["Fix In-Progress", "Waiting for PR"])
Testing    → stage[3] "Testing"     (statuses: ["In Verification", ...QA statuses])
Closed     → stage[4] "Closed"      (statuses: ["Rejected"])
```

**Three sections (labels from config):**
1. **Lifecycle** (`config.timeline.stagesLabel`) — horizontal stage bar with progress indicator and percentage
2. **History** (`config.timeline.eventsLabel`) — `defect.events[]` sorted newest-first, each showing status badge, user, date, note
3. **Details** (`config.timeline.detailsLabel`) — detail fields from `config.timeline.detailFields[]`; `format: "date"` fields formatted via `formatDate()`

---

## 8. Services

### 8.1 AI Classify Service

**File:** `src/services/ai.service.ts`

**Function:** `aiClassifyDefect(description: string): Promise<AISuggestion>`

Performs keyword-based classification locally (no external API call). Two lookup tables:

**Category detection** (`KEYWORD_CATEGORY_MAP`):

| Keywords | Category |
|---|---|
| report, chart, pdf, export, print | Report |
| agent, websocket, batch, upload, deploy | Agent |
| ui, button, grid, form, navigation, login, search, filter, api, screen | App |
| (no match) | Misc. |

**Severity detection** (`KEYWORD_SEVERITY_MAP`):

| Keywords | Severity |
|---|---|
| crash, data loss, critical, null pointer, silent failure, corrupt, blank, fail | Crash/Data Loss (Critical) |
| timeout, memory, leak, permission, duplicate, concurrent, race | Major Problem (High) |
| delay, slow, lag, incorrect, wrong, missing, mismatch, broken, not working | Minor Problem (Medium) |
| cosmetic, color, breadcrumb, stale, icon, truncate | Cosmetic (Low) |
| (no match) | Medium |

Delay controlled by `config.form.ai.mockDelayMs` (default 1500ms).

> **Production:** Replace with a call to `defectsApi.classify(description)` which POSTs to `/ai/classify`. The mock adapter handles this endpoint. In production the backend would use a real LLM/ML model.

---

## 9. Data Flow Diagrams

### 9.1 Boot / Config Load Flow

```mermaid
sequenceDiagram
    participant Browser
    participant App
    participant useAppConfig
    participant configApi
    participant mockAdapter
    participant uiConfigJson

    Browser->>App: render()
    App->>useAppConfig: useAppConfig()
    Note over useAppConfig: initial state = FALLBACK_CONFIG (local JSON)
    useAppConfig->>configApi: getUIConfig()
    configApi->>mockAdapter: GET /config (axios)
    Note over mockAdapter: mockDelay(600ms)
    mockAdapter-->>configApi: UIConfig (from ui-config.json)
    configApi-->>useAppConfig: UIConfig
    useAppConfig-->>App: { config, status: 'success' }
    App->>App: render with live config
```

**Failure path:**
```
mockAdapter/API fails
    → useAppConfig catches error
    → console.warn('[useAppConfig] Falling back to local config')
    → setConfig(FALLBACK_CONFIG)   ← bundled ui-config.json
    → setStatus('error')
    → App renders normally (no crash)
```

---

### 9.2 Defect Data Load Flow

```mermaid
sequenceDiagram
    participant App
    participant useDefects
    participant defectsApi
    participant mockAdapter
    participant defectStore

    App->>useDefects: useDefects()
    useDefects->>defectsApi: getAll()
    defectsApi->>mockAdapter: GET /defects
    Note over mockAdapter: mockDelay(600ms)
    mockAdapter-->>defectsApi: Defect[] (from in-memory store)
    defectsApi-->>useDefects: Defect[]
    useDefects-->>App: { defects, status: 'success' }
    App->>OperationalView: defects={filteredDefects}
    App->>VisualsRow: defects={filteredDefects}
```

---

### 9.3 Create / Edit Defect Flow (Optimistic)

```mermaid
sequenceDiagram
    participant User
    participant App
    participant DefectFormModal
    participant useDefects
    participant defectsApi
    participant mockAdapter

    User->>App: click "Add Defect" / Edit button
    App->>DefectFormModal: open modal (formOpen=true)
    User->>DefectFormModal: fill fields + click Save
    DefectFormModal->>App: onSave(newDefect)
    App->>useDefects: createDefect(defect) / updateDefect(defect)

    Note over useDefects: OPTIMISTIC — update UI immediately
    useDefects-->>App: setDefects([defect, ...prev])

    useDefects->>defectsApi: create(defect) / update(id, defect)
    defectsApi->>mockAdapter: POST/PUT /defects
    Note over mockAdapter: delay 300ms
    mockAdapter-->>defectsApi: saved Defect

    Note over useDefects: RECONCILE — replace temp with server response
    useDefects-->>App: setDefects(prev.map id-match replace)

    alt error
        mockAdapter--xdefectsApi: throws
        Note over useDefects: ROLLBACK
        useDefects-->>App: filter out temp / refetch
    end

    App->>App: setFormOpen(false)
```

---

### 9.4 Delete Defect Flow (Optimistic)

```mermaid
sequenceDiagram
    participant User
    participant App
    participant useDefects
    participant defectsApi
    participant mockAdapter

    User->>App: click Delete button
    App->>User: window.confirm("Delete this defect?")
    User-->>App: confirm
    App->>useDefects: deleteDefect(id)

    Note over useDefects: snapshot = [...defects]
    Note over useDefects: OPTIMISTIC — remove from UI
    useDefects-->>App: setDefects(prev.filter d.id !== id)

    useDefects->>defectsApi: remove(id)
    defectsApi->>mockAdapter: DELETE /defects/:id
    Note over mockAdapter: delay 200ms
    mockAdapter-->>defectsApi: { id }

    alt error
        mockAdapter--xdefectsApi: throws
        Note over useDefects: ROLLBACK
        useDefects-->>App: setDefects(snapshot)
    end
```

---

### 9.5 Filter → Table → Drawer Interaction Flow

```
User interacts with DefectFilters
    │
    ├── toggles option → onFilterChange(newFilters)
    │       └── App: setFilters(newFilters)
    │
    ├── App: filteredDefects = filterDefects(allDefects, filters)  [useMemo]
    │
    ├── <OperationalView defects={filteredDefects} />
    │       └── Table re-renders with matching defects
    │
    └── <VisualsRow defects={filteredDefects} activeFilters={filters} />
            └── Charts re-render — filtered segments highlighted

User clicks table row
    │
    └── onSelectDefect(defect) → App: setSelectedDefect(defect)
            └── <Drawer open={true}> DefectTimelineDrawer visible

User clicks Edit icon in table row
    │
    └── onEditDefect(defect) → App: setEditDefect(defect) + setFormOpen(true)
            └── <Modal open={true}> DefectFormModal in edit mode

User clicks chart segment (VisualsRow)
    │
    └── onFilterToggle(toggledFilters) → App: setFilters(merged)
            └── Table + other charts re-render with new filter
```

---

### 9.6 AI Classify Flow

```
User types description in DefectFormModal
    │
    └── User clicks "AI Classify" button
            │
            ├── setIsClassifying(true) → button shows "Classifying…"
            │
            ├── aiClassifyDefect(form.description)    [1500ms mock delay]
            │       ├── detectCategory(description)   keyword match → category
            │       └── detectSeverity(description)   keyword match → severity
            │
            ├── on success:
            │       ├── setForm({ ...form, severity: suggestion.severity, category: suggestion.category })
            │       ├── setAiSuggestion(suggestion)
            │       ├── toast(config.form.ai.successToast)
            │       └── setIsClassifying(false)
            │
            └── on error:
                    ├── toast(config.form.ai.errorToast)
                    └── setIsClassifying(false)
```

---

### 9.7 Component Prop Dependency Tree

```
App.tsx
├── reads:  useAppConfig()  → config: UIConfig
├── reads:  useDefects()    → allDefects, createDefect, updateDefect, deleteDefect
│
├── <FilterPanel
│     defects={allDefects}
│     filters={filters}
│     config={config}
│     onFilterChange={setFilters}
│   />
│   └── DefectFilters internally:
│         config.filters[]             → which filters to show
│         config.options[optionsKey]   → static filter options
│         config.filterResetLabel      → reset button text
│
├── <VisualsRow
│     defects={filteredDefects}
│     activeFilters={filters}
│     config={config}
│     onFilterToggle={setFilters}
│   />
│   └── VisualsRow internally:
│         config.charts.scrollStep          → scroll distance
│         config.charts.maxAssigneeRows     → chart bar count
│         config.charts.maxCreatorRows      → chart bar count
│         config.charts.attentionThresholds → initial threshold values
│
├── <OperationalView
│     defects={filteredDefects}
│     config={config}
│     onSelectDefect={setSelectedDefect}
│     onEditDefect={handleEdit}
│     onDeleteDefect={handleDelete}
│   />
│   └── OperationalView internally:
│         config.table.columns[]        → column headers + renderers
│         config.table.defaultSortKey   → initial sort
│         config.table.defaultSortDir   → initial direction
│         config.table.pagination.*     → page sizes + labels
│         config.table.emptyStateLabel  → empty message
│         config.colorMaps.*            → badge colors
│
├── <Modal open={formOpen}>
│     <DefectFormModal
│       defect={editDefect}
│       config={config}
│       onSave={handleSave}
│       onClose={closeModal}
│     />
│   </Modal>
│   └── DefectFormModal internally:
│         config.form.fields[]          → field definitions
│         config.form.ai.*              → AI button labels + delay
│         config.form.actions.*         → button labels
│         config.options[optionsKey]    → select options per field
│
└── <Drawer open={!!selectedDefect}>
      <DefectTimelineDrawer
        defect={selectedDefect}
        config={config}
        onClose={() => setSelectedDefect(null)}
      />
    </Drawer>
    └── DefectTimelineDrawer internally:
          config.timeline.stages[]      → lifecycle stage definitions
          config.timeline.detailFields[]→ metadata fields to display
          config.timeline.stagesLabel   → section heading
          config.timeline.eventsLabel   → section heading
          config.timeline.detailsLabel  → section heading
```

---

## 10. Config-to-Component Mapping

Quick reference: where each `ui-config.json` section is consumed.

| Config section | Consumer component(s) |
|---|---|
| `app.title` | `App.tsx` — `<h1>` |
| `app.subtitle` | `App.tsx` — `<p>` |
| `theme.*` | CSS custom properties (set on `:root` via `index.css`) |
| `header.actions[]` | `App.tsx` — Add Defect button label |
| `header.statsBar.label` | `App.tsx` — stats badge (`{filtered}/{total}`) |
| `commandBar.tools[]` | `App.tsx` — command bar toggle buttons |
| `table.columns[]` | `OperationalView` — column headers + `renderCell()` |
| `table.defaultSortKey/Dir` | `OperationalView` — initial sort state |
| `table.pagination.*` | `OperationalView` — page size dropdown + summary |
| `table.emptyStateLabel` | `OperationalView` — empty table message |
| `table.clickRowLabel` | `OperationalView` — row hover tooltip |
| `filters[]` | `DefectFilters` — which filter groups render |
| `filterResetLabel` | `DefectFilters` — reset button label |
| `options.*` | `DefectFilters` (static option lists), `DefectFormModal` (select options) |
| `colorMaps.status` | `OperationalView` (status badges), `DefectTimelineDrawer` (event badges) |
| `colorMaps.severity` | `OperationalView` (severity badges), `DefectTimelineDrawer` (header) |
| `form.createTitle/editTitle` | `App.tsx` — Modal title |
| `form.fields[]` | `DefectFormModal` — all input fields |
| `form.ai.*` | `DefectFormModal` — AI button label/state/toast messages |
| `form.actions.*` | `DefectFormModal` — Cancel/Save/Create button labels |
| `timeline.drawerTitle` | `App.tsx` — Drawer title (passed as `title` prop) |
| `timeline.stagesLabel` | `DefectTimelineDrawer` — section heading |
| `timeline.eventsLabel` | `DefectTimelineDrawer` — section heading |
| `timeline.detailsLabel` | `DefectTimelineDrawer` — section heading |
| `timeline.stages[]` | `DefectTimelineDrawer` — stage bar + active stage detection |
| `timeline.detailFields[]` | `DefectTimelineDrawer` — metadata rows |
| `charts.scrollStep` | `VisualsRow` — scroll button distance |
| `charts.maxAssigneeRows` | `VisualsRow` — assignee workload chart |
| `charts.maxCreatorRows` | `VisualsRow` — added-by chart |
| `charts.attentionThresholds` | `VisualsRow` — initial threshold popover values |
| `api.mockDelayMs` | `mock.adapter.ts` — simulated network latency |

---

## 11. Switching to a Real Backend

The mock layer is fully isolated. To connect to a real API:

**Step 1 — Remove mock imports:**
```typescript
// src/api/defects.api.ts  — delete this line:
import './mock.adapter';

// src/api/config.api.ts  — delete this line:
import './mock.adapter';
```

**Step 2 — Set the real base URL:**
```typescript
// src/api/api.client.ts
const client = axios.create({
  baseURL: 'https://your-api.example.com/api',  // ← change this
  ...
});
```

**Step 3 — Implement real endpoints** matching the mock's route table:

| Method | Path | Request body | Response |
|---|---|---|---|
| `GET` | `/config` | — | `UIConfig` JSON |
| `GET` | `/defects` | — | `Defect[]` |
| `POST` | `/defects` | `Defect` | Created `Defect` (201) |
| `PUT` | `/defects/:id` | Partial `Defect` | Updated `Defect` |
| `DELETE` | `/defects/:id` | — | `{ id: string }` |
| `POST` | `/ai/classify` | `{ description: string }` | `{ category, severity, potentialAssignee }` |

No other changes needed anywhere else in the codebase.

---

## 12. Extending the App

### Add a new table column

1. Add entry to `ui-config.json` → `table.columns[]`:
   ```json
   { "key": "priority", "label": "Priority", "sortable": true, "renderer": "truncate" }
   ```
2. If you need a new renderer type, add a `case` in `OperationalView.tsx` → `renderCell()`.

### Add a new filter group

1. Add entry to `ui-config.json` → `filters[]`:
   ```json
   { "key": "priority", "label": "Priority", "type": "multi-dropdown", "optionsKey": "priority" }
   ```
2. Add the options list to `ui-config.json` → `options.priority[]`.
3. Add `priority` array to `DefectFilters` type in `types/index.ts` and `EMPTY_FILTERS`.
4. Add priority filter logic to `filterDefects()` in `utils/index.ts`.

### Add a new form field

1. Add to `ui-config.json` → `form.fields[]`:
   ```json
   { "key": "priority", "label": "Priority", "type": "select", "optionsKey": "priority", "colSpan": 1 }
   ```
2. Ensure `priority` has options in `ui-config.json` → `options.priority[]`.
3. The `DefectFormModal` will render it automatically.

### Add a new chart

1. Add entry to `ui-config.json` → `charts.cards[]`.
2. Add the chart JSX in `VisualsRow.tsx` — place a `<VisualCard>` with your Recharts component inside.

### Change a label or color

Edit `ui-config.json` only — no component code changes needed.

### Add a new timeline stage

1. Add to `ui-config.json` → `timeline.stages[]`:
   ```json
   { "id": "verified", "label": "Verified", "statuses": ["Verified", "Approved"] }
   ```
2. Add the new status value to `DefectStatus` in `types/index.ts`.

---

*Last updated: April 2026 · Build: `Compiled successfully.` · Zero warnings*

---

## 13. Styling System

### 13.1 Styling Approach

The app uses a **two-layer styling architecture**:

| Layer | Technology | Scope |
|---|---|---|
| **Global design tokens** | CSS custom properties in `src/index.css` | App-wide — colors, typography, spacing, shadows |
| **Component styles** | CSS Modules (`.module.css` per component) | Scoped to one component — no class collisions |

There is **no Tailwind, no styled-components, no CSS-in-JS**. All styles are pure CSS consuming the token variables via `var(--token-name)`. This keeps styles predictable, tree-shakeable, and easy to theme.

**File map:**

| File | What it styles |
|---|---|
| `src/index.css` | `:root` token declarations, CSS reset, `body`, `html`, `button/input` focus rings |
| `src/App.module.css` | Header, logo, title, command bar, stats badge, Add button |
| `src/components/dashboard/OperationalView.module.css` | Table, headers, rows, badges, action buttons, pagination |
| `src/components/dashboard/VisualsRow.module.css` | Chart strip, scroll buttons, settings popover |
| `src/components/defects/DefectFilters.module.css` | Filter bar, reset button |
| `src/components/defects/DefectFormModal.module.css` | Modal body, form fields, labels, AI suggestion strip, grid |
| `src/components/defects/DefectTimelineDrawer.module.css` | Drawer content, stage bar, progress bar, event list, detail grid |

---

### 13.2 Global Design Tokens (`index.css`)

All design tokens are declared as CSS custom properties on `:root`. Every component references these — no hardcoded color or size values exist in component CSS.

#### Surface Tokens

| Token | Value | Usage |
|---|---|---|
| `--bg` | `#F8FAFC` | Page background |
| `--surface` | `#FFFFFF` | Cards, modals, table, drawer |
| `--surface-subtle` | `#F8FAFC` | Table header, modal footer, pagination bar |
| `--surface-muted` | `#F1F5F9` | Env pills, defect ID chip, input backgrounds on focus |
| `--border` | `#E2E8F0` | Card borders, table borders, input borders |
| `--border-light` | `#F1F5F9` | Row dividers, section separators |

#### Text Tokens

| Token | Value | Usage |
|---|---|---|
| `--text-primary` | `#0F172A` | Headings, defect title, form input text |
| `--text-secondary` | `#334155` | Table body text, label text, stats |
| `--text-muted` | `#94A3B8` | Table column headers, defect IDs, empty state, timestamps |
| `--text-disabled` | `#CBD5E1` | Disabled inputs and buttons |

#### Accent / Primary Tokens

| Token | Value | Usage |
|---|---|---|
| `--accent` | `#6366F1` | Active state, focus rings, CTA buttons, active badges |
| `--accent-hover` | `#4F46E5` | Hover state for primary buttons |
| `--accent-active` | `#4338CA` | Pressed/active state |
| `--accent-light` | `#EEF2FF` | Hover background on buttons, AI suggestion strip |
| `--accent-fg` | `#FFFFFF` | Text on top of accent backgrounds |

#### Semantic Color Tokens

| Token | Value | Usage |
|---|---|---|
| `--success` | `#10B981` | Success toasts, verified stage dot |
| `--success-light` | `#ECFDF5` | Success badge backgrounds |
| `--success-fg` | `#065F46` | Success text on light bg |
| `--warning` | `#F59E0B` | Warning toasts, aging high severity |
| `--warning-light` | `#FFFBEB` | Warning badge backgrounds |
| `--warning-fg` | `#92400E` | Warning text on light bg |
| `--danger` | `#EF4444` | Delete button, required asterisk, error messages |
| `--danger-light` | `#FEF2F2` | Danger button hover bg, error field bg |
| `--danger-fg` | `#991B1B` | Danger text on light bg |
| `--info` | `#3B82F6` | Info toasts |
| `--info-light` | `#EFF6FF` | Info badge backgrounds |
| `--info-fg` | `#1E40AF` | Info text on light bg |

---

### 13.3 Typography System

#### Font Stack

```css
body {
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto,
               'Helvetica Neue', Arial, sans-serif;
}

/* Monospace — used for Defect IDs, code */
code, .tdId, .defectId {
  font-family: 'Courier New', Menlo, Monaco, Consolas, monospace;
}
```

The body font cascades through the system font stack — no web font downloads. This ensures fast first paint and native rendering on all platforms (San Francisco on macOS/iOS, Segoe UI on Windows, Roboto on Android/Linux).

#### Type Scale

| Context | Size | Weight | Color token | Element |
|---|---|---|---|---|
| App title | `17px` | `800` | `--text-primary` | `<h1>` in header |
| App subtitle | `11px` | `500` | `--text-muted` | `<p>` below title |
| Page section headings | `11px` | `800` | `--text-muted` | Section titles in drawer |
| Table column headers | `11px` | `700` | `--text-muted` | `<th>` uppercase |
| Form field labels | `12px` | `700` | `--text-secondary` | uppercase + letter-spacing |
| Table body text | `13px` | `400`/`500` | `--text-secondary` | `<td>` |
| Defect title in table | `13px` | `600` | `--text-primary` | bold truncated |
| Defect ID (table) | `12px` | `700` | `--text-muted` | `font-family: monospace` |
| Assignee / Created By | `12px` | `500` | `--text-secondary` | truncated |
| Environment pill | `11px` | `600` | `--text-muted` | pill chip |
| Section title (drawer) | `11px` | `800` | `--text-muted` | `text-transform: uppercase; letter-spacing: 0.08em` |
| Drawer defect title | `16px` | `700` | `--text-primary` | |
| Drawer defect description | `13px` | `400` | `--text-secondary` | `line-height: 1.6` |
| Drawer stage labels | `9px` | `700` | `--text-muted` / `--accent` | below stage dots |
| Timeline event user | `12px` | `600` | `--text-primary` | |
| Timeline event timestamp | `11px` | `500` | `--text-muted` | |
| Pagination text | `13px` | `500` | `--text-muted` | |
| Page size label | `12px` | `500` | `--text-muted` | |
| Page buttons | `12px` | `700` | `--text-secondary` | |
| Command bar buttons | `12px` | `700` | `--text-secondary` / `--accent` | |
| Stats badge | `12px` | `700` | `--text-secondary` | |
| Add Defect button | `13px` | `700` | `#fff` | |
| Filter reset button | `12px` | `700` | `--danger` | |
| Form input text | `14px` | `500` | `--text-primary` | |
| Form error message | `11px` | `600` | `--danger` | |

#### Letter Spacing

| Context | Value |
|---|---|
| App title | `-0.02em` (tight) |
| Table column headers | `+0.05em` (wide) |
| Form labels | `+0.04em` |
| Section headings (drawer) | `+0.08em` |
| Settings popover title | `+0.05em` |

---

### 13.4 Color System

#### Status Badge Colors

Defined in both `index.css` (as CSS variables) and `ui-config.json` (`colorMaps.status`). The config JSON values are used by React at runtime; the CSS variables are legacy aliases.

| Status | Text color | Background | CSS variable |
|---|---|---|---|
| `New` | `#0EA5E9` (sky-500) | `#F0F9FF` (sky-50) | `--status-new-color` / `--status-new-bg` |
| `Assigned` | `#6366F1` (indigo-500) | `#EEF2FF` (indigo-50) | `--status-assigned-color` / `--status-assigned-bg` |
| `Open` | `#64748B` (slate-500) | `#F8FAFC` (slate-50) | `--status-open-color` / `--status-open-bg` |
| `Fix In-Progress` | `#8B5CF6` (violet-500) | `#F5F3FF` (violet-50) | `--status-fix-color` / `--status-fix-bg` |
| `Waiting for PR` | `#8B5CF6` | `#F5F3FF` | reuses fix |
| `In Verification` | `#10B981` (emerald-500) | `#ECFDF5` (emerald-50) | `--status-verify-color` / `--status-verify-bg` |
| `Verification in Progress` | `#10B981` | `#ECFDF5` | reuses verify |
| `Ready For Testing` | `#F59E0B` (amber-500) | `#FFFBEB` (amber-50) | `--status-testing-color` / `--status-testing-bg` |
| `Waiting for QA Review` | `#F59E0B` | `#FFFBEB` | reuses testing |
| `Rejected` | `#EF4444` (red-500) | `#FEF2F2` (red-50) | `--status-rejected-color` / `--status-rejected-bg` |

#### Severity Badge Colors

| Severity | Text color | Background | CSS variable |
|---|---|---|---|
| `Crash/Data Loss` | `#EF4444` (red-500) | `#FEF2F2` (red-50) | `--sev-crash-color` / `--sev-crash-bg` |
| `Major Problem` | `#F97316` (orange-500) | `#FFF7ED` (orange-50) | `--sev-major-color` / `--sev-major-bg` |
| `Minor Problem` | `#3B82F6` (blue-500) | `#EFF6FF` (blue-50) | `--sev-minor-color` / `--sev-minor-bg` |
| `Cosmetic` | `#10B981` (emerald-500) | `#ECFDF5` (emerald-50) | `--sev-cosmetic-color` / `--sev-cosmetic-bg` |
| `None` | `#64748B` (slate-500) | `#F8FAFC` (slate-50) | `--sev-none-color` / `--sev-none-bg` |

#### Chart Colors

Defined inline in `VisualsRow.tsx`:

| Chart | Color scheme |
|---|---|
| Status Pie | Pulled from `colorMaps.status[val].color` per slice |
| Severity Pie | Pulled from `colorMaps.severity[val].color` per slice |
| Environment Bar | `['#6366F1','#8B5CF6','#EC4899','#06B6D4','#10B981','#F59E0B','#EF4444']` |
| Aging Bar | Gradient: `['#EF4444','#F97316','#3B82F6','#10B981']` (crash → stale order) |
| Assignee Workload | `hsl(239, 75%, L%)` — indigo hue, lightness varies with count (72%–94%) |
| Added By Distribution | `hsl(160, 65%, L%)` — emerald hue, lightness varies with count (72%–94%) |
| Attention Required (Radar) | Stroke: `#6366F1`, fill: `rgba(99,102,241,0.15)` |
| Category / Source Pie | Static accent palette from `ChartCardConfig.colors[]` in ui-config |

---

### 13.5 Spacing, Radius & Shadow Scale

#### Border Radius Scale

| Token | Value | Usage |
|---|---|---|
| `--radius-xs` | `4px` | Env pills, settings input, page ellipsis |
| `--radius-sm` | `6px` | Form inputs, action buttons, page nav buttons, settings popover rows |
| `--radius-md` | `10px` | Logo icon, settings popover, chart popover |
| `--radius-lg` | `16px` | Cards (table, filter panel), modals, form modal footer |
| `--radius-xl` | `24px` | Large feature cards |
| `--radius-full` | `9999px` | Pills (stats badge, Add button, command bar buttons, reset button, filter count dot) |

#### Shadow Scale

| Token | Value | Usage |
|---|---|---|
| `--shadow-xs` | `0 1px 2px rgba(0,0,0,0.04)` | Header bar |
| `--shadow-sm` | `0 1px 3px rgba(0,0,0,0.06), 0 1px 2px rgba(0,0,0,0.04)` | Table card, filter panel |
| `--shadow-md` | `0 4px 16px rgba(0,0,0,0.06), 0 2px 8px rgba(0,0,0,0.04)` | Cards, chart cards |
| `--shadow-lg` | `0 8px 32px rgba(0,0,0,0.08), 0 4px 16px rgba(0,0,0,0.04)` | Scroll buttons, settings popover |
| `--shadow-xl` | `0 20px 48px rgba(0,0,0,0.12), 0 8px 24px rgba(0,0,0,0.06)` | Modals, drawer overlay |

#### Special Shadows (hardcoded)

| Element | Value |
|---|---|
| Logo icon | `0 2px 8px rgba(99,102,241,0.35)` — indigo tint |
| Add Defect button (default) | `0 2px 8px rgba(99,102,241,0.30)` |
| Add Defect button (hover) | `0 4px 16px rgba(99,102,241,0.40)` |
| Active stage dot ring | `0 0 0 4px rgba(99,102,241,0.15)` |
| Form input focus ring | `0 0 0 3px rgba(99,102,241,0.12)` |
| Form input error focus ring | `0 0 0 3px rgba(239,68,68,0.12)` |

#### Gradients

| Element | Value |
|---|---|
| Logo background | `linear-gradient(135deg, var(--accent), #818cf8)` |
| Add Defect button | `linear-gradient(135deg, var(--accent), #818cf8)` |
| Timeline progress bar | `linear-gradient(90deg, var(--accent), #818cf8)` |

---

### 13.6 Animation & Transitions

#### Transition Speed Tokens

| Token | Value | Usage |
|---|---|---|
| `--transition-fast` | `150ms ease` | Buttons hover, row hover, filter dropdowns |
| `--transition-base` | `200ms ease` | Stage dot color change, stage line fill |
| `--transition-slow` | `300ms ease` | General slow transitions |
| `--transition-drawer` | `300ms cubic-bezier(0.32, 0.72, 0, 1)` | Drawer slide-in |

#### Keyframe Animations

| Name | Duration | Easing | Used on |
|---|---|---|---|
| `pulse` | `1.4s infinite` | `ease` | Active stage dot inner circle — scale 1→1.4→1, opacity 1→0.6→1 |
| `popIn` | `150ms` | `ease` | Settings threshold popover — scale 0.95→1, translateY -4px→0, opacity 0→1 |
| Progress bar width | `600ms` | `cubic-bezier(0.34, 1.56, 0.64, 1)` | Timeline progress bar fill (spring bounce) |
| Add button | `150ms ease` | — | `translateY(-1px)` on hover, `translateY(0)` on active |

---

### 13.7 Component-Level CSS Modules

#### `App.module.css` — Header & Shell

| Class | Description |
|---|---|
| `.header` | `position: sticky; top: 0; z-index: 100` — white bg, bottom border, xs shadow |
| `.headerInner` | `max-width: 1600px; height: 60px` — flexbox space-between |
| `.logo` | `40×40px; border-radius: --radius-md` — indigo→violet gradient, indigo shadow |
| `.appTitle` | `17px / 800 / --text-primary / -0.02em` |
| `.appSubtitle` | `11px / 500 / --text-muted` — hidden on ≤768px |
| `.totalBadge` | `12px / 700 / --text-secondary` — pill shape, muted bg |
| `.addBtn` | Gradient pill, `13px / 700 / white`, lift on hover |
| `.cmdBtn` | `12px / 700` — border pill, transitions to accent on hover/active |
| `.cmdBtnActive` | Border + bg set to accent, text = accent |
| `.filterCount` | `10px / 800 / white` — 18px accent dot inside filter button |
| `.filterSummary` | `11px / 600 / --text-muted` — flex-1, truncated |

#### `OperationalView.module.css` — Table

| Class | Description |
|---|---|
| `.root` | White card with `--radius-lg`, `--border`, `--shadow-sm` |
| `.th` | `11px / 700 / --text-muted` — uppercase, `letter-spacing: 0.05em`, subtle bg |
| `.th:hover` | Color changes to `--accent` |
| `.sortActive` | `--accent` color, `font-weight: 900` |
| `.tr:hover` | Background → `--surface-subtle` |
| `.td` | `padding: 12px 14px; color: --text-secondary` |
| `.tdId` | Monospace, `12px / 700 / --text-muted` |
| `.titleText` | `13px / 600 / --text-primary` — truncated with ellipsis |
| `.assignee` | `12px / 500` — truncated |
| `.env` | `11px / 600 / --text-muted` — pill on `--surface-muted`, centered |
| `.actionBtn:hover` | `--accent-light` bg, `--accent` color + border |
| `.actionBtnDanger:hover` | `--danger-light` bg, `--danger` color + border |
| `.paginationText` | `13px / 500 / --text-muted` |
| `.pageBtn` | `12px / 700` — 32px height, border radius sm |
| `.pageBtnActive` | `--accent` bg + border, white text |
| `.pageEllipsis` | 28px square, `--text-muted`, non-interactive |

#### `VisualsRow.module.css` — Charts

| Class | Description |
|---|---|
| `.strip` | `display: flex; overflow-x: auto; scroll-snap-type: x mandatory` — hidden scrollbar |
| `.scrollBtn` | `36×36px circle; --surface bg; --shadow-lg` — absolutely positioned L/R |
| `.scrollBtn:hover` | `--accent-light` bg, `--accent` color |
| `.iconBtn` | `28×28px; --radius-sm` — settings gear trigger |
| `.settingsPopover` | `--surface; --radius-md; --shadow-lg; min-width: 200px` — `popIn` animation |
| `.settingsTitle` | `11px / 700 / --text-secondary` — uppercase |
| `.settingsLabel` | `12px / 600 / --text-secondary` |
| `.settingsInput` | `64px wide; --radius-xs; text-align: right; 12px / 700 / --text-primary` |

#### `DefectFilters.module.css` — Filter Panel

| Class | Description |
|---|---|
| `.root` | White card `--radius-lg; --border; --shadow-sm; padding: 16px` |
| `.filterBar` | `display: flex; flex-wrap: wrap; gap: 8px` |
| `.resetBtn` | `12px / 700 / --danger` — pill with danger border, hover inverts to solid danger |

#### `DefectFormModal.module.css` — Form

| Class | Description |
|---|---|
| `.body` | `padding: 24px; display: flex; flex-direction: column; gap: 20px` |
| `.footer` | `--surface-subtle; border-top: --border-light; padding: 16px 24px` — flex end |
| `.label` | `12px / 700 / --text-secondary` — uppercase, `letter-spacing: 0.04em` |
| `.required` | `--danger` asterisk |
| `.input, .textarea` | `14px / 500 / --text-primary; border: 1.5px --border; --radius-sm` |
| `.input:focus` | `border-color: --accent; box-shadow: 0 0 0 3px rgba(99,102,241,0.12)` |
| `.inputError` | `border-color: --danger` |
| `.inputError:focus` | `box-shadow: 0 0 0 3px rgba(239,68,68,0.12)` |
| `.errorMsg` | `11px / 600 / --danger` |
| `.aiSuggestion` | `--accent-light bg; 1px rgba(99,102,241,0.2) border; 12px / 500 / --accent` |
| `.formGrid` | `grid-template-columns: 1fr 1fr; gap: 16px 20px` |
| `.colSpan2` | `grid-column: span 2` — full width fields (title, description) |
| `.colSpan1` | `grid-column: span 1` — half width fields (severity, environment etc.) |

#### `DefectTimelineDrawer.module.css` — Drawer

| Class | Description |
|---|---|
| `.header` | `position: sticky; top: 0; z-index: 10` — white, bottom border |
| `.defectId` | Monospace, `11px / 700 / --text-muted` — pill chip on `--surface-muted` |
| `.defectTitle` | `16px / 700 / --text-primary; line-height: 1.4` |
| `.defectDesc` | `13px / --text-secondary; line-height: 1.6` |
| `.sectionTitle` | `11px / 800 / --text-muted` — uppercase, `letter-spacing: 0.08em` |
| `.stageDot` | `22×22px circle; --surface-muted bg; --border` |
| `.stageDone .stageDot` | `--accent` bg + border, white checkmark |
| `.stageCurrent .stageDot` | White bg, `--accent` border 2.5px, `0 0 0 4px rgba(99,102,241,0.15)` ring |
| `.stagePulse` | `8×8px; --accent; pulse animation 1.4s` |
| `.stageLine` | `2px height; --border` — connector between dots |
| `.stageLineDone` | `--accent` color filled |
| `.stageLabel` | `9px / 700 / --text-muted` — `--accent` when done or current |
| `.progressBar` | `linear-gradient(90deg, --accent, #818cf8)` — spring transition 600ms |
| `.progressPct` | `11px / 700 / --text-muted; text-align: right` |
| `.eventDot` | `10px circle; --text-muted bg; --border` |
| `.noEvents` | `13px / italic / --text-muted` |

---

### 13.8 Responsive Breakpoints

| Breakpoint | Behavior |
|---|---|
| `≤ 768px` | Header padding reduced; subtitle hidden; stats badge hidden; Add button compact |
| `≤ 640px` | Pagination stacks vertically (flex-direction: column) |
| `≤ 600px` | Form `colSpan1` collapses to full width (all fields stack single column) |
| `≤ 480px` | Logo shrinks to 32×32px; main padding 12px; `row2` grid collapses to 1 column; `formGrid` collapses |
| Table | `min-width: 860px` — horizontal scroll on small screens via `.tableWrapper { overflow-x: auto }` |
| Chart strip | Horizontally scrollable at all widths — `scroll-snap-type: x mandatory`, hidden scrollbar |

---

### 13.9 Badge Color Reference

The `<Badge>` component accepts a `variant` prop and an optional inline `style` override. Status and severity variants receive their `color` + `background` from `colorMaps` in `ui-config.json` (passed as inline `style`).

| Variant | Base styling | Color source |
|---|---|---|
| `status` | Pill shape, small padding, `font-weight: 700; font-size: 11px` | `config.colorMaps.status[val]` — `{ color, bg }` |
| `severity` | Same shape | `config.colorMaps.severity[val]` — `{ color, bg }` |
| `aging` | Pill, derived from `getAgingBucket(agingDays)` | Hardcoded in `utils.ts` per bucket severity |

**Aging badge buckets** (`utils.ts → getAgingBucket`):

| Age range | Label | Implied severity |
|---|---|---|
| 0–2 days | `Fresh` | Low (green) |
| 3–7 days | `1 Week` | Low |
| 8–14 days | `2 Weeks` | Medium (amber) |
| 15–30 days | `1 Month` | High (orange) |
| 31–60 days | `2 Months` | High |
| 60+ days | `Stale` | Critical (red) |

**Focus ring (accessibility):** All interactive elements use the global rule:
```css
button:focus-visible,
a:focus-visible,
input:focus-visible,
select:focus-visible,
textarea:focus-visible {
  outline: 2px solid var(--accent);   /* #6366F1 */
  outline-offset: 2px;
}
```
This ensures keyboard navigation is always clearly visible without affecting mouse users.


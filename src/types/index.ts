// ─── Primitive Types ───────────────────────────────────────────────────────────
export type DefectStatus =
  | 'New'
  | 'Assigned'
  | 'Open'
  | 'Fix In-Progress'
  | 'In Verification'
  | 'Ready For Testing'
  | 'Rejected'
  | 'Waiting for PR'
  | 'Verification in Progress'
  | 'Waiting for QA Review';

export type DefectSeverity = 'Crash/Data Loss' | 'Major Problem' | 'Minor Problem' | 'Cosmetic' | 'None';
export type DefectPriority = 'Resolve Immediate' | 'High Attention' | 'Normal' | 'Low';
export type DefectEnvironment = 'BCBSKS PROD' | 'DEV' | 'Info Origin PROD' | 'QA' | 'Swiss Re PROD' | 'UAT' | 'Upgrade';
export type DefectCategory = 'App' | 'Report' | 'Agent' | 'Misc.';
export type DefectSource = 'User Story' | 'Non-Prod/Prod';

// ─── Entities ─────────────────────────────────────────────────────────────────
export interface DefectEvent {
  id: string;
  status: DefectStatus;
  timestamp: string;
  user: string;
  note?: string;
}

export interface Defect {
  id: string;
  title: string;
  description: string;
  status: DefectStatus;
  severity: DefectSeverity;
  priority: DefectPriority;
  environment: DefectEnvironment;
  category: DefectCategory;
  assignee: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
  agingDays: number;
  events: DefectEvent[];
  source: DefectSource;
}

// ─── Filter State ─────────────────────────────────────────────────────────────
export interface DefectFilters {
  status: DefectStatus[];
  severity: DefectSeverity[];
  environment: DefectEnvironment[];
  category: DefectCategory[];
  assignee: string[];
  createdBy: string[];
  agingBuckets: string[];
  defectSource: DefectSource[];
}

export const EMPTY_FILTERS: DefectFilters = {
  status: [],
  severity: [],
  environment: [],
  category: [],
  assignee: [],
  createdBy: [],
  agingBuckets: [],
  defectSource: [],
};

// ─── AI Classify ─────────────────────────────────────────────────────────────
export interface AISuggestion {
  category: string;
  severity: string;
  potentialAssignee: string;
}

// ─── Filter Option ────────────────────────────────────────────────────────────
export interface FilterOption {
  value: string;
  label: string;
  count: number;
}

export interface FilterGroupConfig {
  key: keyof DefectFilters;
  label: string;
  options: string[];
  dynamic?: boolean;
}

// ─── Toast ───────────────────────────────────────────────────────────────────
export type ToastVariant = 'default' | 'success' | 'destructive';

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  variant?: ToastVariant;
  duration?: number;
}

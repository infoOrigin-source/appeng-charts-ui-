import { Defect, DefectFilters, DefectStatus, DefectSeverity } from '../types';

// ─── Mock team members ────────────────────────────────────────────────────────
export const TEAM_MEMBERS = [
  'Rushabh Joshi', 'Zinel Bhagdeo', 'Shweta Tarate', 'Purvi Bhinde',
  'Piyush Sahu', 'Sakshi Alandkar', 'Ashish Kumar Chauhan', 'Aman Gupta',
  'Khushi Bopche', 'Roshani Sahu', 'Bhushan Chaudhary', 'Pankaj Patle',
  'Megha Sharma', 'Rahul Verma', 'Siddharth Rao',
];

// ─── Filter Logic ─────────────────────────────────────────────────────────────
export function filterDefects(defects: Defect[], filters: DefectFilters): Defect[] {
  return defects.filter((d) => {
    if (filters.status.length && !filters.status.includes(d.status)) return false;
    if (filters.severity.length && !filters.severity.includes(d.severity)) return false;
    if (filters.environment.length && !filters.environment.includes(d.environment)) return false;
    if (filters.category.length && !filters.category.includes(d.category)) return false;
    if (filters.assignee.length && !filters.assignee.includes(d.assignee)) return false;
    if (filters.createdBy.length && !filters.createdBy.includes(d.createdBy)) return false;
    if (filters.defectSource.length && !filters.defectSource.includes(d.source)) return false;
    if (filters.agingBuckets.length) {
      const match = filters.agingBuckets.some((b) => {
        if (b === '0-2d') return d.agingDays <= 2;
        if (b === '3-7d') return d.agingDays > 2 && d.agingDays <= 7;
        if (b === '7+ d') return d.agingDays > 7;
        return false;
      });
      if (!match) return false;
    }
    return true;
  });
}

export function countActiveFilters(filters: DefectFilters): number {
  return Object.values(filters).reduce((acc: number, arr: any[]) => acc + (arr?.length || 0), 0);
}

export function buildFilterSummary(filters: DefectFilters): string {
  const count = countActiveFilters(filters);
  if (count === 0) return 'Active Filters: No Filters Applied';

  const fmt = (name: string) => {
    if (name === 'Unassigned') return name;
    const parts = name.split(' ');
    return parts.length > 1 ? `${parts[0]} ${parts[1][0]}.` : name;
  };

  const parts: string[] = [];
  if (filters.environment.length) parts.push(filters.environment.join(', '));
  if (filters.status.length) parts.push(filters.status.join(', '));
  if (filters.severity.length) parts.push(filters.severity.join(', '));
  if (filters.category.length) parts.push(filters.category.join(', '));
  if (filters.defectSource.length) parts.push(`Source: ${filters.defectSource.join(', ')}`);
  if (filters.agingBuckets.length) parts.push(filters.agingBuckets.join(', '));
  if (filters.assignee.length) parts.push(`Assignee: ${filters.assignee.map(fmt).join(', ')}`);
  if (filters.createdBy.length) parts.push(`Creator: ${filters.createdBy.map(fmt).join(', ')}`);

  return `Active Filters: ${parts.join(' • ')}`;
}

export function toggleFilterValue<T extends keyof DefectFilters>(
  filters: DefectFilters,
  key: T,
  value: string,
): DefectFilters {
  const current = (filters[key] || []) as string[];
  const updated = current.includes(value)
    ? current.filter((v) => v !== value)
    : [...current, value];
  return { ...filters, [key]: updated };
}

// ─── Date Formatting ──────────────────────────────────────────────────────────
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function formatDate(iso: string, fmt: 'MMM dd, yyyy' | 'MMM dd, HH:mm' | 'relative' = 'MMM dd, yyyy'): string {
  const d = new Date(iso);
  const mon = MONTHS[d.getMonth()];
  const day = String(d.getDate()).padStart(2, '0');
  if (fmt === 'relative') {
    const diff = Date.now() - d.getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return 'just now';
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h ago`;
    const days = Math.floor(hrs / 24);
    if (days < 30) return `${days}d ago`;
    return `${mon} ${day}, ${d.getFullYear()}`;
  }
  if (fmt === 'MMM dd, HH:mm') {
    const hh = String(d.getHours()).padStart(2, '0');
    const mm = String(d.getMinutes()).padStart(2, '0');
    return `${mon} ${day}, ${hh}:${mm}`;
  }
  return `${mon} ${day}, ${d.getFullYear()}`;
}

// ─── Badge Style Helpers ──────────────────────────────────────────────────────
export function getStatusStyle(status: DefectStatus): { color: string; bg: string } {
  switch (status) {
    case 'New': return { color: 'var(--status-new-color)', bg: 'var(--status-new-bg)' };
    case 'Assigned': return { color: 'var(--status-assigned-color)', bg: 'var(--status-assigned-bg)' };
    case 'Fix In-Progress':
    case 'Waiting for PR': return { color: 'var(--status-fix-color)', bg: 'var(--status-fix-bg)' };
    case 'In Verification':
    case 'Verification in Progress': return { color: 'var(--status-verify-color)', bg: 'var(--status-verify-bg)' };
    case 'Ready For Testing':
    case 'Waiting for QA Review': return { color: 'var(--status-testing-color)', bg: 'var(--status-testing-bg)' };
    case 'Open': return { color: 'var(--status-open-color)', bg: 'var(--status-open-bg)' };
    case 'Rejected': return { color: 'var(--status-rejected-color)', bg: 'var(--status-rejected-bg)' };
    default: return { color: 'var(--status-open-color)', bg: 'var(--status-open-bg)' };
  }
}

export function getSeverityStyle(severity: DefectSeverity): { color: string; bg: string } {
  switch (severity) {
    case 'Crash/Data Loss': return { color: 'var(--sev-crash-color)', bg: 'var(--sev-crash-bg)' };
    case 'Major Problem': return { color: 'var(--sev-major-color)', bg: 'var(--sev-major-bg)' };
    case 'Minor Problem': return { color: 'var(--sev-minor-color)', bg: 'var(--sev-minor-bg)' };
    case 'Cosmetic': return { color: 'var(--sev-cosmetic-color)', bg: 'var(--sev-cosmetic-bg)' };
    default: return { color: 'var(--sev-none-color)', bg: 'var(--sev-none-bg)' };
  }
}

export function getSeverityFilledStyle(severity: DefectSeverity): { color: string; bg: string } {
  switch (severity) {
    case 'Crash/Data Loss': return { color: '#fff', bg: 'var(--sev-crash-color)' };
    case 'Major Problem': return { color: '#fff', bg: 'var(--sev-major-color)' };
    case 'Minor Problem': return { color: '#fff', bg: 'var(--sev-minor-color)' };
    case 'Cosmetic': return { color: '#fff', bg: 'var(--sev-cosmetic-color)' };
    default: return { color: '#fff', bg: '#94a3b8' };
  }
}

export function getAgingBucket(agingDays: number): { label: string; bucket: string } {
  if (agingDays <= 2) return { label: '0-2 days', bucket: '0-2d' };
  if (agingDays <= 7) return { label: '3-7 days', bucket: '3-7d' };
  return { label: '7+ days', bucket: '7+ d' };
}

// ─── ID Generation ────────────────────────────────────────────────────────────
export function generateId(): string {
  return `DEF-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).substring(2, 6).toUpperCase()}`;
}

// ─── Filter option type ───────────────────────────────────────────────────────
export interface FilterOption { value: string; label: string; }

// ─── Filter group definitions (static + dynamic) ─────────────────────────────
export const STATUS_OPTIONS: FilterOption[] = [
  { value: 'New', label: 'New' },
  { value: 'Assigned', label: 'Assigned' },
  { value: 'Open', label: 'Open' },
  { value: 'Fix In-Progress', label: 'Fix In-Progress' },
  { value: 'In Verification', label: 'In Verification' },
];
export const SEVERITY_OPTIONS: FilterOption[] = [
  { value: 'Crash/Data Loss', label: 'Crash/Data Loss' },
  { value: 'Major Problem', label: 'Major Problem' },
  { value: 'Minor Problem', label: 'Minor Problem' },
  { value: 'Cosmetic', label: 'Cosmetic' },
  { value: 'None', label: 'None' },
];
export const ENVIRONMENT_OPTIONS: FilterOption[] = [
  { value: 'BCBSKS PROD', label: 'BCBSKS PROD' },
  { value: 'DEV', label: 'DEV' },
  { value: 'Info Origin PROD', label: 'Info Origin PROD' },
  { value: 'QA', label: 'QA' },
  { value: 'Swiss Re PROD', label: 'Swiss Re PROD' },
  { value: 'UAT', label: 'UAT' },
  { value: 'Upgrade', label: 'Upgrade' },
];
export const CATEGORY_OPTIONS: FilterOption[] = [
  { value: 'App', label: 'App' },
  { value: 'Report', label: 'Report' },
  { value: 'Agent', label: 'Agent' },
  { value: 'Misc.', label: 'Misc.' },
];
export const SOURCE_OPTIONS: FilterOption[] = [
  { value: 'User Story', label: 'User Story' },
  { value: 'Non-Prod/Prod', label: 'Non-Prod/Prod' },
];
export const AGING_OPTIONS: FilterOption[] = [
  { value: '0-2d', label: '0–2 days' },
  { value: '3-7d', label: '3–7 days' },
  { value: '7+ d', label: '7+ days' },
];

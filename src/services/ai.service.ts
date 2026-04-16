import { AISuggestion } from '../types';
import appConfig from '../config/app.config.json';

const KEYWORD_CATEGORY_MAP: Record<string, string> = {
  report: 'Report', chart: 'Report', pdf: 'Report', export: 'Report', print: 'Report',
  agent: 'Agent', websocket: 'Agent', batch: 'Agent', upload: 'Agent', deploy: 'Agent',
  ui: 'App', button: 'App', grid: 'App', form: 'App', navigation: 'App',
  login: 'App', search: 'App', filter: 'App', api: 'App', screen: 'App',
};

const KEYWORD_SEVERITY_MAP: Array<{ keywords: string[]; severity: string }> = [
  { keywords: ['crash', 'data loss', 'critical', 'null pointer', 'silent failure', 'corrupt', 'blank', 'fail'],   severity: 'Critical' },
  { keywords: ['timeout', 'memory', 'leak', 'permission', 'duplicate', 'concurrent', 'race'],  severity: 'High' },
  { keywords: ['delay', 'slow', 'lag', 'incorrect', 'wrong', 'missing', 'mismatch', 'broken', 'not working'],  severity: 'Medium' },
  { keywords: ['cosmetic', 'color', 'breadcrumb', 'stale', 'icon', 'truncate'],  severity: 'Low' },
];

function detectCategory(description: string): string {
  const lower = description.toLowerCase();
  for (const [keyword, category] of Object.entries(KEYWORD_CATEGORY_MAP)) {
    if (lower.includes(keyword)) return category;
  }
  return 'Misc.';
}

function detectSeverity(description: string): string {
  const lower = description.toLowerCase();
  for (const { keywords, severity } of KEYWORD_SEVERITY_MAP) {
    if (keywords.some((k) => lower.includes(k))) return severity;
  }
  return 'Medium';
}

/**
 * Mock AI classify — simulates a 1.5-second analysis delay.
 * In production, replace this with a real AI API call.
 */
export async function aiClassifyDefect(description: string): Promise<AISuggestion> {
  const delayMs = appConfig.ai.mockDelayMs;
  await new Promise((resolve) => setTimeout(resolve, delayMs));

  // Simulate a rare failure for demo purposes (currently 0%)
  if (Math.random() < 0) throw new Error('AI service unavailable');

  return {
    category: detectCategory(description),
    severity: detectSeverity(description),
    potentialAssignee: '', // real AI would suggest based on history
  };
}

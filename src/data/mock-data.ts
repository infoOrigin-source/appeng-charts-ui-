import rawDefects from './mock-defects.json';
import rawTasks from './mock-tasks.json';
import rawTestCases from './mock-test-cases.json';
import rawChangeRequests from './mock-change-requests.json';
import rawIncidents from './mock-incidents.json';
import rawRequirements from './mock-requirements.json';
import rawReleases from './mock-releases.json';
import rawRisks from './mock-risks.json';

export type MockEntityKey =
  | 'defects'
  | 'tasks'
  | 'test-cases'
  | 'change-requests'
  | 'incidents'
  | 'requirements'
  | 'releases'
  | 'risks';

// Single source of truth for all mock entity records.
export const MOCK_ENTITY_DATA: Record<MockEntityKey, any[]> = {
  defects: [...(rawDefects as any[])],
  tasks: [...(rawTasks as any[])],
  'test-cases': [...(rawTestCases as any[])],
  'change-requests': [...(rawChangeRequests as any[])],
  incidents: [...(rawIncidents as any[])],
  requirements: [...(rawRequirements as any[])],
  releases: [...(rawReleases as any[])],
  risks: [...(rawRisks as any[])],
};

const KEYWORD_CATEGORY: Record<string, string> = {
  report: 'Report', export: 'Report', pdf: 'Report', excel: 'Report',
  agent: 'Agent', producer: 'Agent', commission: 'Agent',
  ui: 'App', button: 'App', screen: 'App', grid: 'App', display: 'App',
};

const KEYWORD_SEVERITY: Record<string, string> = {
  crash: 'Crash/Data Loss', 'data loss': 'Crash/Data Loss',
  corrupt: 'Crash/Data Loss', 'not loading': 'Crash/Data Loss',
  timeout: 'Major Problem', slow: 'Major Problem',
  error: 'Major Problem', fail: 'Major Problem',
  incorrect: 'Minor Problem', wrong: 'Minor Problem',
  misalign: 'Cosmetic', overlap: 'Cosmetic', style: 'Cosmetic',
};

const TEAM = [
  'Rushabh Joshi', 'Zinel Bhagdeo', 'Shweta Tarate', 'Purvi Bhinde',
  'Piyush Sahu', 'Sakshi Alandkar', 'Ashish Kumar Chauhan', 'Aman Gupta',
  'Khushi Bopche', 'Roshani Sahu', 'Bhushan Chaudhary', 'Pankaj Patle',
  'Megha Sharma', 'Rahul Verma', 'Siddharth Rao',
];

export function classifyMockDescription(description: string) {
  const lower = description.toLowerCase();

  let category = 'App';
  for (const [kw, cat] of Object.entries(KEYWORD_CATEGORY)) {
    if (lower.includes(kw)) {
      category = cat;
      break;
    }
  }

  let severity = 'Minor Problem';
  for (const [kw, sev] of Object.entries(KEYWORD_SEVERITY)) {
    if (lower.includes(kw)) {
      severity = sev;
      break;
    }
  }

  const potentialAssignee = TEAM[Math.floor(Math.random() * TEAM.length)];
  return { category, severity, potentialAssignee };
}

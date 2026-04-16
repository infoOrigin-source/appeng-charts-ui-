import type { EntityScreenConfig } from '../types/entity-screen.types';
import defectConfigJson from './defect-entity.config.json';
import taskConfigJson from './task-entity.config.json';
import testCasesConfigJson from './test-cases-entity.config.json';
import changeRequestsConfigJson from './change-requests-entity.config.json';
import incidentsConfigJson from './incidents-entity.config.json';
import requirementsConfigJson from './requirements-entity.config.json';
import releasesConfigJson from './releases-entity.config.json';
import risksConfigJson from './risks-entity.config.json';

export type EntityKey =
  | 'defects'
  | 'tasks'
  | 'test-cases'
  | 'change-requests'
  | 'incidents'
  | 'requirements'
  | 'releases'
  | 'risks';

export interface EntityRegistryItem {
  key: EntityKey;
  label: string;
  icon: 'bug' | 'check' | 'flask' | 'git-branch' | 'alert' | 'list' | 'tag' | 'shield';
  config: EntityScreenConfig;
}

export const ENTITY_REGISTRY: EntityRegistryItem[] = [
  { key: 'defects', label: 'Defects', icon: 'bug', config: defectConfigJson as unknown as EntityScreenConfig },
  { key: 'tasks', label: 'Tasks', icon: 'check', config: taskConfigJson as unknown as EntityScreenConfig },
  { key: 'test-cases', label: 'Test Cases', icon: 'flask', config: testCasesConfigJson as unknown as EntityScreenConfig },
  { key: 'change-requests', label: 'Changes', icon: 'git-branch', config: changeRequestsConfigJson as unknown as EntityScreenConfig },
  { key: 'incidents', label: 'Incidents', icon: 'alert', config: incidentsConfigJson as unknown as EntityScreenConfig },
  { key: 'requirements', label: 'Requirements', icon: 'list', config: requirementsConfigJson as unknown as EntityScreenConfig },
  { key: 'releases', label: 'Releases', icon: 'tag', config: releasesConfigJson as unknown as EntityScreenConfig },
  { key: 'risks', label: 'Risks', icon: 'shield', config: risksConfigJson as unknown as EntityScreenConfig },
];

export const DEFAULT_ENTITY_KEY: EntityKey = ENTITY_REGISTRY[0].key;

export const ENTITY_CONFIGS: Record<EntityKey, EntityScreenConfig> = ENTITY_REGISTRY.reduce(
  (acc, item) => {
    acc[item.key] = item.config;
    return acc;
  },
  {} as Record<EntityKey, EntityScreenConfig>,
);

import type { Defect, DefectFilters as DefectFiltersType } from '../types';
import type { UIConfig } from '../types/config.types';
import type { EntityScreenConfig, FilterState } from '../types/entity-screen.types';
import { EMPTY_FILTERS } from '../types';
import { MOCK_ENTITY_DATA } from '../data/mock-data';
import uiConfigJson from '../config/ui-config.json';
import { ENTITY_CONFIGS } from '../config/entity-registry';

export const defects = MOCK_ENTITY_DATA.defects as unknown as Defect[];
export const uiConfig = uiConfigJson as unknown as UIConfig;
export const defectEntityConfig = ENTITY_CONFIGS.defects as unknown as EntityScreenConfig;
export const taskEntityConfig = ENTITY_CONFIGS.tasks as unknown as EntityScreenConfig;
export const taskItems = MOCK_ENTITY_DATA.tasks as unknown as Record<string, any>[];

export const defaultDefectFilters: DefectFiltersType = { ...EMPTY_FILTERS };

export const activeDefectFilters: DefectFiltersType = {
  ...EMPTY_FILTERS,
  status: ['Assigned', 'Open'],
  severity: ['Major Problem'],
  environment: ['QA', 'DEV'],
  category: ['App'],
};

export function buildEntityFilters(config: EntityScreenConfig, seed: Partial<FilterState> = {}): FilterState {
  const next: FilterState = {};
  for (const key of config.filters.groups) {
    next[key] = seed[key] ?? [];
  }
  return next;
}

export const defectEntityFilters = buildEntityFilters(defectEntityConfig, {
  status: ['Assigned', 'Open'],
  severity: ['Major Problem'],
});

export function sample<T>(items: T[], count: number): T[] {
  return items.slice(0, count);
}

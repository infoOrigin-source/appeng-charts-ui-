import { useMemo } from 'react';
import { ENTITY_REGISTRY, type EntityKey } from '../config/entity-registry';
import { getNavIcon } from '../components/nav/nav-icons';

export interface EntityTab {
  key: EntityKey;
  label: string;
  icon: React.ReactNode;
}

export function useEntityTabs(): EntityTab[] {
  return useMemo(
    () =>
      ENTITY_REGISTRY.map((item) => ({
        key: item.key,
        label: item.label,
        icon: getNavIcon(item.icon),
      })),
    [],
  );
}

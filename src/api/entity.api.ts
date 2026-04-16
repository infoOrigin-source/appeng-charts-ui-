/**
 * entity.api.ts
 * Generic CRUD factory driven entirely by EntityScreenConfig.api.endpoints.
 * Import this once per EntityScreen; the mock adapter is registered as a side effect.
 */
import client from './api.client';
import './mock.adapter'; // registers the mock interceptor (idempotent module import)
import type { ApiEndpoints } from '../types/entity-screen.types';

/** Parse "METHOD /path/:id" into just the path, substituting :id when provided. */
function resolveUrl(spec: string, id?: string): string {
  // spec format: "GET /defects" or "PUT /defects/:id"
  const parts = spec.trim().split(/\s+/);
  const path  = parts.slice(1).join(' '); // drop the METHOD token
  return id ? path.replace(':id', encodeURIComponent(id)) : path;
}

export function createEntityApi(endpoints: ApiEndpoints) {
  return {
    list<T>(): Promise<T[]> {
      return client.get<T[]>(resolveUrl(endpoints.list)).then((r) => r.data);
    },
    create<T>(item: Partial<T>): Promise<T> {
      return client.post<T>(resolveUrl(endpoints.create), item).then((r) => r.data);
    },
    update<T>(id: string, item: Partial<T>): Promise<T> {
      return client.put<T>(resolveUrl(endpoints.update, id), item).then((r) => r.data);
    },
    remove(id: string): Promise<void> {
      return client.delete(resolveUrl(endpoints.delete, id)).then(() => undefined);
    },
  };
}

export type EntityApi = ReturnType<typeof createEntityApi>;

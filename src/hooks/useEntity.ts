import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { createEntityApi }   from '../api/entity.api';
import type { EntityScreenConfig, UseEntityResult } from '../types/entity-screen.types';

/**
 * useEntity<T>
 * Generic data-fetch + optimistic CRUD hook.
 * Driven entirely by config — swap configs to switch between entities.
 */
export function useEntity<T extends Record<string, any>>(
  config: EntityScreenConfig,
): UseEntityResult<T> {
  const [items,    setItems]   = useState<T[]>([]);
  const [loading,  setLoading] = useState(true);
  const [mutating, setMutating] = useState(false);
  const [error,    setError]   = useState<string | null>(null);
  // Increment to re-trigger the load effect (refetch)
  const fetchCountRef = useRef(0);
  const [fetchTick, setFetchTick] = useState(0);

  // Stable API reference — recreated only when the entity key changes
  // (which happens when config switches, e.g. defects → tasks)
  const api = useMemo(
    () => createEntityApi(config.api.endpoints),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [config.entity.key],
  );

  // ── Initial load ────────────────────────────────────────────────────────────
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    api.list<T>()
      .then((data) => { if (!cancelled) { setItems(data); setLoading(false); } })
      .catch((err) => {
        if (!cancelled) {
          setError(err?.message ?? 'Failed to load data');
          setLoading(false);
        }
      });

    return () => { cancelled = true; };
  }, [api, fetchTick]); // fetchTick re-runs on refetch

  const refetch = useCallback(() => {
    fetchCountRef.current += 1;
    setFetchTick(fetchCountRef.current);
  }, []);

  // ── Optimistic create ───────────────────────────────────────────────────────
  const create = useCallback(async (item: Partial<T>) => {
    const idField = config.entity.idField;
    setMutating(true);
    setItems((prev) => [item as T, ...prev]);
    try {
      const saved = await api.create<T>(item);
      setItems((prev) =>
        prev.map((existing) =>
          existing[idField] === (item as T)[idField] ? saved : existing,
        ),
      );
    } catch (err: any) {
      setItems((prev) => prev.filter((existing) => existing[idField] !== (item as T)[idField]));
      throw err;
    } finally {
      setMutating(false);
    }
  }, [api, config.entity.idField]);

  // ── Optimistic update ───────────────────────────────────────────────────────
  const update = useCallback(async (id: string, item: Partial<T>) => {
    const idField = config.entity.idField;
    let snapshot: T[] = [];
    setMutating(true);

    setItems((prev) => {
      snapshot = prev;
      return prev.map((existing) =>
        existing[idField] === id ? { ...existing, ...item } : existing,
      );
    });

    try {
      const saved = await api.update<T>(id, item);
      setItems((prev) =>
        prev.map((existing) => (existing[idField] === id ? saved : existing)),
      );
    } catch (err: any) {
      setItems(snapshot);
      throw err;
    } finally {
      setMutating(false);
    }
  }, [api, config.entity.idField]);

  // ── Optimistic remove ───────────────────────────────────────────────────────
  const remove = useCallback(async (id: string) => {
    const idField = config.entity.idField;
    let snapshot: T[] = [];
    setMutating(true);

    setItems((prev) => {
      snapshot = prev;
      return prev.filter((existing) => existing[idField] !== id);
    });

    try {
      await api.remove(id);
    } catch (err: any) {
      setItems(snapshot);
      throw err;
    } finally {
      setMutating(false);
    }
  }, [api, config.entity.idField]);

  return { items, loading, mutating, error, create, update, remove, refetch };
}

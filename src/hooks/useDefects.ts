/**
 * useDefects.ts
 * Manages defect data: fetch + optimistic CRUD.
 * All mutations give immediate UI feedback then
 * reconcile with the server response.
 */
import { useState, useEffect, useCallback, useRef } from 'react';
import { defectsApi } from '../api/defects.api';
import { Defect } from '../types';

export type DataStatus = 'idle' | 'loading' | 'success' | 'error';

export interface UseDefectsResult {
  defects:       Defect[];
  status:        DataStatus;
  error:         string | null;
  reload:        () => void;
  createDefect:  (d: Defect) => Promise<void>;
  updateDefect:  (d: Defect) => Promise<void>;
  deleteDefect:  (id: string) => Promise<void>;
}

export function useDefects(): UseDefectsResult {
  const [defects, setDefects] = useState<Defect[]>([]);
  const [status,  setStatus]  = useState<DataStatus>('idle');
  const [error,   setError]   = useState<string | null>(null);
  const [tick,    setTick]    = useState(0);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => { mountedRef.current = false; };
  }, []);

  useEffect(() => {
    let cancelled = false;
    setStatus('loading');
    setError(null);

    defectsApi.getAll()
      .then((data) => {
        if (!cancelled && mountedRef.current) {
          setDefects(data);
          setStatus('success');
        }
      })
      .catch((err) => {
        if (!cancelled && mountedRef.current) {
          setStatus('error');
          setError(err?.message ?? 'Failed to load defects');
        }
      });

    return () => { cancelled = true; };
  }, [tick]);

  // Optimistic create: add immediately, reconcile on response
  const createDefect = useCallback(async (defect: Defect) => {
    setDefects((prev) => [defect, ...prev]);
    try {
      const saved = await defectsApi.create(defect);
      setDefects((prev) => prev.map((d) => (d.id === defect.id ? saved : d)));
    } catch (err: any) {
      // Rollback
      setDefects((prev) => prev.filter((d) => d.id !== defect.id));
      throw err;
    }
  }, []);

  // Optimistic update
  const updateDefect = useCallback(async (defect: Defect) => {
    setDefects((prev) => prev.map((d) => (d.id === defect.id ? defect : d)));
    try {
      const saved = await defectsApi.update(defect.id, defect);
      setDefects((prev) => prev.map((d) => (d.id === defect.id ? saved : d)));
    } catch (err: any) {
      setTick((t) => t + 1); // refetch to restore server state
      throw err;
    }
  }, []);

  // Optimistic delete
  const deleteDefect = useCallback(async (id: string) => {
    const snapshot = [...defects];
    setDefects((prev) => prev.filter((d) => d.id !== id));
    try {
      await defectsApi.remove(id);
    } catch (err: any) {
      setDefects(snapshot); // rollback
      throw err;
    }
  }, [defects]);

  return {
    defects,
    status,
    error,
    reload:       () => setTick((t) => t + 1),
    createDefect,
    updateDefect,
    deleteDefect,
  };
}

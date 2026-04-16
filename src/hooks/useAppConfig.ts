/**
 * useAppConfig.ts
 * Loads UI configuration from the API once on mount.
 * Returns the config object + loading/error states.
 * Falls back to local ui-config.json if the API fails.
 */
import { useState, useEffect, useRef } from 'react';
import { configApi } from '../api/config.api';
import { UIConfig } from '../types/config.types';
import localConfig from '../config/ui-config.json';

export type ConfigStatus = 'idle' | 'loading' | 'success' | 'error';

export interface UseAppConfigResult {
  config:  UIConfig;
  status:  ConfigStatus;
  error:   string | null;
  reload:  () => void;
}

// Cast local JSON as UIConfig — used as fallback
const FALLBACK_CONFIG = localConfig as unknown as UIConfig;

export function useAppConfig(): UseAppConfigResult {
  const [config,  setConfig]  = useState<UIConfig>(FALLBACK_CONFIG);
  const [status,  setStatus]  = useState<ConfigStatus>('idle');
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

    configApi.getUIConfig()
      .then((data) => {
        if (!cancelled && mountedRef.current) {
          setConfig(data);
          setStatus('success');
        }
      })
      .catch((err) => {
        if (!cancelled && mountedRef.current) {
          console.warn('[useAppConfig] Falling back to local config:', err?.message);
          setConfig(FALLBACK_CONFIG);
          setStatus('error');
          setError(err?.message ?? 'Failed to load config');
        }
      });

    return () => { cancelled = true; };
  }, [tick]);

  return {
    config,
    status,
    error,
    reload: () => setTick((t) => t + 1),
  };
}

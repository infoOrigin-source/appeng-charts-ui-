import React, { createContext, useCallback, useContext, useState } from 'react';
import { ToastMessage, ToastVariant } from '../types';
import { generateId } from '../utils';

// ─── Context ──────────────────────────────────────────────────────────────────
interface ToastCtx {
  toasts: ToastMessage[];
  toast: (opts: { title: string; description?: string; variant?: ToastVariant; duration?: number }) => void;
  dismiss: (id: string) => void;
}

const ToastContext = createContext<ToastCtx | null>(null);

// ─── Provider ─────────────────────────────────────────────────────────────────
export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const toast = useCallback((opts: { title: string; description?: string; variant?: ToastVariant; duration?: number }) => {
    const id = generateId();
    const duration = opts.duration ?? 4000;
    setToasts((prev) => [...prev, { id, ...opts }]);
    setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), duration);
  }, []);

  const dismiss = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  return (
    <ToastContext.Provider value={{ toasts, toast, dismiss }}>
      {children}
    </ToastContext.Provider>
  );
}

// ─── Hook ─────────────────────────────────────────────────────────────────────
export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within a ToastProvider');
  return ctx;
}

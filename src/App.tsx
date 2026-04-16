import React, { Suspense, useState } from 'react';
import { ToastProvider } from './hooks/useToast';
import { Toaster }       from './components/ui/Toast';
import { EntityScreen }  from './components/entity-screen/EntityScreen';
import ErrorBoundary     from './components/ErrorBoundary';
import {
  DEFAULT_ENTITY_KEY,
  ENTITY_CONFIGS,
  type EntityKey,
} from './config/entity-registry';
import { IconChevronLeft, IconChevronRight } from './components/nav/nav-icons';
import { useEntityTabs } from './hooks/useEntityTabs';
import styles            from './App.module.css';
// Side-effect: registers axios mock adapter for all entity routes
import './api/mock.adapter';

// ─── Shell ────────────────────────────────────────────────────────────────────

function AppShell() {
  const [activeEntity, setActiveEntity] = useState<EntityKey>(DEFAULT_ENTITY_KEY);
  const [collapsed, setCollapsed] = useState(false);
  const entityTabs = useEntityTabs();

  return (
    <div className={`${styles.shell} ${collapsed ? styles.shellCollapsed : ''}`}>

      {/* ── Sidebar ── */}
      <aside className={styles.sidebar} aria-label="Workspace navigation">
        <div className={styles.brand}>
          <span className={styles.brandMark} aria-hidden="true">◈</span>
          {!collapsed && <span className={styles.brandName}>Studio</span>}
        </div>

        <nav className={styles.nav}>
          {!collapsed && <p className={styles.navSection}>Workspace</p>}
          {entityTabs.map((tab) => (
            <button
              key={tab.key}
              className={`${styles.navItem} ${activeEntity === tab.key ? styles.navItemActive : ''}`}
              onClick={() => setActiveEntity(tab.key)}
              type="button"
              title={collapsed ? tab.label : undefined}
              aria-current={activeEntity === tab.key ? 'page' : undefined}
            >
              <span className={styles.navIcon} aria-hidden="true">{tab.icon}</span>
              {!collapsed && <span className={styles.navLabel}>{tab.label}</span>}
            </button>
          ))}
        </nav>

        <button
          className={styles.collapseBtn}
          onClick={() => setCollapsed((p) => !p)}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          type="button"
        >
          {collapsed ? <IconChevronRight /> : <IconChevronLeft />}
        </button>
      </aside>

      {/* ── Main content ── */}
      <main className={styles.main}>
        <ErrorBoundary key={activeEntity}>
          <Suspense fallback={
            <div className={styles.loadingFallback}>
              <div className={styles.loadingSpinner} aria-hidden="true" />
              <span>Loading…</span>
            </div>
          }>
            <EntityScreen key={activeEntity} config={ENTITY_CONFIGS[activeEntity]} />
          </Suspense>
        </ErrorBoundary>
      </main>

    </div>
  );
}

export default function App() {
  return (
    <ToastProvider>
      <AppShell />
      <Toaster />
    </ToastProvider>
  );
}

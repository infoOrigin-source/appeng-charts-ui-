import React, { useState, useMemo, useCallback } from 'react';
import { useEntity }               from '../../hooks/useEntity';
import { filterItems, sortItems,
         countActiveFilters, buildFilterSummary,
         generateEntityId }        from '../../utils/entity.utils';
import { useToast }                from '../../hooks/useToast';
import type {
  EntityScreenConfig,
  FilterState,
  SortState,
}                                  from '../../types/entity-screen.types';
import { EntityCharts }            from './EntityCharts';
import { EntityFilters }           from './EntityFilters';
import { EntityFormModal }         from './EntityFormModal';
import { EntityTable }             from './EntityTable';
import { EntityTimelineDrawer }    from './EntityTimelineDrawer';
import styles                      from './EntityScreen.module.css';

// ─── Props ───────────────────────────────────────────────────────────────────

interface EntityScreenProps {
  config: EntityScreenConfig;
}

// ─── Component ───────────────────────────────────────────────────────────────

export function EntityScreen({ config }: EntityScreenProps) {
  const { items, loading, mutating, error, create, update, remove, refetch } =
    useEntity<Record<string, any>>(config);
  const { toast } = useToast();

  // ── Local UI state ──────────────────────────────────────────────────────
  const [filters, setFilters] = useState<FilterState>(() =>
    Object.fromEntries(config.filters.groups.map((k) => [k, []])),
  );

  const [sort, setSort] = useState<SortState>({
    key: config.entity.defaultSortKey ?? config.table.columns[0],
    dir: (config.entity.defaultSortDir as 'asc' | 'desc') ?? 'asc',
  });

  const [page, setPage]         = useState(1);
  const [pageSize, setPageSize] = useState(config.table.pagination.defaultPageSize);

  // Generic tool visibility map — extensible to any number of tools
  const [toolStates, setToolStates] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {};
    for (const tool of config.commandBar?.tools ?? []) {
      initial[tool.id] = tool.defaultOn ?? false;
    }
    return initial;
  });
  const showCharts  = toolStates['charts']  ?? true;
  const showFilters = toolStates['filters'] ?? false;

  const toggleTool = useCallback(
    (id: string) => setToolStates((prev) => ({ ...prev, [id]: !prev[id] })),
    [],
  );

  const [formOpen,  setFormOpen]  = useState(false);
  const [editItem,  setEditItem]  = useState<Record<string, any> | null>(null);
  const [selectedItem, setSelectedItem] = useState<Record<string, any> | null>(null);

  // ── Derived data ────────────────────────────────────────────────────────
  const filteredItems = useMemo(
    () => filterItems(items, filters, config),
    [items, filters, config],
  );

  const sortedItems = useMemo(
    () => sortItems(filteredItems, sort),
    [filteredItems, sort],
  );

  const activeFilterCount  = useMemo(() => countActiveFilters(filters),        [filters]);
  const filterSummaryLabel = useMemo(() => buildFilterSummary(filters, config), [filters, config]);

  // ── Handlers ────────────────────────────────────────────────────────────
  const handleFilterChange = useCallback(
    (key: string, vals: string[]) => {
      setFilters((prev) => ({ ...prev, [key]: vals }));
      setPage(1);
    },
    [],
  );

  const handleFilterToggle = useCallback(
    (key: string, val: string) => {
      setFilters((prev) => {
        const cur = prev[key] ?? [];
        const next = cur.includes(val)
          ? cur.filter((v) => v !== val)
          : [...cur, val];
        return { ...prev, [key]: next };
      });
      setPage(1);
    },
    [],
  );

  const handleSortChange = useCallback(
    (key: string) => {
      setSort((prev) =>
        prev.key === key
          ? { key, dir: prev.dir === 'asc' ? 'desc' : 'asc' }
          : { key, dir: 'asc' },
      );
    },
    [],
  );

  const handleReset = useCallback(() => {
    setFilters(Object.fromEntries(config.filters.groups.map((k) => [k, []])));
    setPage(1);
  }, [config.filters.groups]);

  const handleAddNew = useCallback(() => {
    setEditItem(null);
    setFormOpen(true);
  }, []);

  const handleEdit = useCallback((item: Record<string, any>) => {
    setEditItem(item);
    setFormOpen(true);
  }, []);

  const handleDelete = useCallback(
    async (id: string) => {
      if (!window.confirm('Delete this item? This cannot be undone.')) return;
      try {
        await remove(id);
        toast({ title: `${config.entity.labelSingular} deleted`, variant: 'success' });
      } catch (err: any) {
        toast({ title: err?.message ?? 'Failed to delete', variant: 'destructive' });
      }
    },
    [remove, config.entity.labelSingular, toast],
  );

  const handleRowClick = useCallback(
    (item: Record<string, any>) => {
      if (config.timeline) setSelectedItem(item);
    },
    [config.timeline],
  );

  const handleSave = useCallback(
    async (data: Record<string, any>) => {
      const idField = config.entity.idField;
      try {
        if (editItem) {
          await update(editItem[idField], data);
          toast({ title: `${config.entity.labelSingular} updated`, variant: 'success' });
        } else {
          const newId = generateEntityId(config.entity.labelSingular);
          await create({ ...data, [idField]: newId });
          toast({ title: `${config.entity.labelSingular} created`, variant: 'success' });
        }
        setFormOpen(false);
      } catch (err: any) {
        toast({ title: err?.message ?? 'Failed to save', variant: 'destructive' });
      }
    },
    [editItem, config.entity, create, update, toast],
  );

  // ── Render ───────────────────────────────────────────────────────────────
  return (
    <div className={styles.screen}>

      {/* ── Header ──────────────────────────────────────────────────────── */}
      <header className={styles.header}>
        <div className={styles.headerLeft}>
          <span className={styles.logo} aria-hidden="true">
            {config.entity.icon ?? '◈'}
          </span>
          <div>
            <h1 className={styles.entityTitle}>{config.entity.label}</h1>
            <p className={styles.entitySubtitle}>{config.entity.description}</p>
          </div>
        </div>
        <div className={styles.headerRight}>
          <span className={styles.totalBadge}>
            {loading
              ? '…'
              : `${filteredItems.length} / ${items.length}`}
          </span>
          <button className={styles.addBtn} onClick={handleAddNew}>
            + {config.commandBar?.addLabel ?? `New ${config.entity.labelSingular}`}
          </button>
        </div>
      </header>

      {/* ── Command bar ─────────────────────────────────────────────────── */}
      <div className={styles.commandBar}>
        <div className={styles.commandLeft}>
          {config.commandBar?.tools.map((tool) => {
            const active = toolStates[tool.id] ?? false;
            return (
              <button
                key={tool.id}
                className={`${styles.cmdBtn} ${active ? styles.cmdBtnActive : ''}`}
                onClick={() => toggleTool(tool.id)}
              >
                {tool.label}
                {tool.showBadge && activeFilterCount > 0 && (
                  <span className={styles.filterCount}>{activeFilterCount}</span>
                )}
              </button>
            );
          })}
        </div>
        {activeFilterCount > 0 && (
          <div className={styles.filterSummary}>
            <span>{filterSummaryLabel}</span>
            <button className={styles.clearBtn} onClick={handleReset}>
              Clear
            </button>
          </div>
        )}
      </div>

      {/* ── Error ───────────────────────────────────────────────────────── */}
      {error && (
        <div className={styles.errorBar}>
          <span>Failed to load data — {error}</span>
          <button className={styles.retryBtn} onClick={refetch} type="button">Retry</button>
        </div>
      )}

      {/* ── Main body ───────────────────────────────────────────────────── */}
      <div className={styles.body}>
        {/* ── Filters panel ─────────────────────────────────────────────── */}
        {showFilters && (
          <EntityFilters
            config={config}
            items={items}
            filters={filters}
            onFilterChange={handleFilterChange}
            onReset={handleReset}
          />
        )}

        {/* ── Charts row ───────────────────────────────────────────────── */}
        {config.charts && showCharts && (
          <EntityCharts
            config={config}
            items={filteredItems}
            activeFilters={filters}
            onFilterToggle={handleFilterToggle}
          />
        )}

        {/* ── Table ─────────────────────────────────────────────────────── */}
        <EntityTable
          config={config}
          items={sortedItems}
          loading={loading}
          sort={sort}
          page={page}
          pageSize={pageSize}
          onSortChange={handleSortChange}
          onPageChange={setPage}
          onPageSizeChange={setPageSize}
          onEdit={handleEdit}
          onDelete={handleDelete}
          onRowClick={config.timeline ? handleRowClick : undefined}
        />
      </div>

      {/* ── Form modal ─────────────────────────────────────────────────── */}
      <EntityFormModal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        onSave={handleSave}
        editItem={editItem}
        config={config}
        mutating={mutating}
      />

      {/* ── Timeline drawer ─────────────────────────────────────────────── */}
      {config.timeline && (
        <EntityTimelineDrawer
          open={!!selectedItem}
          onClose={() => setSelectedItem(null)}
          item={selectedItem ?? {}}
          config={config}
        />
      )}
    </div>
  );
}

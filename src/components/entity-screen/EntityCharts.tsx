import React, { useRef, useCallback } from 'react';
import {
  PieChart, Pie, Cell, BarChart, Bar,
  XAxis, YAxis, Tooltip, ResponsiveContainer,
  LineChart, Line, AreaChart, Area, CartesianGrid,
} from 'recharts';
import type {
  EntityScreenConfig,
  ChartCard,
  FilterState,
} from '../../types/entity-screen.types';
import {
  aggregateByField,
  aggregateByBuckets,
  groupByTime,
  buildStackedAreaData,
  buildHistogramBins,
  buildHeatmapMatrix,
  computeKpi,
} from '../../utils/entity.utils';
import styles from './EntityCharts.module.css';

// â”€â”€â”€ Colour palettes â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
const PALETTE = [
  '#818cf8','#34d399','#60a5fa','#fbbf24','#f87171',
  '#a78bfa','#2dd4bf','#fb923c','#e879f9','#94a3b8',
];
const INDIGO_SCALE  = ['#e0e7ff','#c7d2fe','#a5b4fc','#818cf8','#6366f1','#4f46e5','#4338ca'];
const EMERALD_SCALE = ['#d1fae5','#a7f3d0','#6ee7b7','#34d399','#10b981','#059669','#047857'];

const TOOLTIP_STYLE = {
  fontSize: 12, borderRadius: 6,
  border: '1px solid var(--border)', background: 'var(--surface)',
};

function resolveColors(
  card: ChartCard,
  names: string[],
  colorMap?: Record<string, { color: string; bg: string }>,
): string[] {
  if (colorMap) return names.map((n, i) => colorMap[n]?.color ?? PALETTE[i % PALETTE.length]);
  if (card.colorScheme === 'indigo')  return names.map((_, i) => INDIGO_SCALE[i % INDIGO_SCALE.length]);
  if (card.colorScheme === 'emerald') return names.map((_, i) => EMERALD_SCALE[i % EMERALD_SCALE.length]);
  if (card.colors?.length) return names.map((_, i) => card.colors![i % card.colors!.length]);
  return names.map((_, i) => PALETTE[i % PALETTE.length]);
}

function heatmapCellColor(value: number, max: number): string {
  if (value === 0 || max === 0) return '#f1f5f9';
  const r = value / max;
  if (r < 0.2)  return '#dbeafe';
  if (r < 0.4)  return '#93c5fd';
  if (r < 0.6)  return '#818cf8';
  if (r < 0.8)  return '#6366f1';
  return '#4338ca';
}

function formatKpiValue(value: number, format?: string): string {
  if (format === 'percent')  return `${Math.round(value)}%`;
  if (format === 'duration') {
    if (value < 1000)  return `${Math.round(value)} ms`;
    if (value < 60000) return `${(value / 1000).toFixed(1)} s`;
    return `${(value / 60000).toFixed(1)} min`;
  }
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1)}M`;
  if (value >= 1_000)     return `${(value / 1_000).toFixed(1)}k`;
  return String(Math.round(value));
}

// â”€â”€â”€ Props â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

interface EntityChartsProps {
  items:         Record<string, any>[];
  config:        EntityScreenConfig;
  activeFilters: FilterState;
  onFilterToggle: (key: string, value: string) => void;
}

interface CardProps {
  card:           ChartCard;
  items:          Record<string, any>[];
  config:         EntityScreenConfig;
  activeFilters:  FilterState;
  onFilterToggle: (key: string, value: string) => void;
}

// â”€â”€â”€ Chart card renderer â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

function ChartCardPanel({ card, items, config, activeFilters, onFilterToggle }: CardProps) {
  const handleClick = useCallback(
    (entry: { name?: string }) => {
      if (card.filterKey && entry.name != null) onFilterToggle(card.filterKey, entry.name);
    },
    [card.filterKey, onFilterToggle],
  );

  const cardStyle = { minWidth: card.minWidth ?? 260, maxWidth: card.maxWidth ?? 360 };

  // â”€â”€ KPI Card â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  if (card.type === 'kpi-card') {
    const value     = computeKpi(items, card.kpi?.aggregation ?? 'count', card.kpi?.field);
    const formatted = formatKpiValue(value, card.kpi?.format);
    const theme     = card.kpi?.colorTheme ?? '#6366f1';
    return (
      <div className={styles.card} style={{ minWidth: card.minWidth ?? 160, maxWidth: card.maxWidth ?? 210 }}>
        <p className={styles.cardTitle}>{card.title}</p>
        <div className={styles.kpiCard}>
          {card.kpi?.icon && (
            <div className={styles.kpiIcon} style={{ background: `${theme}22`, color: theme }}>
              {card.kpi.icon}
            </div>
          )}
          <div className={styles.kpiValue} style={{ color: theme }}>{formatted}</div>
          {card.kpi?.subtitle && <div className={styles.kpiSubtitle}>{card.kpi.subtitle}</div>}
        </div>
      </div>
    );
  }

  // â”€â”€ Chart Table â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  if (card.type === 'chart-table') {
    const fields   = card.tableFields ?? [];
    const rows     = items.slice(0, card.tableMaxRows ?? 6);
    return (
      <div className={styles.card} style={{ minWidth: card.minWidth ?? 340, maxWidth: card.maxWidth ?? 520 }}>
        <p className={styles.cardTitle}>{card.title}</p>
        <div className={styles.chartTableWrapper}>
          <table className={styles.chartTable}>
            <thead>
              <tr>
                {fields.map((f) => {
                  const sf = config.schema.find((s) => s.key === f);
                  return <th key={f}>{sf?.label ?? f}</th>;
                })}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, i) => (
                <tr key={row[config.entity.idField] ?? i}>
                  {fields.map((f) => (
                    <td key={f} title={String(row[f] ?? '')}>{String(row[f] ?? 'â€“')}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  // â”€â”€ Heatmap â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  if (card.type === 'heatmap') {
    const rowField = card.heatmapRowField ?? card.dataKey;
    const colField = card.heatmapColField ?? card.dataKey;
    const matrix   = buildHeatmapMatrix(items, rowField, colField);
    return (
      <div className={styles.card} style={{ minWidth: card.minWidth ?? 340, maxWidth: card.maxWidth ?? 520 }}>
        <p className={styles.cardTitle}>{card.title}</p>
        {matrix.rows.length === 0 ? (
          <div className={styles.empty}>No data</div>
        ) : (
          <div className={styles.heatmapScroll}>
            <div
              className={styles.heatmapGrid}
              style={{ gridTemplateColumns: `auto ${matrix.cols.map(() => '1fr').join(' ')}` }}
            >
              <div className={styles.heatmapHeaderCell} />
              {matrix.cols.map((col) => (
                <div key={col} className={styles.heatmapHeaderCell} title={col}>
                  {col.length > 9 ? col.slice(0, 8) + 'â€¦' : col}
                </div>
              ))}
              {matrix.rows.map((row) => (
                <React.Fragment key={row}>
                  <div className={styles.heatmapRowLabel} title={row}>
                    {row.length > 12 ? row.slice(0, 11) + 'â€¦' : row}
                  </div>
                  {matrix.cols.map((col) => {
                    const cell  = matrix.cells.find((c) => c.row === row && c.col === col);
                    const val   = cell?.value ?? 0;
                    const bg    = heatmapCellColor(val, matrix.max);
                    const light = val === 0 || matrix.max === 0 || val / matrix.max < 0.5;
                    return (
                      <div
                        key={col}
                        className={styles.heatmapCell}
                        style={{ background: bg, color: light ? '#1e293b' : '#fff' }}
                        title={`${row} Ã— ${col}: ${val}`}
                      >
                        {val > 0 ? val : ''}
                      </div>
                    );
                  })}
                </React.Fragment>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  // â”€â”€ Histogram â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  if (card.type === 'histogram') {
    const histField = card.histogramField ?? card.dataKey;
    const bins      = buildHistogramBins(items, histField, card.histogramBins ?? 8);
    const barColor  = card.colors?.[0] ?? '#818cf8';
    return (
      <div className={styles.card} style={cardStyle}>
        <p className={styles.cardTitle}>{card.title}</p>
        {bins.length === 0 ? <div className={styles.empty}>No data</div> : (
          <ResponsiveContainer width="100%" height={190}>
            <BarChart data={bins} margin={{ top: 4, right: 4, left: -20, bottom: 28 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
              <XAxis
                dataKey="range"
                tick={{ fontSize: 10, fill: 'var(--text-muted)' }}
                angle={-35}
                textAnchor="end"
                interval={0}
              />
              <YAxis tick={{ fontSize: 11, fill: 'var(--text-muted)' }} allowDecimals={false} />
              <Tooltip contentStyle={TOOLTIP_STYLE} />
              <Bar dataKey="count" fill={barColor} radius={[3, 3, 0, 0]} name="Count" />
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>
    );
  }

  // â”€â”€ Line Chart â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  if (card.type === 'line') {
    const timeField   = card.timeField ?? 'createdAt';
    const granularity = card.timeGranularity ?? 'month';
    const lineData    = groupByTime(items, timeField, granularity);
    const lineColor   = card.colors?.[0] ?? '#818cf8';
    return (
      <div className={styles.card} style={cardStyle}>
        <p className={styles.cardTitle}>{card.title}</p>
        {lineData.length === 0 ? <div className={styles.empty}>No data</div> : (
          <ResponsiveContainer width="100%" height={190}>
            <LineChart data={lineData} margin={{ top: 8, right: 16, left: -20, bottom: 4 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
              <XAxis dataKey="period" tick={{ fontSize: 11, fill: 'var(--text-muted)' }} />
              <YAxis tick={{ fontSize: 11, fill: 'var(--text-muted)' }} allowDecimals={false} />
              <Tooltip contentStyle={TOOLTIP_STYLE} />
              <Line
                type="monotone"
                dataKey="count"
                stroke={lineColor}
                strokeWidth={2}
                dot={{ fill: lineColor, stroke: 'var(--surface)', strokeWidth: 2, r: 4 }}
                activeDot={{ r: 6 }}
                name={card.title}
              />
            </LineChart>
          </ResponsiveContainer>
        )}
      </div>
    );
  }

  // â”€â”€ Stacked Area â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  if (card.type === 'stacked-area') {
    const timeField    = card.timeField ?? 'createdAt';
    const stackByField = card.stackByField ?? card.dataKey;
    const granularity  = card.timeGranularity ?? 'month';
    const areaData     = buildStackedAreaData(items, timeField, stackByField, granularity);
    const stackKeys    = areaData.length > 0
      ? Object.keys(areaData[0]).filter((k) => k !== 'period')
      : [];
    const colors = resolveColors(card, stackKeys);
    return (
      <div className={styles.card} style={{ minWidth: card.minWidth ?? 300, maxWidth: card.maxWidth ?? 440 }}>
        <p className={styles.cardTitle}>{card.title}</p>
        {areaData.length === 0 ? <div className={styles.empty}>No data</div> : (
          <>
            <ResponsiveContainer width="100%" height={190}>
              <AreaChart data={areaData} margin={{ top: 8, right: 16, left: -20, bottom: 4 }}>
                <defs>
                  {stackKeys.map((key, i) => (
                    <linearGradient key={key} id={`sg-${card.id}-${i}`} x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%"  stopColor={colors[i]} stopOpacity={0.55} />
                      <stop offset="95%" stopColor={colors[i]} stopOpacity={0.05} />
                    </linearGradient>
                  ))}
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                <XAxis dataKey="period" tick={{ fontSize: 11, fill: 'var(--text-muted)' }} />
                <YAxis tick={{ fontSize: 11, fill: 'var(--text-muted)' }} allowDecimals={false} />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                {stackKeys.map((key, i) => (
                  <Area
                    key={key}
                    type="monotone"
                    dataKey={key}
                    stackId="a"
                    stroke={colors[i]}
                    strokeWidth={1.5}
                    fill={`url(#sg-${card.id}-${i})`}
                    name={key}
                  />
                ))}
              </AreaChart>
            </ResponsiveContainer>
            <div className={styles.legend}>
              {stackKeys.map((key, i) => (
                <span key={key} className={styles.legendItem} title={key}>
                  <span className={styles.legendDot} style={{ background: colors[i] }} />
                  <span className={styles.legendLabel}>{key}</span>
                </span>
              ))}
            </div>
          </>
        )}
      </div>
    );
  }

  // â”€â”€ Donut â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  if (card.type === 'donut') {
    const schemaField   = config.schema.find((f) => f.key === card.dataKey);
    const isRangeBucket = schemaField?.filterType === 'range-bucket';
    const rawData       = isRangeBucket && schemaField?.buckets
      ? aggregateByBuckets(items, schemaField.rangeKey ?? schemaField.key, schemaField.buckets)
      : aggregateByField(items, card.dataKey, config.colorMaps?.[card.dataKey]);
    const data     = card.maxRows ? rawData.slice(0, card.maxRows) : rawData;
    const colorMap = config.colorMaps?.[card.dataKey];
    const colors   = resolveColors(card, data.map((d) => d.name), colorMap);
    const total    = data.reduce((s, d) => s + d.value, 0);
    return (
      <div className={styles.card} style={cardStyle}>
        <p className={styles.cardTitle}>{card.title}</p>
        {data.length === 0 ? <div className={styles.empty}>No data</div> : (
          <>
            <div style={{ position: 'relative' }}>
              <ResponsiveContainer width="100%" height={190}>
                <PieChart>
                  <Pie
                    data={data}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={82}
                    paddingAngle={2}
                    onClick={handleClick}
                    style={{ cursor: card.filterKey ? 'pointer' : 'default' }}
                  >
                    {data.map((entry, i) => (
                      <Cell
                        key={entry.name}
                        fill={colors[i]}
                        opacity={
                          card.filterKey && activeFilters[card.filterKey]?.length > 0
                            ? activeFilters[card.filterKey]?.includes(entry.name) ? 1 : 0.35
                            : 1
                        }
                      />
                    ))}
                  </Pie>
                  <Tooltip formatter={(val, name) => [val ?? 0, name]} contentStyle={TOOLTIP_STYLE} />
                </PieChart>
              </ResponsiveContainer>
              <div className={styles.donutCenter}>
                <span className={styles.donutCenterValue}>{card.centerLabel ?? total}</span>
                <span className={styles.donutCenterSub}>total</span>
              </div>
            </div>
            <div className={styles.legend}>
              {data.map((entry, i) => (
                <span
                  key={entry.name}
                  className={styles.legendItem}
                  onClick={() => handleClick(entry)}
                  title={`${entry.name}: ${entry.value}`}
                >
                  <span className={styles.legendDot} style={{ background: colors[i] }} />
                  <span className={styles.legendLabel}>{entry.name}</span>
                  <span className={styles.legendCount}>{entry.value}</span>
                </span>
              ))}
            </div>
          </>
        )}
      </div>
    );
  }

  // â”€â”€ Pie / Bar / Horizontal-bar (existing) â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const schemaField   = config.schema.find((f) => f.key === card.dataKey);
  const isRangeBucket = schemaField?.filterType === 'range-bucket';
  const rawData       = isRangeBucket && schemaField?.buckets
    ? aggregateByBuckets(items, schemaField.rangeKey ?? schemaField.key, schemaField.buckets)
    : aggregateByField(items, card.dataKey, config.colorMaps?.[card.dataKey]);
  const data     = card.maxRows ? rawData.slice(0, card.maxRows) : rawData;
  const colorMap = config.colorMaps?.[card.dataKey];
  const colors   = resolveColors(card, data.map((d) => d.name), colorMap);

  if (data.length === 0) {
    return (
      <div className={styles.card} style={cardStyle}>
        <p className={styles.cardTitle}>{card.title}</p>
        <div className={styles.empty}>No data</div>
      </div>
    );
  }

  return (
    <div className={styles.card} style={cardStyle}>
      <p className={styles.cardTitle}>{card.title}</p>

      {card.type === 'pie' && (
        <ResponsiveContainer width="100%" height={190}>
          <PieChart>
            <Pie
              data={data}
              dataKey="value"
              nameKey="name"
              cx="50%"
              cy="50%"
              innerRadius={48}
              outerRadius={72}
              paddingAngle={2}
              onClick={handleClick}
              style={{ cursor: card.filterKey ? 'pointer' : 'default' }}
            >
              {data.map((entry, i) => (
                <Cell
                  key={entry.name}
                  fill={colors[i]}
                  opacity={
                    card.filterKey && activeFilters[card.filterKey]?.length > 0
                      ? activeFilters[card.filterKey]?.includes(entry.name) ? 1 : 0.35
                      : 1
                  }
                />
              ))}
            </Pie>
            <Tooltip formatter={(val, name) => [val ?? 0, name]} contentStyle={TOOLTIP_STYLE} />
          </PieChart>
        </ResponsiveContainer>
      )}

      {card.type === 'bar' && (
        <ResponsiveContainer width="100%" height={190}>
          <BarChart data={data} margin={{ top: 4, right: 4, left: -20, bottom: 28 }}>
            <XAxis
              dataKey="name"
              tick={{ fontSize: 11, fill: 'var(--text-muted)' }}
              angle={-35}
              textAnchor="end"
              interval={0}
            />
            <YAxis tick={{ fontSize: 11, fill: 'var(--text-muted)' }} allowDecimals={false} />
            <Tooltip contentStyle={TOOLTIP_STYLE} />
            <Bar
              dataKey="value"
              radius={[3, 3, 0, 0]}
              onClick={handleClick}
              style={{ cursor: card.filterKey ? 'pointer' : 'default' }}
            >
              {data.map((entry, i) => (
                <Cell
                  key={entry.name}
                  fill={colors[i]}
                  opacity={
                    card.filterKey && activeFilters[card.filterKey]?.length > 0
                      ? activeFilters[card.filterKey]?.includes(entry.name) ? 1 : 0.35
                      : 1
                  }
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      )}

      {card.type === 'horizontal-bar' && (
        <ResponsiveContainer width="100%" height={Math.max(120, data.length * 28 + 20)}>
          <BarChart data={data} layout="vertical" margin={{ top: 4, right: 24, left: 4, bottom: 4 }}>
            <XAxis type="number" tick={{ fontSize: 11, fill: 'var(--text-muted)' }} allowDecimals={false} />
            <YAxis
              type="category"
              dataKey="name"
              width={110}
              tick={{ fontSize: 11, fill: 'var(--text-base)' }}
            />
            <Tooltip contentStyle={TOOLTIP_STYLE} />
            <Bar
              dataKey="value"
              radius={[0, 3, 3, 0]}
              onClick={handleClick}
              style={{ cursor: card.filterKey ? 'pointer' : 'default' }}
            >
              {data.map((entry, i) => (
                <Cell
                  key={entry.name}
                  fill={colors[i]}
                  opacity={
                    card.filterKey && activeFilters[card.filterKey]?.length > 0
                      ? activeFilters[card.filterKey]?.includes(entry.name) ? 1 : 0.35
                      : 1
                  }
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      )}

      {/* Legend */}
      <div className={styles.legend}>
        {data.map((entry, i) => (
          <span
            key={entry.name}
            className={styles.legendItem}
            onClick={() => handleClick(entry)}
            title={`${entry.name}: ${entry.value}`}
          >
            <span className={styles.legendDot} style={{ background: colors[i] }} />
            <span className={styles.legendLabel}>{entry.name}</span>
            <span className={styles.legendCount}>{entry.value}</span>
          </span>
        ))}
      </div>
    </div>
  );
}

// â”€â”€â”€ Scrollable chart row â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

export function EntityCharts({ items, config, activeFilters, onFilterToggle }: EntityChartsProps) {
  const scrollRef  = useRef<HTMLDivElement>(null);
  const scrollStep = config.charts?.scrollStep ?? 420;
  const cards      = config.charts?.cards ?? [];

  const scroll = useCallback(
    (dir: -1 | 1) => scrollRef.current?.scrollBy({ left: dir * scrollStep, behavior: 'smooth' }),
    [scrollStep],
  );

  return (
    <div className={styles.root}>
      <button
        className={`${styles.scrollBtn} ${styles.scrollLeft}`}
        onClick={() => scroll(-1)}
        aria-label="Scroll charts left"
        type="button"
      >
        {'<'}
      </button>

      <div className={styles.track} ref={scrollRef}>
        {cards.map((card) => (
          <ChartCardPanel
            key={card.id}
            card={card}
            items={items}
            config={config}
            activeFilters={activeFilters}
            onFilterToggle={onFilterToggle}
          />
        ))}
      </div>

      <button
        className={`${styles.scrollBtn} ${styles.scrollRight}`}
        onClick={() => scroll(1)}
        aria-label="Scroll charts right"
        type="button"
      >
        {'>'}
      </button>
    </div>
  );
}

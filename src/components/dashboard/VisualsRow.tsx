import React, { useMemo, useRef, useState, useEffect, useCallback } from 'react';
import {
  Bar, BarChart, Cell, Pie, PieChart, ResponsiveContainer, Tooltip,
  XAxis, YAxis, CartesianGrid, Radar, RadarChart, PolarGrid, PolarAngleAxis, Legend,
} from 'recharts';
import { VisualCard } from '../charts/VisualCard';
import { Defect, DefectFilters, DefectStatus, DefectSeverity, DefectEnvironment, DefectCategory, DefectSource } from '../../types';
import { toggleFilterValue } from '../../utils';
import { UIConfig } from '../../types/config.types';
import styles from './VisualsRow.module.css';

// Cast Recharts components that have ReactNode return type issues in TS strict mode
const SafePolarAngleAxis = PolarAngleAxis as React.ComponentType<any>;
const SafePolarGrid = PolarGrid as React.ComponentType<any>;
const SafeRadar = Radar as React.ComponentType<any>;
const SafeRadarChart = RadarChart as React.ComponentType<any>;

// ─── Shared chart helpers ─────────────────────────────────────────────────────
const PIE_LABEL = ({ cx, cy, midAngle, outerRadius, value, name }: any) => {
  const RAD = Math.PI / 180;
  const r = outerRadius + 22;
  const x = cx + r * Math.cos(-midAngle * RAD);
  const y = cy + r * Math.sin(-midAngle * RAD);
  return (
    <text x={x} y={y} fill="#334155" textAnchor={x > cx ? 'start' : 'end'}
      dominantBaseline="central" fontSize={9} fontWeight={800}>
      {`${name} (${value})`}
    </text>
  );
};
const LINE_STYLE = { strokeWidth: 1, stroke: '#cbd5e1', strokeDasharray: '4 4' };
const TT_STYLE = { borderRadius: '12px', border: 'none', fontSize: '10px', fontWeight: 700, boxShadow: '0 4px 16px rgba(0,0,0,0.1)' };

// ─── Types ────────────────────────────────────────────────────────────────────
interface VisualsRowProps {
  defects: Defect[];
  activeFilters: DefectFilters;
  config: UIConfig;
  onFilterToggle: (filters: DefectFilters) => void;
}

// ─── Settings Popover for Attention Required ─────────────────────────────────
function ThresholdPopover({
  thresholds,
  onChange,
}: {
  thresholds: { crash: number; major: number; stale: number };
  onChange: (t: typeof thresholds) => void;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const h = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, []);

  return (
    <div ref={ref} style={{ position: 'relative' }}>
      <button className={styles.iconBtn} onClick={() => setOpen((v) => !v)} title="Configure thresholds" type="button">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>
      </button>
      {open && (
        <div className={styles.settingsPopover}>
          <p className={styles.settingsTitle}>Alert Thresholds (days)</p>
          {(['crash', 'major', 'stale'] as const).map((key) => (
            <div key={key} className={styles.settingsRow}>
              <label className={styles.settingsLabel}>{key.charAt(0).toUpperCase() + key.slice(1)}</label>
              <input
                type="number"
                value={thresholds[key]}
                min={0}
                className={styles.settingsInput}
                onChange={(e) => onChange({ ...thresholds, [key]: parseInt(e.target.value) || 0 })}
              />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────
export function VisualsRow({ defects, activeFilters, config, onFilterToggle }: VisualsRowProps) {
  const { scrollStep, maxAssigneeRows, maxCreatorRows, attentionThresholds } = config.charts;
  const scrollRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(true);
  const [thresholds, setThresholds] = useState({ crash: attentionThresholds.crash, major: attentionThresholds.major, stale: attentionThresholds.stale });

  const checkScroll = useCallback(() => {
    if (!scrollRef.current) return;
    setCanScrollLeft(scrollRef.current.scrollLeft > 0);
    setCanScrollRight(scrollRef.current.scrollLeft < scrollRef.current.scrollWidth - scrollRef.current.clientWidth - 10);
  }, []);

  useEffect(() => {
    checkScroll();
    window.addEventListener('resize', checkScroll);
    return () => window.removeEventListener('resize', checkScroll);
  }, [checkScroll]);

  const scroll = (dir: 'left' | 'right') => {
    scrollRef.current?.scrollBy({ left: dir === 'left' ? -scrollStep : scrollStep, behavior: 'smooth' });
    setTimeout(checkScroll, 350);
  };

  const toggle = useCallback((key: keyof DefectFilters, value: string) => {
    onFilterToggle(toggleFilterValue(activeFilters, key, value));
  }, [activeFilters, onFilterToggle]);

  // ── Chart data ──────────────────────────────────────────────────────────────
  const statusData = useMemo(() => {
    const statuses: DefectStatus[] = ['New', 'Assigned', 'Open', 'Fix In-Progress', 'In Verification'];
    const colors = ['#bae6fd', '#c7d2fe', '#fde68a', '#ddd6fe', '#a7f3d0'];
    return statuses.map((s, i) => ({ name: s, value: defects.filter((d) => d.status === s).length, color: colors[i] }));
  }, [defects]);

  const attentionData = useMemo(() => [
    { name: `Crash >${thresholds.crash}d`, value: defects.filter((d) => d.severity === 'Crash/Data Loss' && d.agingDays > thresholds.crash).length, color: '#fecaca', filterVal: 'Crash/Data Loss' },
    { name: `Major >${thresholds.major}d`, value: defects.filter((d) => d.severity === 'Major Problem' && d.agingDays > thresholds.major).length, color: '#fef08a', filterVal: 'Major Problem' },
    { name: `Stale >${thresholds.stale}d`, value: defects.filter((d) => ['Minor Problem', 'Cosmetic'].includes(d.severity) && d.agingDays > thresholds.stale).length, color: '#e0e7ff', filterVal: 'Minor Problem' },
  ], [defects, thresholds]);

  const envData = useMemo(() => {
    const envs: DefectEnvironment[] = ['BCBSKS PROD', 'DEV', 'Info Origin PROD', 'QA', 'Swiss Re PROD', 'UAT', 'Upgrade'];
    const colors = ['#c7d2fe', '#a7f3d0', '#bfdbfe', '#fde68a', '#ddd6fe', '#fbcfe8', '#e2e8f0'];
    return envs.map((e, i) => ({ name: e, value: defects.filter((d) => d.environment === e).length, color: colors[i] })).filter((e) => e.value > 0);
  }, [defects]);

  const severityData = useMemo(() => {
    const sevs: DefectSeverity[] = ['Crash/Data Loss', 'Major Problem', 'Minor Problem', 'Cosmetic', 'None'];
    const short = ['Crash', 'Major', 'Minor', 'Cosmetic', 'None'];
    return sevs.map((s, i) => {
      const count = defects.filter((d) => d.severity === s).length;
      return { name: s, subject: `${short[i]} (${count})`, count };
    });
  }, [defects]);

  const ageSeverityData = useMemo(() => {
    return ['0-2d', '3-7d', '7+ d'].map((bucket) => {
      const filtered = defects.filter((d) => {
        if (bucket === '0-2d') return d.agingDays <= 2;
        if (bucket === '3-7d') return d.agingDays > 2 && d.agingDays <= 7;
        return d.agingDays > 7;
      });
      return {
        bucket,
        'Crash/Data Loss': filtered.filter((d) => d.severity === 'Crash/Data Loss').length,
        'Major Problem': filtered.filter((d) => d.severity === 'Major Problem').length,
        'Minor Problem': filtered.filter((d) => d.severity === 'Minor Problem').length,
        'Cosmetic': filtered.filter((d) => d.severity === 'Cosmetic').length,
        'None': filtered.filter((d) => d.severity === 'None').length,
      };
    });
  }, [defects]);

  const sourceData = useMemo(() => {
    const sources: DefectSource[] = ['User Story', 'Non-Prod/Prod'];
    const colors = ['#c7d2fe', '#cbd5e1'];
    return sources.map((s, i) => ({ name: s, value: defects.filter((d) => d.source === s).length, color: colors[i] }));
  }, [defects]);

  const tagData = useMemo(() => {
    const cats: DefectCategory[] = ['App', 'Report', 'Agent', 'Misc.'];
    const colors = ['#c7d2fe', '#a7f3d0', '#fde68a', '#e2e8f0'];
    return cats.map((c, i) => ({ name: c, value: defects.filter((d) => d.category === c).length, color: colors[i] }));
  }, [defects]);

  const assigneeData = useMemo(() => {
    const names = Array.from(new Set(defects.map((d) => d.assignee))).filter((a) => a !== 'Unassigned');
    const data = names.map((n) => ({ name: n, count: defects.filter((d) => d.assignee === n).length }))
      .sort((a, b) => b.count - a.count).slice(0, maxAssigneeRows);
    const max = Math.max(...data.map((d) => d.count), 1);
    return data.map((d) => ({ ...d, color: `hsl(239, 75%, ${Math.max(72, 94 - (d.count / max) * 22)}%)` }));
  }, [defects, maxAssigneeRows]);

  const addedByData = useMemo(() => {
    const creators = Array.from(new Set(defects.map((d) => d.createdBy)));
    const data = creators.map((c) => ({ name: c, count: defects.filter((d) => d.createdBy === c).length }))
      .sort((a, b) => b.count - a.count).slice(0, maxCreatorRows);
    const max = Math.max(...data.map((d) => d.count), 1);
    return data.map((d) => ({ ...d, color: `hsl(160, 65%, ${Math.max(72, 94 - (d.count / max) * 22)}%)` }));
  }, [defects, maxCreatorRows]);

  return (
    <div className={styles.container}>
      {canScrollLeft && (
        <button className={`${styles.scrollBtn} ${styles.scrollLeft}`} onClick={() => scroll('left')} aria-label="Scroll left">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><polyline points="15 18 9 12 15 6"/></svg>
        </button>
      )}
      {canScrollRight && (
        <button className={`${styles.scrollBtn} ${styles.scrollRight}`} onClick={() => scroll('right')} aria-label="Scroll right">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><polyline points="9 18 15 12 9 6"/></svg>
        </button>
      )}

      <div ref={scrollRef} onScroll={checkScroll} className={styles.strip}>

        {/* 1. Workflow Pulse */}
        <VisualCard title="Workflow Pulse" minWidth={420}>
          <ResponsiveContainer width="100%" height={230}>
            <BarChart data={statusData} layout="vertical" margin={{ left: 10, right: 50, top: 10, bottom: 0 }}>
              <XAxis type="number" hide />
              <YAxis dataKey="name" type="category" fontSize={9} fontWeight={800} axisLine={false} tickLine={false} width={120} />
              <Tooltip cursor={{ fill: '#F1F5F9' }} contentStyle={TT_STYLE} />
              <Bar dataKey="value" radius={[0, 4, 4, 0]} barSize={16}
                label={{ position: 'right', fill: '#1e293b', fontSize: 9, fontWeight: 900 }}
                onClick={(d) => d.name && toggle('status', d.name)}>
                {statusData.map((e, i) => (
                  <Cell key={i} fill={activeFilters.status.includes(e.name as DefectStatus) ? '#1e293b' : e.color} style={{ cursor: 'pointer' }} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </VisualCard>

        {/* 2. Attention Required */}
        <VisualCard title="Attention Required" minWidth={380}
          action={<ThresholdPopover thresholds={thresholds} onChange={setThresholds} />}>
          <ResponsiveContainer width="100%" height={230}>
            <PieChart margin={{ top: 10, bottom: 10, left: 10, right: 10 }}>
              <Pie data={attentionData} innerRadius={50} outerRadius={75} paddingAngle={6} dataKey="value"
                stroke="none" label={PIE_LABEL} labelLine={LINE_STYLE}>
                {attentionData.map((e, i) => (
                  <Cell key={i} fill={activeFilters.severity.includes(e.filterVal as DefectSeverity) ? '#1e293b' : e.color}
                    style={{ cursor: 'pointer' }} onClick={() => toggle('severity', e.filterVal)} />
                ))}
              </Pie>
              <Tooltip contentStyle={TT_STYLE} />
            </PieChart>
          </ResponsiveContainer>
        </VisualCard>

        {/* 3. Environment */}
        <VisualCard title="Environment" minWidth={420}>
          <ResponsiveContainer width="100%" height={235}>
            <PieChart margin={{ top: 10, bottom: 10, left: 55, right: 55 }}>
              <Pie data={envData} innerRadius={0} outerRadius={85} paddingAngle={0} dataKey="value"
                stroke="#fff" strokeWidth={1} label={PIE_LABEL} labelLine={LINE_STYLE}>
                {envData.map((e, i) => (
                  <Cell key={i} fill={activeFilters.environment.includes(e.name as DefectEnvironment) ? '#1e293b' : e.color}
                    style={{ cursor: 'pointer' }} onClick={() => toggle('environment', e.name)} />
                ))}
              </Pie>
              <Tooltip contentStyle={TT_STYLE} />
            </PieChart>
          </ResponsiveContainer>
        </VisualCard>

        {/* 4. Severity Radar */}
        <VisualCard title="Severity" minWidth={360}>
          <ResponsiveContainer width="100%" height={235}>
            <SafeRadarChart cx="50%" cy="50%" outerRadius="80%" data={severityData} margin={{ top: 10, bottom: 10, left: 60, right: 60 }}>
              <SafePolarGrid stroke="#cbd5e1" strokeOpacity={0.5} />
              <SafePolarAngleAxis dataKey="subject" fontSize={8} fontWeight={900} tick={{ fill: '#475569' }}
                onClick={(d: any) => { const sev = severityData.find((s) => s.subject === d.value); if (sev) toggle('severity', sev.name); }}
                style={{ cursor: 'pointer' }} />
              <SafeRadar name="Defects" dataKey="count" stroke="#818cf8" fill="#818cf8" fillOpacity={0.25} />
              <Tooltip contentStyle={TT_STYLE} />
            </SafeRadarChart>
          </ResponsiveContainer>
        </VisualCard>

        {/* 5. Age by Severity */}
        <VisualCard title="Age by Severity" minWidth={440}>
          <ResponsiveContainer width="100%" height={230}>
            <BarChart data={ageSeverityData} margin={{ top: 20, right: 20, left: 10, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
              <XAxis dataKey="bucket" fontSize={9} fontWeight={900} axisLine={false} tickLine={false} tick={{ fill: '#475569' }} />
              <YAxis hide />
              <Tooltip contentStyle={TT_STYLE} />
              <Legend iconType="circle" wrapperStyle={{ fontSize: '8px', fontWeight: '800', textTransform: 'uppercase', paddingTop: '8px' }} />
              {(['Crash/Data Loss', 'Major Problem', 'Minor Problem', 'Cosmetic', 'None'] as DefectSeverity[]).map((sev, si) => (
                <Bar key={sev} dataKey={sev} name={sev.split(' ')[0]}
                  fill={['#fecaca', '#fef08a', '#bae6fd', '#e0e7ff', '#e2e8f0'][si]}
                  radius={[3, 3, 0, 0]} barSize={14}
                  label={{ position: 'top', fill: '#1e293b', fontSize: 8, fontWeight: 900 }}
                  style={{ cursor: 'pointer' }}
                  onClick={(d: any) => { toggle('agingBuckets', d.bucket); toggle('severity', sev); }} />
              ))}
            </BarChart>
          </ResponsiveContainer>
        </VisualCard>

        {/* 6. Defect Source */}
        <VisualCard title="Defect Source" minWidth={380}>
          <ResponsiveContainer width="100%" height={230}>
            <PieChart margin={{ top: 15, bottom: 15, left: 50, right: 50 }}>
              <Pie data={sourceData} innerRadius={60} outerRadius={80} paddingAngle={4} dataKey="value"
                stroke="none" label={PIE_LABEL} labelLine={LINE_STYLE}>
                {sourceData.map((e, i) => (
                  <Cell key={i} fill={activeFilters.defectSource.includes(e.name as DefectSource) ? '#1e293b' : e.color}
                    style={{ cursor: 'pointer' }} onClick={() => toggle('defectSource', e.name)} />
                ))}
              </Pie>
              <Tooltip contentStyle={TT_STYLE} />
            </PieChart>
          </ResponsiveContainer>
        </VisualCard>

        {/* 7. Defect Tags */}
        <VisualCard title="Defect Tags" minWidth={340}>
          <ResponsiveContainer width="100%" height={230}>
            <BarChart data={tagData} margin={{ top: 15, bottom: 10, left: 10, right: 10 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
              <XAxis dataKey="name" fontSize={9} fontWeight={800} axisLine={false} tickLine={false} dy={5} tick={{ fill: '#475569' }} />
              <YAxis hide />
              <Tooltip cursor={{ fill: '#F1F5F9' }} contentStyle={TT_STYLE} />
              <Bar dataKey="value" radius={[4, 4, 0, 0]} barSize={32}
                label={{ position: 'top', fill: '#1e293b', fontSize: 9, fontWeight: 900 }}
                onClick={(d: any) => d.name && toggle('category', d.name)}>
                {tagData.map((e, i) => (
                  <Cell key={i} fill={activeFilters.category.includes(e.name as DefectCategory) ? '#1e293b' : e.color} style={{ cursor: 'pointer' }} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </VisualCard>

        {/* 8. Assigned To */}
        <VisualCard title="Assigned To" minWidth={420}>
          <ResponsiveContainer width="100%" height={230}>
            <BarChart data={assigneeData} layout="vertical" margin={{ left: 10, right: 60, top: 10, bottom: 0 }}>
              <XAxis type="number" hide />
              <YAxis dataKey="name" type="category" fontSize={9} fontWeight={800} axisLine={false} tickLine={false} width={130} />
              <Tooltip cursor={{ fill: '#F1F5F9' }} contentStyle={TT_STYLE} />
              <Bar dataKey="count" radius={[0, 4, 4, 0]} barSize={16}
                label={{ position: 'right', fill: '#1e293b', fontSize: 9, fontWeight: 900 }}
                onClick={(d: any) => d.name && toggle('assignee', d.name)}>
                {assigneeData.map((e, i) => (
                  <Cell key={i} fill={activeFilters.assignee.includes(e.name) ? '#1e293b' : e.color} style={{ cursor: 'pointer' }} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </VisualCard>

        {/* 9. Added By */}
        <VisualCard title="Added By" minWidth={420}>
          <ResponsiveContainer width="100%" height={230}>
            <BarChart data={addedByData} layout="vertical" margin={{ left: 10, right: 60, top: 10, bottom: 0 }}>
              <XAxis type="number" hide />
              <YAxis dataKey="name" type="category" fontSize={9} fontWeight={800} axisLine={false} tickLine={false} width={130} />
              <Tooltip cursor={{ fill: '#F1F5F9' }} contentStyle={TT_STYLE} />
              <Bar dataKey="count" radius={[0, 4, 4, 0]} barSize={16}
                label={{ position: 'right', fill: '#1e293b', fontSize: 9, fontWeight: 900 }}
                onClick={(d: any) => d.name && toggle('createdBy', d.name)}>
                {addedByData.map((e, i) => (
                  <Cell key={i} fill={activeFilters.createdBy.includes(e.name) ? '#1e293b' : e.color} style={{ cursor: 'pointer' }} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </VisualCard>

      </div>
    </div>
  );
}

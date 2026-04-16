import React, { useMemo } from 'react';
import { Defect } from '../../types';
import { Badge } from '../ui/Badge';
import { getStatusStyle, getSeverityStyle, formatDate } from '../../utils';
import { UIConfig } from '../../types/config.types';
import styles from './DefectTimelineDrawer.module.css';

interface Props {
  defect: Defect;
  config: UIConfig;
  onClose: () => void;
}

export function DefectTimelineDrawer({ defect, config, onClose }: Props) {
  const { stages, detailFields, stagesLabel, eventsLabel, detailsLabel } = config.timeline;

  // Determine active stage index from config
  const stageIdx = useMemo(() => {
    const idx = stages.findIndex((s) => s.statuses.includes(defect.status));
    return idx >= 0 ? idx : 0;
  }, [defect.status, stages]);

  const progress = Math.round(((stageIdx + 1) / stages.length) * 100);

  const sortedEvents = useMemo(
    () => [...defect.events].sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()),
    [defect.events]
  );

  return (
    <div className={styles.content}>
      {/* Sticky header */}
      <div className={styles.header}>
        <div className={styles.headerMeta}>
          <span className={styles.defectId}>{defect.id}</span>
          <Badge variant="status" style={getStatusStyle(defect.status)}>{defect.status}</Badge>
          <Badge variant="severity" style={getSeverityStyle(defect.severity)}>{defect.severity}</Badge>
        </div>
        <h2 className={styles.defectTitle}>{defect.title}</h2>
        <p className={styles.defectDesc}>{defect.description}</p>
      </div>

      {/* Lifecycle progress */}
      <div className={styles.section}>
        <h3 className={styles.sectionTitle}>{stagesLabel}</h3>
        <div className={styles.stageBar}>
          {stages.map((stage, i) => (
            <div key={stage.id} className={`${styles.stageItem} ${i <= stageIdx ? styles.stageDone : ''} ${i === stageIdx ? styles.stageCurrent : ''}`}>
              <div className={styles.stageDot}>
                {i < stageIdx && (
                  <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round"><polyline points="20 6 9 17 4 12"/></svg>
                )}
                {i === stageIdx && <div className={styles.stagePulse} />}
              </div>
              {i < stages.length - 1 && <div className={`${styles.stageLine} ${i < stageIdx ? styles.stageLineDone : ''}`} />}
              <span className={styles.stageLabel}>{stage.label}</span>
            </div>
          ))}
        </div>
        <div className={styles.progressWrap}>
          <div className={styles.progressBar} style={{ width: `${progress}%` }} />
        </div>
        <p className={styles.progressPct}>{progress}% complete</p>
      </div>

      {/* Events timeline */}
      <div className={styles.section}>
        <h3 className={styles.sectionTitle}>{eventsLabel}</h3>
        {sortedEvents.length === 0 ? (
          <p className={styles.noEvents}>No activity recorded</p>
        ) : (
          <div className={styles.timeline}>
            {sortedEvents.map((event, idx) => (
              <div key={event.id} className={`${styles.event} ${idx === 0 ? styles.eventLatest : ''}`}>
                <div className={styles.eventDotWrap}>
                  <div className={styles.eventDot} />
                  {idx < sortedEvents.length - 1 && <div className={styles.eventLine} />}
                </div>
                <div className={styles.eventBody}>
                  <div className={styles.eventHeader}>
                    <Badge variant="status" style={getStatusStyle(event.status)}>{event.status}</Badge>
                    <time className={styles.eventTime}>{formatDate(event.timestamp, 'relative')}</time>
                  </div>
                  <p className={styles.eventUser}>by {event.user}</p>
                  {event.note && <p className={styles.eventNote}>{event.note}</p>}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Details grid — fields from config */}
      <div className={styles.section}>
        <h3 className={styles.sectionTitle}>{detailsLabel}</h3>
        <dl className={styles.detailGrid}>
          {detailFields.map((df) => {
            const raw = (defect as any)[df.key];
            const val = df.format === 'date' ? formatDate(raw) : String(raw ?? '—');
            return (
              <React.Fragment key={df.key}>
                <dt>{df.label}</dt>
                <dd>{val}</dd>
              </React.Fragment>
            );
          })}
        </dl>
      </div>
    </div>
  );
}


import React from 'react';
import { Drawer }     from '../ui/Drawer';
import { formatDate } from '../../utils/entity.utils';
import type { EntityScreenConfig } from '../../types/entity-screen.types';
import styles from './EntityTimelineDrawer.module.css';

// ─── Props ────────────────────────────────────────────────────────────────────

interface EntityTimelineDrawerProps {
  open:    boolean;
  onClose: () => void;
  item:    Record<string, any>;
  config:  EntityScreenConfig;
}

// ─── Event shape ─────────────────────────────────────────────────────────────

interface EntityEvent {
  id?:       string;
  date?:     string;
  actor?:    string;
  action?:   string;
  detail?:   string;
  from?:     string;
  to?:       string;
}

// ─── Component ────────────────────────────────────────────────────────────────

export function EntityTimelineDrawer({ open, onClose, item, config }: EntityTimelineDrawerProps) {
  const tl = config.timeline;
  if (!tl) return null;

  const currentStatus: string = String(item[tl.stateField] ?? '');
  const events: EntityEvent[] = Array.isArray(item[tl.eventsField ?? '']) ? item[tl.eventsField!] : [];

  // Determine active stage index
  const activeStageIdx = tl.stages.findIndex((s) => s.statuses.includes(currentStatus));

  return (
    <Drawer open={open} onClose={onClose} title={`${config.entity.labelSingular} Timeline`}>
      <div className={styles.panel}>
        {/* Header */}
        <div className={styles.header}>
          <button className={styles.closeBtn} onClick={onClose} type="button" aria-label="Close">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
              <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
            </svg>
          </button>
          <h3 className={styles.title}>{config.entity.labelSingular} Timeline</h3>
          <p className={styles.subtitle} title={item[config.entity.idField]}>
            {item[config.entity.idField]}
          </p>
        </div>

        <div className={styles.body}>
          {/* ── Lifecycle stages ─────────────────────────────────────────── */}
          <section className={styles.section}>
            <h4 className={styles.sectionTitle}>{tl.stagesLabel ?? 'Lifecycle'}</h4>
            <div className={styles.stages}>
              {tl.stages.map((stage, idx) => {
                const isPast   = idx < activeStageIdx;
                const isCurrent= idx === activeStageIdx;
                return (
                  <div
                    key={stage.id}
                    className={`${styles.stage} ${isPast ? styles.stagePast : ''} ${isCurrent ? styles.stageCurrent : ''}`}
                  >
                    <div className={styles.stageCircle}>
                      {(isPast || isCurrent) && (
                        <svg width="8" height="8" viewBox="0 0 12 12" fill="currentColor">
                          <circle cx="6" cy="6" r="5"/>
                        </svg>
                      )}
                    </div>
                    {idx < tl.stages.length - 1 && (
                      <div className={`${styles.stageLine} ${isPast ? styles.stageLineFilled : ''}`} />
                    )}
                    <span className={styles.stageLabel}>{stage.label}</span>
                  </div>
                );
              })}
            </div>
          </section>

          {/* ── Event history ─────────────────────────────────────────────── */}
          {tl.eventsField && events.length > 0 && (
            <section className={styles.section}>
              <h4 className={styles.sectionTitle}>{tl.eventsLabel ?? 'History'}</h4>
              <div className={styles.events}>
                {events.map((ev, idx) => (
                  <div className={styles.event} key={ev.id ?? idx}>
                    <div className={styles.eventDot} />
                    <div className={styles.eventContent}>
                      <div className={styles.eventMeta}>
                        <span className={styles.eventActor}>{ev.actor ?? 'System'}</span>
                        {ev.date && (
                          <span className={styles.eventDate}>{formatDate(ev.date)}</span>
                        )}
                      </div>
                      {ev.action && (
                        <p className={styles.eventAction}>{ev.action}</p>
                      )}
                      {ev.from && ev.to && (
                        <p className={styles.eventTransition}>
                          <span className={styles.transFrom}>{ev.from}</span>
                          {' → '}
                          <span className={styles.transTo}>{ev.to}</span>
                        </p>
                      )}
                      {ev.detail && (
                        <p className={styles.eventDetail}>{ev.detail}</p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* ── Detail fields ──────────────────────────────────────────────── */}
          <section className={styles.section}>
            <h4 className={styles.sectionTitle}>{tl.detailsLabel ?? 'Details'}</h4>
            <dl className={styles.details}>
              {tl.detailFields.map((df) => {
                const raw = item[df.key];
                const val = df.format === 'date' ? formatDate(String(raw ?? '')) : String(raw ?? '–');
                return (
                  <React.Fragment key={df.key}>
                    <dt className={styles.detailKey}>{df.label}</dt>
                    <dd className={styles.detailVal}>{val}</dd>
                  </React.Fragment>
                );
              })}
            </dl>
          </section>
        </div>
      </div>
    </Drawer>
  );
}

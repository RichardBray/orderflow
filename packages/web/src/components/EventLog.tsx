import React from 'react';
import type { SSEEvent } from '../hooks/useSSE';

const eventColors: Record<string, string> = {
  started: '#3b82f6',
  stage_started: '#f59e0b',
  completed: '#10b981',
  stopped: '#64748b',
  order_success: '#10b981',
  order_error: '#ef4444',
};

export function EventLog({ events }: { events: SSEEvent[] }) {
  return (
    <div style={styles.card}>
      <h2 style={styles.heading}>Event Log</h2>
      <div style={styles.list}>
        {events.length === 0 && (
          <div style={styles.empty}>No events yet. Start a scenario or create an order.</div>
        )}
        {events.map((e, i) => {
          const eventName = e.data.event;
          const color = eventColors[eventName] || '#94a3b8';
          const time = new Date(e.timestamp).toLocaleTimeString();

          if (e.type === 'order_event') {
            return (
              <div key={i} style={styles.event}>
                <span style={{ ...styles.badge, background: color }}>{eventName}</span>
                <span style={styles.detail}>
                  {e.data.orderId
                    ? `${e.data.orderId.slice(0, 8)}... $${e.data.total?.toFixed(2) ?? '?'} → ${e.data.status}`
                    : e.data.error}
                </span>
                {e.data.source === 'manual' && <span style={styles.manual}>manual</span>}
                <span style={styles.time}>{time}</span>
              </div>
            );
          }

          return (
            <div key={i} style={styles.event}>
              <span style={{ ...styles.badge, background: color }}>{eventName}</span>
              <span style={styles.id}>{e.data.scenarioId}</span>
              {e.data.stage && <span style={styles.stage}>{e.data.stage}</span>}
              {e.data.stageIndex != null && (
                <span style={styles.progress}>
                  {e.data.stageIndex + 1}/{e.data.totalStages}
                </span>
              )}
              <span style={styles.time}>{time}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  card: {
    background: '#141a2a',
    borderRadius: 12,
    padding: 20,
    border: '1px solid #1e293b',
  },
  heading: { fontSize: 16, fontWeight: 700, marginBottom: 12 },
  list: { maxHeight: 350, overflowY: 'auto' as const },
  empty: { color: '#64748b', fontSize: 13 },
  event: {
    display: 'flex',
    alignItems: 'center',
    gap: 10,
    padding: '6px 0',
    borderBottom: '1px solid #1e293b',
    fontSize: 13,
  },
  badge: {
    fontSize: 11,
    padding: '1px 8px',
    borderRadius: 4,
    color: '#fff',
    fontWeight: 600,
    whiteSpace: 'nowrap' as const,
    flexShrink: 0,
  },
  id: { color: '#cbd5e1', flex: 1 },
  detail: { color: '#cbd5e1', flex: 1, fontFamily: 'monospace', fontSize: 12 },
  stage: { color: '#f59e0b' },
  progress: { color: '#64748b', fontSize: 11 },
  manual: {
    fontSize: 10,
    color: '#8b5cf6',
    border: '1px solid #8b5cf6',
    borderRadius: 3,
    padding: '0 4px',
  },
  time: { color: '#64748b', fontSize: 12, fontVariantNumeric: 'tabular-nums', flexShrink: 0 },
};

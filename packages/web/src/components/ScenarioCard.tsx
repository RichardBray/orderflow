import React from 'react';

interface Props {
  scenario: any;
  isActive: boolean;
  currentStage: number;
  onStart: () => void;
  onStop: () => void;
  disabled: boolean;
}

export function ScenarioCard({ scenario, isActive, currentStage, onStart, onStop, disabled }: Props) {
  return (
    <div style={{ ...styles.card, borderColor: isActive ? '#3b82f6' : '#1e293b' }}>
      <div style={styles.header}>
        <span style={styles.name}>{scenario.name}</span>
        {isActive && <span style={styles.running}>RUNNING</span>}
      </div>
      <p style={styles.desc}>{scenario.description}</p>
      {isActive && (
        <div style={styles.stages}>
          {scenario.stages.map((s: any, i: number) => (
            <span
              key={s.name}
              style={{
                ...styles.stage,
                background: i < currentStage ? '#10b981' : i === currentStage ? '#3b82f6' : '#1e293b',
              }}
            >
              {s.name}
            </span>
          ))}
        </div>
      )}
      <div style={styles.actions}>
        {isActive ? (
          <button style={styles.stopBtn} onClick={onStop}>Stop</button>
        ) : (
          <button style={styles.startBtn} onClick={onStart} disabled={disabled}>
            {disabled ? 'Another running...' : 'Start'}
          </button>
        )}
      </div>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  card: {
    background: '#141a2a',
    borderRadius: 12,
    padding: 16,
    border: '1px solid #1e293b',
  },
  header: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  name: { fontSize: 15, fontWeight: 600 },
  running: {
    fontSize: 11,
    fontWeight: 700,
    color: '#3b82f6',
    letterSpacing: 1,
  },
  desc: { fontSize: 13, color: '#94a3b8', marginBottom: 12 },
  stages: { display: 'flex', gap: 6, marginBottom: 12, flexWrap: 'wrap' as const },
  stage: {
    fontSize: 11,
    padding: '2px 8px',
    borderRadius: 4,
    color: '#e2e8f0',
  },
  actions: { display: 'flex', gap: 8 },
  startBtn: {
    background: '#3b82f6',
    color: '#fff',
    border: 'none',
    borderRadius: 6,
    padding: '6px 16px',
    fontSize: 13,
    fontWeight: 600,
    cursor: 'pointer',
  },
  stopBtn: {
    background: '#ef4444',
    color: '#fff',
    border: 'none',
    borderRadius: 6,
    padding: '6px 16px',
    fontSize: 13,
    fontWeight: 600,
    cursor: 'pointer',
  },
};

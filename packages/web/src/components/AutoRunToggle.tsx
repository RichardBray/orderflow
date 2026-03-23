import React from 'react';

interface Props {
  autoRun: boolean;
  traffic: boolean;
  onToggleAutoRun: () => void;
  onToggleTraffic: () => void;
}

export function AutoRunToggle({ autoRun, traffic, onToggleAutoRun, onToggleTraffic }: Props) {
  return (
    <div style={styles.row}>
      <button
        style={{ ...styles.btn, background: traffic ? '#10b981' : '#1e293b' }}
        onClick={onToggleTraffic}
      >
        Traffic: {traffic ? 'ON' : 'OFF'}
      </button>
      <button
        style={{ ...styles.btn, background: autoRun ? '#8b5cf6' : '#1e293b' }}
        onClick={onToggleAutoRun}
      >
        Auto-Run: {autoRun ? 'ON' : 'OFF'}
      </button>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  row: { display: 'flex', gap: 10 },
  btn: {
    color: '#fff',
    border: '1px solid #334155',
    borderRadius: 8,
    padding: '8px 20px',
    fontSize: 13,
    fontWeight: 600,
    cursor: 'pointer',
  },
};

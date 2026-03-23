import React from 'react';

const statusColors: Record<string, string> = {
  healthy: '#10b981',
  degraded: '#f59e0b',
  unhealthy: '#ef4444',
};

export function HealthStatus({ health }: { health: any }) {
  if (!health) return <div style={styles.card}>Loading health...</div>;

  const color = statusColors[health.status] || '#64748b';
  const heapMB = Math.round(health.memory.heapUsed / 1024 / 1024);

  return (
    <div style={styles.card}>
      <div style={styles.header}>
        <span style={{ ...styles.dot, background: color }} />
        <span style={styles.title}>System Health</span>
        <span style={{ ...styles.badge, background: color }}>{health.status}</span>
      </div>
      <div style={styles.grid}>
        <Stat label="Uptime" value={`${health.uptime}s`} />
        <Stat label="Heap" value={`${heapMB} MB`} />
        <Stat label="DB Pool" value={`${health.db.activeConnections}/${health.db.poolSize}`} />
        <Stat label="Disk" value={`${health.disk.usedPercent.toFixed(0)}%`} />
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div style={styles.statLabel}>{label}</div>
      <div style={styles.statValue}>{value}</div>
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
  header: {
    display: 'flex',
    alignItems: 'center',
    gap: 10,
    marginBottom: 16,
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: '50%',
  },
  title: {
    fontSize: 16,
    fontWeight: 600,
    flex: 1,
  },
  badge: {
    fontSize: 12,
    fontWeight: 600,
    padding: '2px 10px',
    borderRadius: 999,
    color: '#fff',
    textTransform: 'uppercase' as const,
  },
  grid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(4, 1fr)',
    gap: 12,
  },
  statLabel: {
    fontSize: 11,
    color: '#64748b',
    textTransform: 'uppercase' as const,
    letterSpacing: 0.5,
  },
  statValue: {
    fontSize: 18,
    fontWeight: 600,
    fontVariantNumeric: 'tabular-nums',
  },
};

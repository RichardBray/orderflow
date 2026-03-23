import React from 'react';
import { useHealth } from './hooks/useHealth';
import { useScenarios } from './hooks/useScenarios';
import { useSSE } from './hooks/useSSE';
import { HealthStatus } from './components/HealthStatus';
import { ScenarioPanel } from './components/ScenarioPanel';
import { AutoRunToggle } from './components/AutoRunToggle';
import { EventLog } from './components/EventLog';
import { CreateOrder } from './components/CreateOrder';

export function App() {
  const health = useHealth();
  const { scenarios, state, start, stop, toggleAutoRun, toggleTraffic } = useScenarios();
  const events = useSSE();

  return (
    <div style={styles.container}>
      <header style={styles.header}>
        <h1 style={styles.title}>OrderFlow</h1>
        <span style={styles.subtitle}>Observability Demo</span>
      </header>

      <div style={styles.topRow}>
        <div style={{ flex: 1 }}>
          <HealthStatus health={health} />
        </div>
        <AutoRunToggle
          autoRun={state.autoRun}
          traffic={state.traffic}
          onToggleAutoRun={toggleAutoRun}
          onToggleTraffic={toggleTraffic}
        />
      </div>

      <CreateOrder />

      <ScenarioPanel scenarios={scenarios} state={state} onStart={start} onStop={stop} />

      <EventLog events={events} />
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  container: {
    maxWidth: 960,
    margin: '0 auto',
    padding: '24px 20px',
    display: 'flex',
    flexDirection: 'column',
    gap: 24,
  },
  header: {
    display: 'flex',
    alignItems: 'baseline',
    gap: 12,
  },
  title: { fontSize: 24, fontWeight: 800 },
  subtitle: { fontSize: 14, color: '#64748b' },
  topRow: {
    display: 'flex',
    alignItems: 'flex-start',
    gap: 16,
    flexWrap: 'wrap' as const,
  },
};

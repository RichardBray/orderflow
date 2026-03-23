import React from 'react';
import { ScenarioCard } from './ScenarioCard';

interface Props {
  scenarios: any[];
  state: any;
  onStart: (id: string) => void;
  onStop: () => void;
}

export function ScenarioPanel({ scenarios, state, onStart, onStop }: Props) {
  const activeId = state.scenario?.status === 'running' ? state.scenario.scenarioId : null;

  return (
    <div>
      <h2 style={styles.heading}>Failure Scenarios</h2>
      <div style={styles.grid}>
        {scenarios.map((s) => (
          <ScenarioCard
            key={s.id}
            scenario={s}
            isActive={s.id === activeId}
            currentStage={s.id === activeId ? state.scenario.currentStage : 0}
            onStart={() => onStart(s.id)}
            onStop={onStop}
            disabled={!!activeId && s.id !== activeId}
          />
        ))}
      </div>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  heading: { fontSize: 18, fontWeight: 700, marginBottom: 16 },
  grid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))',
    gap: 12,
  },
};

import { logger } from '../logger';
import { listScenarios } from './registry';
import { startScenario, isRunning, scenarioEvents } from './engine';

let autoRunTimer: ReturnType<typeof setTimeout> | null = null;
let autoRunEnabled = false;
let scenarioIndex = 0;

const PAUSE_BETWEEN_SCENARIOS_MS = 30_000; // 30s between scenarios

export function isAutoRunning(): boolean {
  return autoRunEnabled;
}

export function startAutoRun(): void {
  if (autoRunEnabled) return;
  autoRunEnabled = true;
  scenarioIndex = 0;
  logger.info('Auto-runner started');
  scheduleNext();
}

export function stopAutoRun(): void {
  autoRunEnabled = false;
  if (autoRunTimer) {
    clearTimeout(autoRunTimer);
    autoRunTimer = null;
  }
  logger.info('Auto-runner stopped');
}

function scheduleNext() {
  if (!autoRunEnabled) return;

  // Wait for current scenario to finish before scheduling next
  if (isRunning()) {
    scenarioEvents.once('scenario_progress', (data) => {
      if (data.event === 'completed' || data.event === 'stopped') {
        autoRunTimer = setTimeout(runNext, PAUSE_BETWEEN_SCENARIOS_MS);
      }
    });
    return;
  }

  autoRunTimer = setTimeout(runNext, PAUSE_BETWEEN_SCENARIOS_MS);
}

function runNext() {
  if (!autoRunEnabled) return;

  const scenarios = listScenarios();
  if (scenarios.length === 0) return;

  const scenario = scenarios[scenarioIndex % scenarios.length];
  scenarioIndex++;

  try {
    startScenario(scenario);
    scheduleNext();
  } catch (err: any) {
    logger.error('Auto-runner failed to start scenario', {
      scenarioId: scenario.id,
      error: err.message,
    });
    scheduleNext();
  }
}

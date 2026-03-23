import { logger } from '../logger';
import { EventEmitter } from 'events';
import type { ScenarioDefinition, ScenarioState, ScenarioContext } from '@orderflow/shared';

export const scenarioEvents = new EventEmitter();

let currentState: ScenarioState | null = null;
let stageTimer: ReturnType<typeof setTimeout> | null = null;
let currentDefinition: ScenarioDefinition | null = null;
let currentContext: ScenarioContext = {};

export function getScenarioState(): ScenarioState | null {
  return currentState;
}

export function isRunning(): boolean {
  return currentState?.status === 'running';
}

export function startScenario(definition: ScenarioDefinition, ctx: ScenarioContext = {}): ScenarioState {
  if (isRunning()) {
    throw new Error(`Scenario "${currentState!.scenarioId}" is already running`);
  }

  currentDefinition = definition;
  currentContext = ctx;
  currentState = {
    scenarioId: definition.id,
    currentStage: 0,
    status: 'running',
    startedAt: new Date().toISOString(),
  };

  logger.info('Scenario started', {
    scenarioId: definition.id,
    name: definition.name,
    totalStages: definition.stages.length,
  });

  scenarioEvents.emit('scenario_progress', {
    scenarioId: definition.id,
    event: 'started',
    name: definition.name,
  });

  runStage(0);
  return currentState;
}

function runStage(index: number) {
  if (!currentState || !currentDefinition || currentState.status !== 'running') return;

  if (index >= currentDefinition.stages.length) {
    completeScenario();
    return;
  }

  const stage = currentDefinition.stages[index];
  currentState.currentStage = index;

  logger.info('Scenario stage started', {
    scenarioId: currentDefinition.id,
    stage: stage.name,
    stageIndex: index,
    durationMs: stage.durationMs,
  });

  scenarioEvents.emit('scenario_progress', {
    scenarioId: currentDefinition.id,
    event: 'stage_started',
    stage: stage.name,
    stageIndex: index,
    totalStages: currentDefinition.stages.length,
    durationMs: stage.durationMs,
  });

  stage.apply(currentContext);

  stageTimer = setTimeout(() => {
    runStage(index + 1);
  }, stage.durationMs);
}

function completeScenario() {
  if (!currentDefinition || !currentState) return;

  // Run cleanup on all stages
  for (const stage of currentDefinition.stages) {
    stage.cleanup?.(currentContext);
  }

  logger.info('Scenario completed', { scenarioId: currentDefinition.id });

  scenarioEvents.emit('scenario_progress', {
    scenarioId: currentDefinition.id,
    event: 'completed',
  });

  currentState.status = 'completed';
  currentDefinition = null;
  currentContext = {};
}

export function stopScenario(): void {
  if (!currentState || !currentDefinition) return;

  if (stageTimer) {
    clearTimeout(stageTimer);
    stageTimer = null;
  }

  for (const stage of currentDefinition.stages) {
    stage.cleanup?.(currentContext);
  }

  logger.info('Scenario stopped', { scenarioId: currentDefinition.id });

  scenarioEvents.emit('scenario_progress', {
    scenarioId: currentDefinition.id,
    event: 'stopped',
  });

  currentState.status = 'stopped';
  currentDefinition = null;
  currentContext = {};
}

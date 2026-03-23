import type { ScenarioDefinition } from '@orderflow/shared';
import { memoryLeakScenario } from './memory-leak';
import { dbExhaustionScenario } from './db-exhaustion';
import { cascadingFailureScenario } from './cascading-failure';
import { diskFillingScenario } from './disk-filling';
import { paymentTimeoutScenario } from './payment-timeout';
import { nPlusOneScenario } from './n-plus-one';

const registry = new Map<string, ScenarioDefinition>();

registry.set(memoryLeakScenario.id, memoryLeakScenario);
registry.set(dbExhaustionScenario.id, dbExhaustionScenario);
registry.set(cascadingFailureScenario.id, cascadingFailureScenario);
registry.set(diskFillingScenario.id, diskFillingScenario);
registry.set(paymentTimeoutScenario.id, paymentTimeoutScenario);
registry.set(nPlusOneScenario.id, nPlusOneScenario);

export function getScenario(id: string): ScenarioDefinition | undefined {
  return registry.get(id);
}

export function listScenarios(): ScenarioDefinition[] {
  return Array.from(registry.values());
}

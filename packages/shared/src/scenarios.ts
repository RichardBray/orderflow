export const SCENARIO_IDS = {
  MEMORY_LEAK: 'memory-leak',
  DB_EXHAUSTION: 'db-exhaustion',
  CASCADING_FAILURE: 'cascading-failure',
  DISK_FILLING: 'disk-filling',
  PAYMENT_TIMEOUT: 'payment-timeout',
  N_PLUS_ONE: 'n-plus-one',
} as const;

export type ScenarioId = (typeof SCENARIO_IDS)[keyof typeof SCENARIO_IDS];

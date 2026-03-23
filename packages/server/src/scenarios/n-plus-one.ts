import type { ScenarioDefinition } from '@orderflow/shared';
import { db } from '../simulators/database';
import { logger } from '../logger';

export const nPlusOneScenario: ScenarioDefinition = {
  id: 'n-plus-one',
  name: 'N+1 Query',
  description: 'Simulates N+1 query pattern causing excessive DB calls per request',
  stages: [
    {
      name: 'warning',
      durationMs: 15_000,
      apply() {
        db.queryLatencyMs = 15;
        logger.warn('Query count per request increasing', {
          queryLatencyMs: db.queryLatencyMs,
        });
      },
      cleanup() {
        db.reset();
      },
    },
    {
      name: 'degraded',
      durationMs: 15_000,
      apply() {
        db.queryLatencyMs = 30;
        logger.warn('N+1 pattern detected — executing query for each item', {
          queryLatencyMs: db.queryLatencyMs,
        });
      },
      cleanup() {
        db.reset();
      },
    },
    {
      name: 'critical',
      durationMs: 10_000,
      apply() {
        db.queryLatencyMs = 50;
        logger.error('N+1 queries causing severe slowdown — 50+ queries per request', {
          queryLatencyMs: db.queryLatencyMs,
        });
      },
      cleanup() {
        db.reset();
        logger.info('N+1 query pattern resolved');
      },
    },
  ],
};

import type { ScenarioDefinition } from '@orderflow/shared';
import { db } from '../simulators/database';
import { logger } from '../logger';

export const dbExhaustionScenario: ScenarioDefinition = {
  id: 'db-exhaustion',
  name: 'DB Connection Exhaustion',
  description: 'Gradually exhausts the database connection pool until queries fail',
  stages: [
    {
      name: 'warning',
      durationMs: 15_000,
      apply() {
        db.connectionPoolSize = 10;
        db.queryLatencyMs = 50;
        // Simulate connections being held open
        db.activeConnections = 6;
        logger.warn('DB pool at 60%', {
          activeConnections: db.activeConnections,
          poolSize: db.connectionPoolSize,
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
        db.queryLatencyMs = 200;
        db.activeConnections = 8;
        logger.warn('DB pool at 80% — queries slowing', {
          activeConnections: db.activeConnections,
          poolSize: db.connectionPoolSize,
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
        db.queryLatencyMs = 500;
        db.activeConnections = 9;
        logger.error('DB pool at 90% — near exhaustion', {
          activeConnections: db.activeConnections,
          poolSize: db.connectionPoolSize,
        });
      },
      cleanup() {
        db.reset();
      },
    },
    {
      name: 'failure',
      durationMs: 10_000,
      apply() {
        db.activeConnections = 10;
        logger.error('DB pool EXHAUSTED — all queries will fail', {
          activeConnections: db.activeConnections,
          poolSize: db.connectionPoolSize,
        });
      },
      cleanup() {
        db.reset();
        logger.info('DB pool recovered');
      },
    },
  ],
};

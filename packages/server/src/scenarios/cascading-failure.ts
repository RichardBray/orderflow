import type { ScenarioDefinition } from '@orderflow/shared';
import { paymentGateway } from '../simulators/payment-gateway';
import { db } from '../simulators/database';
import { logger } from '../logger';

export const cascadingFailureScenario: ScenarioDefinition = {
  id: 'cascading-failure',
  name: 'Cascading Failure',
  description: 'Downstream payment latency causes retries and cascading failures across services',
  stages: [
    {
      name: 'warning',
      durationMs: 15_000,
      apply() {
        paymentGateway.latencyMs = 500;
        logger.warn('Downstream payment latency increasing', {
          paymentLatencyMs: paymentGateway.latencyMs,
        });
      },
      cleanup() {
        paymentGateway.reset();
        db.reset();
      },
    },
    {
      name: 'degraded',
      durationMs: 15_000,
      apply() {
        paymentGateway.latencyMs = 2000;
        paymentGateway.successRate = 0.7;
        logger.warn('Payment gateway degraded — high latency, reduced success rate', {
          paymentLatencyMs: paymentGateway.latencyMs,
          successRate: paymentGateway.successRate,
        });
      },
      cleanup() {
        paymentGateway.reset();
        db.reset();
      },
    },
    {
      name: 'critical',
      durationMs: 10_000,
      apply() {
        paymentGateway.latencyMs = 4000;
        paymentGateway.successRate = 0.3;
        db.queryLatencyMs = 100; // DB feeling pressure from retries
        logger.error('Cascading failure — payment timeouts causing DB pressure', {
          paymentLatencyMs: paymentGateway.latencyMs,
          successRate: paymentGateway.successRate,
          dbLatencyMs: db.queryLatencyMs,
        });
      },
      cleanup() {
        paymentGateway.reset();
        db.reset();
      },
    },
    {
      name: 'failure',
      durationMs: 10_000,
      apply() {
        paymentGateway.latencyMs = 6000;
        paymentGateway.timeoutMs = 5000; // Will timeout
        paymentGateway.successRate = 0.1;
        db.queryLatencyMs = 300;
        logger.error('Service unavailable — cascading failure across all downstream services', {
          paymentLatencyMs: paymentGateway.latencyMs,
          paymentTimeoutMs: paymentGateway.timeoutMs,
        });
      },
      cleanup() {
        paymentGateway.reset();
        db.reset();
        logger.info('Cascading failure recovered — all services restored');
      },
    },
  ],
};

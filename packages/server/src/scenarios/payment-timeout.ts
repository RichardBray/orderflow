import type { ScenarioDefinition } from '@orderflow/shared';
import { paymentGateway } from '../simulators/payment-gateway';
import { logger } from '../logger';

export const paymentTimeoutScenario: ScenarioDefinition = {
  id: 'payment-timeout',
  name: 'Payment Timeout',
  description: 'Payment gateway latency spikes until requests timeout',
  stages: [
    {
      name: 'warning',
      durationMs: 8_000,
      apply() {
        paymentGateway.latencyMs = 300;
        paymentGateway.timeoutMs = 5000;
        logger.warn('Payment latency elevated', {
          latencyMs: paymentGateway.latencyMs,
          timeoutMs: paymentGateway.timeoutMs,
        });
      },
      cleanup() {
        paymentGateway.reset();
      },
    },
    {
      name: 'degraded',
      durationMs: 8_000,
      apply() {
        paymentGateway.latencyMs = 1500;
        paymentGateway.timeoutMs = 3000;
        logger.warn('Payment latency degraded — timeout threshold lowered', {
          latencyMs: paymentGateway.latencyMs,
          timeoutMs: paymentGateway.timeoutMs,
        });
      },
      cleanup() {
        paymentGateway.reset();
      },
    },
    {
      name: 'critical',
      durationMs: 10_000,
      apply() {
        paymentGateway.latencyMs = 2500;
        paymentGateway.timeoutMs = 2000;
        paymentGateway.successRate = 0.5;
        logger.error('Payment latency exceeding timeout — requests failing', {
          latencyMs: paymentGateway.latencyMs,
          timeoutMs: paymentGateway.timeoutMs,
        });
      },
      cleanup() {
        paymentGateway.reset();
      },
    },
    {
      name: 'failure',
      durationMs: 10_000,
      apply() {
        paymentGateway.latencyMs = 5000;
        paymentGateway.timeoutMs = 1000;
        logger.error('Payment gateway timing out — all payments will fail', {
          latencyMs: paymentGateway.latencyMs,
          timeoutMs: paymentGateway.timeoutMs,
        });
      },
      cleanup() {
        paymentGateway.reset();
        logger.info('Payment gateway recovered');
      },
    },
  ],
};

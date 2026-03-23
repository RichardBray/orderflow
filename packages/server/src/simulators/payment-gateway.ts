import { trace, SpanStatusCode } from '@opentelemetry/api';
import { logger } from '../logger';
import { v4 as uuid } from 'uuid';
import type { PaymentResult } from '@orderflow/shared';

export class PaymentGatewaySimulator {
  private tracer = trace.getTracer('orderflow-payment');

  // Tunable knobs
  latencyMs = 50;
  successRate = 0.98;
  timeoutMs = 5000;

  async processPayment(orderId: string, amount: number): Promise<PaymentResult> {
    return this.tracer.startActiveSpan('payment-gateway.process', async (span) => {
      span.setAttribute('payment.order_id', orderId);
      span.setAttribute('payment.amount', amount);
      span.setAttribute('payment.gateway_latency_ms', this.latencyMs);

      const start = Date.now();
      const actualLatency = this.latencyMs + Math.random() * this.latencyMs * 0.3;

      // Race: gateway latency vs timeout threshold
      if (actualLatency >= this.timeoutMs) {
        // Timeout fires at the threshold, not after the full latency
        await this.sleep(this.timeoutMs);
        const err = new PaymentTimeoutError(
          `Payment timed out after ${this.timeoutMs}ms (gateway latency: ${Math.round(actualLatency)}ms)`
        );
        span.setAttribute('payment.actual_latency_ms', Math.round(actualLatency));
        span.setStatus({ code: SpanStatusCode.ERROR, message: err.message });
        span.recordException(err);
        span.end();
        logger.error('Payment timeout', { orderId, expectedLatencyMs: Math.round(actualLatency), timeoutMs: this.timeoutMs });
        throw err;
      }

      await this.sleep(actualLatency);
      const elapsed = Date.now() - start;

      // Random failure based on success rate
      if (Math.random() > this.successRate) {
        span.setStatus({ code: SpanStatusCode.ERROR, message: 'Payment declined' });
        span.end();
        logger.warn('Payment declined', { orderId, amount });
        return { success: false, error: 'Payment declined', latencyMs: elapsed };
      }

      const transactionId = uuid();
      span.setAttribute('payment.transaction_id', transactionId);
      span.setStatus({ code: SpanStatusCode.OK });
      span.end();

      logger.info('Payment processed', { orderId, amount, transactionId, latencyMs: elapsed });

      return { success: true, transactionId, latencyMs: elapsed };
    });
  }

  reset() {
    this.latencyMs = 50;
    this.successRate = 0.98;
    this.timeoutMs = 5000;
  }

  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}

export class PaymentTimeoutError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'PaymentTimeoutError';
  }
}

// Singleton
export const paymentGateway = new PaymentGatewaySimulator();

import { trace, SpanStatusCode } from '@opentelemetry/api';
import { paymentGateway } from '../simulators/payment-gateway';
import { logger } from '../logger';
import { paymentCounter, paymentLatency } from '../telemetry/metrics';
import type { PaymentResult } from '@orderflow/shared';

const tracer = trace.getTracer('orderflow-payment');

export async function processOrderPayment(orderId: string, amount: number): Promise<PaymentResult> {
  return tracer.startActiveSpan('payment.processOrder', async (span) => {
    span.setAttribute('order.id', orderId);
    span.setAttribute('payment.amount', amount);

    const result = await paymentGateway.processPayment(orderId, amount);

    paymentCounter.add(1, { success: String(result.success) });
    paymentLatency.record(result.latencyMs);

    if (!result.success) {
      span.setStatus({ code: SpanStatusCode.ERROR, message: result.error });
    } else {
      span.setStatus({ code: SpanStatusCode.OK });
    }
    span.end();
    return result;
  });
}

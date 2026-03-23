import { trace, context, Span } from '@opentelemetry/api';

const tracer = trace.getTracer('orderflow-api');

export function startSpan<T>(name: string, fn: (span: Span) => T): T {
  return tracer.startActiveSpan(name, fn);
}

export function getActiveTraceId(): string | undefined {
  const span = trace.getSpan(context.active());
  return span?.spanContext().traceId;
}

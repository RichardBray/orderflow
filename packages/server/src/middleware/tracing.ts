import { Request, Response, NextFunction } from 'express';
import { trace, context } from '@opentelemetry/api';
import * as Sentry from '@sentry/node';

export function tracingMiddleware(req: Request, res: Response, next: NextFunction) {
  const span = trace.getSpan(context.active());
  if (span) {
    const traceId = span.spanContext().traceId;
    res.setHeader('X-Trace-Id', traceId);

    // Tag Sentry scope with trace_id for correlation
    Sentry.getCurrentScope().setTag('trace_id', traceId);
  }
  next();
}

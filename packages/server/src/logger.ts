import winston from 'winston';
import { Logtail } from '@logtail/node';
import { LogtailTransport } from '@logtail/winston';
import { trace, context } from '@opentelemetry/api';

// Inject trace_id into every log line
const traceFormat = winston.format((info) => {
  const span = trace.getSpan(context.active());
  if (span) {
    const ctx = span.spanContext();
    info.trace_id = ctx.traceId;
    info.span_id = ctx.spanId;
  }
  return info;
});

const transports: winston.transport[] = [
  new winston.transports.Console({
    format: winston.format.combine(
      winston.format.colorize(),
      winston.format.simple(),
    ),
  }),
];

if (process.env.LOGTAIL_SOURCE_TOKEN) {
  const logtail = new Logtail(process.env.LOGTAIL_SOURCE_TOKEN, {
    endpoint: process.env.LOGTAIL_INGESTING_HOST
      ? `https://${process.env.LOGTAIL_INGESTING_HOST}`
      : undefined,
  });
  transports.push(new LogtailTransport(logtail));
  console.log('[logger] Logtail transport enabled');
}

export const logger = winston.createLogger({
  level: 'info',
  format: winston.format.combine(
    traceFormat(),
    winston.format.timestamp(),
    winston.format.json(),
  ),
  defaultMeta: { service: 'orderflow-api' },
  transports,
});

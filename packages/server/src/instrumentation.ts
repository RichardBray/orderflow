import * as dotenv from 'dotenv';
dotenv.config({ path: '../../.env' });

import { NodeSDK } from '@opentelemetry/sdk-node';
import { OTLPTraceExporter } from '@opentelemetry/exporter-trace-otlp-proto';
import { OTLPMetricExporter } from '@opentelemetry/exporter-metrics-otlp-proto';
import { PeriodicExportingMetricReader } from '@opentelemetry/sdk-metrics';
import { HttpInstrumentation } from '@opentelemetry/instrumentation-http';
import { ExpressInstrumentation } from '@opentelemetry/instrumentation-express';
import { Resource } from '@opentelemetry/resources';
import { ATTR_SERVICE_NAME, ATTR_SERVICE_VERSION } from '@opentelemetry/semantic-conventions';
import { SERVICE_NAME } from '@orderflow/shared';

const endpoint = process.env.BETTERSTACK_OTEL_ENDPOINT;
const token = process.env.BETTERSTACK_OTEL_TOKEN;

if (!endpoint || !token) {
  console.warn('[otel] BETTERSTACK_OTEL_ENDPOINT or BETTERSTACK_OTEL_TOKEN not set — telemetry will not be exported');
}

const headers: Record<string, string> = token ? { Authorization: `Bearer ${token}` } : {};

const traceExporter = new OTLPTraceExporter({
  url: endpoint ? `${endpoint}/v1/traces` : undefined,
  headers,
});

const metricExporter = new OTLPMetricExporter({
  url: endpoint ? `${endpoint}/v1/metrics` : undefined,
  headers,
});

const sdk = new NodeSDK({
  resource: new Resource({
    [ATTR_SERVICE_NAME]: SERVICE_NAME,
    [ATTR_SERVICE_VERSION]: '0.0.1',
  }),
  traceExporter,
  metricReader: new PeriodicExportingMetricReader({
    exporter: metricExporter,
    exportIntervalMillis: 15_000,
  }),
  instrumentations: [
    new HttpInstrumentation(),
    new ExpressInstrumentation(),
  ],
});

sdk.start();
console.log(`[otel] SDK started — exporting to ${endpoint || '(not configured)'}`);

process.on('SIGTERM', () => sdk.shutdown());

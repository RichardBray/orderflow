import { metrics } from '@opentelemetry/api';
import { db } from '../simulators/database';
import { disk } from '../simulators/disk';

const meter = metrics.getMeter('orderflow-api');

// Counters
export const orderCounter = meter.createCounter('orders.created', {
  description: 'Total orders created',
});

export const orderFailureCounter = meter.createCounter('orders.failed', {
  description: 'Total orders that failed',
});

export const paymentCounter = meter.createCounter('payments.processed', {
  description: 'Total payments processed',
});

// Histograms
export const orderLatency = meter.createHistogram('orders.latency_ms', {
  description: 'Order processing latency in ms',
  unit: 'ms',
});

export const paymentLatency = meter.createHistogram('payment.latency_ms', {
  description: 'Payment gateway latency in ms',
  unit: 'ms',
});

export const dbQueryLatency = meter.createHistogram('db.query.latency_ms', {
  description: 'Database query latency in ms',
  unit: 'ms',
});

export const dbQueryCounter = meter.createCounter('db.query.count', {
  description: 'Total database queries',
});

// Observable gauges — polled by the SDK on each metric export
meter.createObservableGauge('db.pool.active', {
  description: 'Active database connections',
}).addCallback((result) => {
  result.observe(db.activeConnections);
});

meter.createObservableGauge('db.pool.size', {
  description: 'Database connection pool size',
}).addCallback((result) => {
  result.observe(db.connectionPoolSize);
});

meter.createObservableGauge('disk.usage_percent', {
  description: 'Disk usage percentage',
}).addCallback((result) => {
  result.observe(disk.usedPercent);
});

meter.createObservableGauge('process.memory.heap_used', {
  description: 'Process heap used bytes',
  unit: 'bytes',
}).addCallback((result) => {
  result.observe(process.memoryUsage().heapUsed);
});

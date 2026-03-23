import { Router } from 'express';
import { trace, SpanStatusCode } from '@opentelemetry/api';
import { logger } from '../logger';
import { db } from '../simulators/database';
import { disk } from '../simulators/disk';
import type { HealthStatus } from '@orderflow/shared';

const router = Router();
const startTime = Date.now();

function deriveStatus(health: HealthStatus): HealthStatus['status'] {
  const heapMB = health.memory.heapUsed / 1024 / 1024;
  const poolPercent = db.activeConnections / db.connectionPoolSize;

  if (poolPercent >= 1 || health.disk.usedPercent >= 98 || heapMB > 1500) return 'unhealthy';
  if (poolPercent >= 0.7 || health.disk.usedPercent >= 80 || heapMB > 500 || db.queryLatencyMs > 100) return 'degraded';
  return 'healthy';
}

router.get('/', (req, res) => {
  const tracer = trace.getTracer('orderflow-api');

  tracer.startActiveSpan('health-check', (span) => {
    const mem = process.memoryUsage();

    const health: HealthStatus = {
      status: 'healthy', // placeholder, derived below
      uptime: Math.floor((Date.now() - startTime) / 1000),
      memory: {
        heapUsed: mem.heapUsed,
        heapTotal: mem.heapTotal,
        rss: mem.rss,
      },
      db: { activeConnections: db.activeConnections, poolSize: db.connectionPoolSize },
      disk: { usedPercent: disk.usedPercent },
      timestamp: new Date().toISOString(),
    };

    health.status = deriveStatus(health);

    logger.info('Health check', {
      status: health.status,
      uptime: health.uptime,
      heapUsedMB: Math.round(mem.heapUsed / 1024 / 1024),
    });

    span.setStatus({ code: SpanStatusCode.OK });
    span.end();

    res.json(health);
  });
});

export default router;

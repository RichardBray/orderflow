import type { ScenarioDefinition } from '@orderflow/shared';
import { logger } from '../logger';

const leakedBuffers: Buffer[] = [];

export const memoryLeakScenario: ScenarioDefinition = {
  id: 'memory-leak',
  name: 'Memory Leak',
  description: 'Simulates a memory leak that causes GC pressure, slowing spans and eventually crashing',
  stages: [
    {
      name: 'warning',
      durationMs: 15_000,
      apply() {
        // Allocate 5MB every 500ms
        const interval = setInterval(() => {
          leakedBuffers.push(Buffer.alloc(5 * 1024 * 1024));
          const heapMB = Math.round(process.memoryUsage().heapUsed / 1024 / 1024);
          logger.warn('GC pressure increasing', { heapUsedMB: heapMB, leakedBuffers: leakedBuffers.length });
        }, 500);
        (this as any)._interval = interval;
      },
      cleanup() {
        clearInterval((this as any)._interval);
      },
    },
    {
      name: 'degraded',
      durationMs: 15_000,
      apply() {
        // Allocate 10MB every 300ms
        const interval = setInterval(() => {
          leakedBuffers.push(Buffer.alloc(10 * 1024 * 1024));
          const heapMB = Math.round(process.memoryUsage().heapUsed / 1024 / 1024);
          logger.warn('Memory leak detected — heap growing rapidly', { heapUsedMB: heapMB, leakedBuffers: leakedBuffers.length });
        }, 300);
        (this as any)._interval = interval;
      },
      cleanup() {
        clearInterval((this as any)._interval);
      },
    },
    {
      name: 'critical',
      durationMs: 10_000,
      apply() {
        const interval = setInterval(() => {
          leakedBuffers.push(Buffer.alloc(20 * 1024 * 1024));
          const heapMB = Math.round(process.memoryUsage().heapUsed / 1024 / 1024);
          logger.error('CRITICAL: Memory usage dangerously high', { heapUsedMB: heapMB, leakedBuffers: leakedBuffers.length });
        }, 200);
        (this as any)._interval = interval;
      },
      cleanup() {
        clearInterval((this as any)._interval);
        // Release all leaked memory
        leakedBuffers.length = 0;
        if (global.gc) global.gc();
        logger.info('Memory leak cleaned up — buffers released');
      },
    },
  ],
};

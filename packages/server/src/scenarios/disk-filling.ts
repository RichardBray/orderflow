import type { ScenarioDefinition } from '@orderflow/shared';
import { disk } from '../simulators/disk';
import { logger } from '../logger';

export const diskFillingScenario: ScenarioDefinition = {
  id: 'disk-filling',
  name: 'Disk Filling',
  description: 'Disk usage climbs until writes fail',
  stages: [
    {
      name: 'warning',
      durationMs: 15_000,
      apply() {
        disk.usedBytes = disk.totalBytes * 0.7;
        logger.warn('Disk usage at 70%', { usedPercent: disk.usedPercent.toFixed(1) });
      },
      cleanup() {
        disk.reset();
      },
    },
    {
      name: 'degraded',
      durationMs: 15_000,
      apply() {
        disk.usedBytes = disk.totalBytes * 0.85;
        logger.warn('Disk usage at 85% — approaching critical', { usedPercent: disk.usedPercent.toFixed(1) });
      },
      cleanup() {
        disk.reset();
      },
    },
    {
      name: 'critical',
      durationMs: 10_000,
      apply() {
        disk.usedBytes = disk.totalBytes * 0.95;
        logger.error('Disk usage at 95% — write failures imminent', { usedPercent: disk.usedPercent.toFixed(1) });
      },
      cleanup() {
        disk.reset();
      },
    },
    {
      name: 'failure',
      durationMs: 10_000,
      apply() {
        disk.usedBytes = disk.totalBytes;
        logger.error('DISK FULL — all writes will fail', { usedPercent: disk.usedPercent.toFixed(1) });
      },
      cleanup() {
        disk.reset();
        logger.info('Disk space recovered');
      },
    },
  ],
};

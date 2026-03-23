import { logger } from '../logger';

export class DiskSimulator {
  totalBytes = 100 * 1024 * 1024 * 1024; // 100 GB
  usedBytes = 20 * 1024 * 1024 * 1024;   // 20 GB

  get usedPercent(): number {
    return (this.usedBytes / this.totalBytes) * 100;
  }

  write(bytes: number): void {
    if (this.usedBytes + bytes > this.totalBytes) {
      const err = new DiskFullError(
        `Disk full: ${this.formatBytes(this.usedBytes)}/${this.formatBytes(this.totalBytes)}`
      );
      logger.error('Disk write failed — disk full', {
        usedPercent: this.usedPercent.toFixed(1),
      });
      throw err;
    }
    this.usedBytes += bytes;
  }

  reset() {
    this.usedBytes = 20 * 1024 * 1024 * 1024;
  }

  private formatBytes(bytes: number): string {
    return `${(bytes / (1024 * 1024 * 1024)).toFixed(1)}GB`;
  }
}

export class DiskFullError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'DiskFullError';
  }
}

// Singleton
export const disk = new DiskSimulator();

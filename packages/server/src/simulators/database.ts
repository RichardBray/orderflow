import { trace, SpanStatusCode } from '@opentelemetry/api';
import { logger } from '../logger';

export interface QueryResult<T = any> {
  rows: T[];
  latencyMs: number;
}

export class DatabaseSimulator {
  private store = new Map<string, any>();
  private tracer = trace.getTracer('orderflow-db');

  // Tunable knobs for scenarios
  connectionPoolSize = 10;
  activeConnections = 0;
  queryLatencyMs = 5;
  failureRate = 0;

  async query<T = any>(operation: string, key: string, data?: any): Promise<QueryResult<T>> {
    return this.tracer.startActiveSpan(`db.${operation}`, async (span) => {
      span.setAttribute('db.operation', operation);
      span.setAttribute('db.key', key);
      span.setAttribute('db.pool.active', this.activeConnections);
      span.setAttribute('db.pool.size', this.connectionPoolSize);

      // Check pool exhaustion
      if (this.activeConnections >= this.connectionPoolSize) {
        const err = new DatabaseConnectionError(
          `Connection pool exhausted (${this.activeConnections}/${this.connectionPoolSize})`
        );
        span.setStatus({ code: SpanStatusCode.ERROR, message: err.message });
        span.recordException(err);
        span.end();
        logger.error('Database connection pool exhausted', {
          activeConnections: this.activeConnections,
          poolSize: this.connectionPoolSize,
        });
        throw err;
      }

      // Random failure
      if (this.failureRate > 0 && Math.random() < this.failureRate) {
        const err = new DatabaseConnectionError('Random database failure');
        span.setStatus({ code: SpanStatusCode.ERROR, message: err.message });
        span.recordException(err);
        span.end();
        throw err;
      }

      this.activeConnections++;
      const start = Date.now();

      try {
        // Simulate latency
        await this.sleep(this.queryLatencyMs + Math.random() * this.queryLatencyMs * 0.5);

        let rows: T[] = [];

        switch (operation) {
          case 'insert':
            this.store.set(key, data);
            rows = [data] as T[];
            break;
          case 'select':
            const item = this.store.get(key);
            rows = item ? [item] as T[] : [];
            break;
          case 'select_all':
            rows = Array.from(this.store.values()) as T[];
            break;
          case 'update':
            if (this.store.has(key)) {
              const existing = this.store.get(key);
              const updated = { ...existing, ...data };
              this.store.set(key, updated);
              rows = [updated] as T[];
            }
            break;
          case 'delete':
            this.store.delete(key);
            break;
        }

        const latencyMs = Date.now() - start;
        span.setAttribute('db.latency_ms', latencyMs);
        span.setStatus({ code: SpanStatusCode.OK });
        span.end();

        logger.debug(`db.${operation}`, { key, latencyMs });

        return { rows, latencyMs };
      } finally {
        this.activeConnections--;
      }
    });
  }

  getPoolUtilization(): number {
    return this.connectionPoolSize > 0
      ? this.activeConnections / this.connectionPoolSize
      : 0;
  }

  reset() {
    this.connectionPoolSize = 10;
    this.activeConnections = 0;
    this.queryLatencyMs = 5;
    this.failureRate = 0;
  }

  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}

export class DatabaseConnectionError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'DatabaseConnectionError';
  }
}

// Singleton
export const db = new DatabaseSimulator();

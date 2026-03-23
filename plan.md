# OrderFlow - Better Stack Observability Demo App

## Context
Build a demo e-commerce order processing app that generates realistic, correlated observability signals (logs, metrics, traces, errors) to showcase Better Stack's AI SRE (Claude Sonnet 4.6). The app creates failure scenarios where errors are *caused by* degrading signals — so the AI SRE can trace errors back to root causes across logs/metrics/traces.

## Decisions
- **New repo**: `/Users/robray/orderflow/` (npm workspaces monorepo)
- **Theme**: E-commerce order processing API
- **Frontend**: Minimal controls — scenario triggers + status view
- **Backend**: Express + TypeScript
- **All signals → Better Stack only**

## Architecture

### Signal Stack
| Signal | Package | Destination |
|--------|---------|-------------|
| Logs | `@logtail/node` + `@logtail/winston` | Better Stack Logs |
| Errors | `@sentry/node` / `@sentry/browser` | Better Stack Errors (Sentry-compatible) |
| Traces | `@opentelemetry/sdk-trace-node` + OTLP exporter | Better Stack `/v1/traces` |
| Metrics | `@opentelemetry/sdk-metrics` + OTLP exporter | Better Stack `/v1/metrics` |

All signals correlated via `trace_id` injected into logs, error tags, and trace context.

### Project Structure
```
orderflow/
├── package.json                    # npm workspaces root
├── .env.example
├── packages/
│   ├── shared/                     # Shared types & scenario metadata
│   │   └── src/
│   │       ├── types.ts
│   │       ├── scenarios.ts
│   │       └── constants.ts
│   ├── server/                     # Express API
│   │   └── src/
│   │       ├── index.ts            # Express bootstrap
│   │       ├── instrumentation.ts  # OTel SDK init (MUST load first)
│   │       ├── logger.ts           # Winston + Logtail + trace_id injection
│   │       ├── sentry.ts           # Sentry init pointed at Better Stack
│   │       ├── routes/
│   │       │   ├── orders.ts
│   │       │   ├── payments.ts
│   │       │   ├── inventory.ts
│   │       │   ├── health.ts
│   │       │   └── scenarios.ts    # trigger/list/stop scenarios
│   │       ├── middleware/
│   │       │   ├── tracing.ts      # trace_id propagation
│   │       │   └── error-handler.ts
│   │       ├── services/
│   │       │   ├── order-service.ts
│   │       │   ├── payment-service.ts
│   │       │   └── inventory-service.ts
│   │       ├── simulators/         # Fake dependencies with tunable knobs
│   │       │   ├── database.ts     # In-memory store, configurable pool/latency
│   │       │   ├── payment-gateway.ts  # Fake payments, tunable latency/failure
│   │       │   └── disk.ts         # Fake disk usage gauge
│   │       ├── scenarios/
│   │       │   ├── engine.ts       # Stage-based state machine runner
│   │       │   ├── registry.ts     # Scenario ID → definition mapping
│   │       │   ├── auto-runner.ts  # Interval scheduler
│   │       │   ├── memory-leak.ts
│   │       │   ├── db-exhaustion.ts
│   │       │   ├── cascading-failure.ts
│   │       │   ├── disk-filling.ts
│   │       │   ├── payment-timeout.ts
│   │       │   └── n-plus-one.ts
│   │       ├── telemetry/
│   │       │   ├── metrics.ts      # Custom meters & gauges
│   │       │   └── trace-helpers.ts
│   │       └── traffic/
│   │           └── generator.ts    # Background synthetic order traffic
│   └── web/                        # React frontend
│       ├── vite.config.ts
│       ├── index.html
│       └── src/
│           ├── main.tsx
│           ├── App.tsx
│           ├── api.ts              # REST client
│           ├── hooks/
│           │   ├── useScenarios.ts
│           │   ├── useHealth.ts
│           │   └── useSSE.ts       # Server-Sent Events for live updates
│           └── components/
│               ├── ScenarioPanel.tsx
│               ├── ScenarioCard.tsx
│               ├── HealthStatus.tsx
│               ├── AutoRunToggle.tsx
│               └── EventLog.tsx
```

### How Scenarios Work

Each scenario is a **stage-based state machine**:

```ts
interface ScenarioStage {
  name: string;           // "warning" | "degraded" | "critical" | "failure"
  durationMs: number;     // how long this stage lasts
  apply(ctx): void;       // mutate simulator knobs (e.g., increase latency)
  cleanup?(ctx): void;    // restore on scenario end
}
```

The engine runs stages sequentially via `setTimeout`. Each stage adjusts simulator parameters (connection pool size, memory allocation rate, payment latency). **Normal background traffic** flows through the degraded simulators, naturally producing correlated telemetry — the scenarios don't fake signals, they cause real degradation.

### Simulator Design

Simulators are classes with tunable knobs that scenarios manipulate:

- **database.ts**: In-memory `Map` with `connectionPoolSize`, `activeConnections`, `queryLatencyMs`. When `activeConnections >= poolSize`, queries throw `DatabaseConnectionError`. Every operation creates an OTel span + log.
- **payment-gateway.ts**: `processPayment()` with tunable `latencyMs`, `successRate`, `timeoutMs`. Creates trace spans for the "external call".
- **disk.ts**: Tracks fake `usedBytes/totalBytes`. Emits gauge metric each tick. Write operations throw when full.

### Signal Correlation (Critical)

Tracing middleware extracts the active OTel span's trace ID and:
1. Attaches it to every Winston log as `trace_id` field → Logtail indexes it
2. Sets it as Sentry scope tag → errors link to traces
3. Returns it in `X-Trace-Id` response header

This is what makes the AI SRE demo work — it can follow: metric spike → correlated logs → trace showing the slow operation → error with full stack trace.

### Frontend ↔ Backend Communication

- **REST**: Trigger scenarios, fetch health, list orders
- **SSE** (`GET /api/events`): Live stream of scenario progress, health changes, order events
- No WebSocket needed — SSE is simpler and sufficient for unidirectional updates

### Background Traffic Generator

A built-in loop creates synthetic orders every 2-5 seconds via the same route handlers. This ensures telemetry flows continuously. When a scenario degrades a simulator, this traffic naturally produces the degraded signals.

### Environment Variables
```
LOGTAIL_SOURCE_TOKEN=           # @logtail/node token
BETTERSTACK_TRACES_TOKEN=       # OTLP auth for traces
BETTERSTACK_METRICS_TOKEN=      # OTLP auth for metrics
SENTRY_DSN=                     # Sentry-compatible DSN (Better Stack endpoint)
BETTERSTACK_OTLP_ENDPOINT=      # e.g., https://otlp.betterstack.com
PORT=3001
```

## 6 Failure Scenarios

| # | Scenario | Metric Signal | Log Signal | Trace Signal | Error |
|---|----------|--------------|------------|-------------|-------|
| 1 | Memory Leak | `process.memory.heap_used` climbs | GC pressure warnings | Spans slow as GC pauses increase | `JavaScriptHeapOutOfMemory` |
| 2 | DB Connection Exhaustion | `db.pool.active` → max | "Pool at 80%", "Pool exhausted" | `db.query` spans timeout | `DatabaseConnectionError` |
| 3 | Cascading Failure | Downstream latency spike | Retry attempt logs | Child spans show 2s+ latency | `ServiceUnavailableError` (503) |
| 4 | Disk Filling | `disk.usage_percent` climbs | Write failure warnings | File write spans fail | `DiskFullError` |
| 5 | Payment Timeout | `payment.latency_ms` spikes | Timeout warnings | `payment-gateway` span exceeds threshold | `PaymentTimeoutError` |
| 6 | N+1 Query | `db.query.count` per request spikes | "Executing query for each item" | 50+ small `db.query` child spans | Slow response / timeout |

## Implementation Order

### Phase 1: Skeleton + Telemetry (verify signals reach Better Stack)
1. Root workspace + shared types
2. `instrumentation.ts` — OTel traces + metrics SDK
3. `logger.ts` — Winston + Logtail transport
4. `sentry.ts` — Sentry init
5. `index.ts` — Express with health route + tracing middleware
6. **Verify**: hit `/api/health`, confirm log + trace appear in Better Stack

### Phase 2: Simulators + Business Routes
7. Database, payment-gateway simulators
8. Services (order, payment, inventory)
9. Routes (orders, payments, inventory)
10. Custom metrics (counters, histograms, gauges)
11. **Verify**: create order via curl, see correlated signals

### Phase 3: Scenario Engine
12. Engine state machine + registry
13. First scenario: `memory-leak.ts`
14. Scenarios API route
15. Background traffic generator
16. SSE endpoint
17. Auto-runner
18. Remaining scenarios

### Phase 4: Frontend
19. Vite + React scaffold with Sentry browser init
20. SSE hook + REST client
21. ScenarioPanel + ScenarioCard (trigger buttons + status)
22. HealthStatus + AutoRunToggle
23. EventLog

## Verification
1. `npm run dev` starts both server (3001) and web (5173)
2. Open frontend → trigger "Memory Leak" scenario
3. Watch EventLog show stage progression
4. Check Better Stack: logs show GC warnings → metrics show memory climb → trace shows slow spans → error captured
5. Verify AI SRE can correlate the signals when asked "what caused this error?"

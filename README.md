# OrderFlow

An e-commerce order processing demo app that generates realistic, correlated observability signals (logs, metrics, traces, errors) to showcase [Better Stack's AI SRE](https://betterstack.com). The app includes six failure scenarios where errors are *caused by* degrading signals — so the AI SRE can trace errors back to root causes across logs, metrics, and traces.

## Why this exists

Better Stack's AI SRE (powered by Claude Sonnet 4.6) can correlate signals across logs, metrics, and traces to diagnose production incidents. This app generates the kind of realistic, interconnected telemetry it needs to demonstrate that capability:

- A metric spike in `db.pool.active` correlates with logs saying "Pool at 80%" which correlate with traces showing `db.query` spans timing out, which ultimately cause a `DatabaseConnectionError`
- All signals share a `trace_id`, so the AI SRE can follow the chain from symptom to root cause

The app doesn't fake signals. Instead, it runs background order traffic through simulators with tunable knobs (connection pool size, payment latency, disk usage). Scenarios manipulate those knobs, and the traffic naturally produces degraded telemetry.

## Architecture

```
orderflow/
├── packages/
│   ├── shared/          # Shared TypeScript types, scenario IDs, constants
│   ├── server/          # Express API with OTel, Winston/Logtail, Sentry
│   └── web/             # React frontend (Vite)
```

### Signal stack

| Signal  | Package                              | Destination            |
|---------|--------------------------------------|------------------------|
| Logs    | Winston + `@logtail/winston`         | Better Stack Logs      |
| Traces  | `@opentelemetry/sdk-trace-node` + OTLP | Better Stack Traces  |
| Metrics | `@opentelemetry/sdk-metrics` + OTLP | Better Stack Metrics   |
| Errors  | `@sentry/node`                       | Better Stack Errors    |

All signals are correlated via `trace_id` injected into logs, error tags, and trace context.

## Setup

### Prerequisites

- Node.js >= 18
- A [Better Stack](https://betterstack.com) account

### Install

```bash
git clone <repo-url> && cd orderflow
npm install
```

### Configure environment

```bash
cp .env.example .env
```

Fill in your `.env`:

| Variable | Where to get it |
|---|---|
| `BETTERSTACK_OTEL_ENDPOINT` | Create an **OpenTelemetry** source in Better Stack (Logs & Metrics tab). Use the source-specific endpoint, e.g. `https://s1234567.eu-nbg-2.betterstackdata.com` |
| `BETTERSTACK_OTEL_TOKEN` | Bearer token shown in the same OpenTelemetry source config |
| `LOGTAIL_SOURCE_TOKEN` | Same token as above (or a separate Logs source token) |
| `LOGTAIL_INGESTING_HOST` | The host portion of the endpoint, e.g. `s1234567.eu-nbg-2.betterstackdata.com` (no `https://`) |
| `SENTRY_DSN` | Create a **Node.js** project in Better Stack Errors (Sentry-compatible). Use the DSN it provides |

### Build & run

```bash
npm run dev
```

This builds the shared and server packages, then starts:
- **API server** on http://localhost:3001
- **Frontend** on http://localhost:5173

## Usage

Open http://localhost:5173 in your browser. The frontend has:

- **Health status** — polls `/api/health` every 3s, reflects real simulator state (healthy/degraded/unhealthy)
- **Create Order** button — manually creates an order through the full pipeline (inventory check → payment → save)
- **Traffic toggle** — starts background order traffic every 2-5 seconds
- **Auto-Run toggle** — cycles through all scenarios automatically with 30s pauses
- **Scenario cards** — start/stop individual failure scenarios
- **Event Log** — live SSE stream showing scenario progress and order successes/failures

### Basic demo flow

1. Click **Traffic: ON** to start background orders
2. Watch green `order_success` events appear in the Event Log
3. Start a failure scenario (e.g. **DB Connection Exhaustion**)
4. Watch the Health status change from `healthy` → `degraded` → `unhealthy`
5. Watch orders start failing with red `order_error` events
6. Click **Create Order** manually to see the error response
7. Check Better Stack — logs, traces, metrics, and errors are all correlated by `trace_id`

## Failure scenarios

### DB Connection Exhaustion

Gradually exhausts the database connection pool until all queries fail.

**Stages:** warning (pool at 60%) → degraded (pool at 80%, queries slow) → critical (pool at 90%) → failure (pool full, all queries throw)

**What to look for in Better Stack:**
- Metric: `db.pool.active` climbs to match `db.pool.size`
- Logs: "DB pool at 60%", "DB pool at 80%", "DB pool EXHAUSTED"
- Traces: `db.query` spans show increasing latency, then errors
- Error: `DatabaseConnectionError: Connection pool exhausted`

**How to test:**
```bash
curl -X POST http://localhost:3001/api/scenarios/traffic/start
curl -X POST http://localhost:3001/api/scenarios/db-exhaustion/start
# Wait ~40s for the failure stage, then:
curl -X POST http://localhost:3001/api/orders \
  -H 'Content-Type: application/json' \
  -d '{"customerId":"test","items":[{"productId":"WIDGET-001","name":"Blue Widget","quantity":1,"price":29.99}]}'
# Returns 500: DatabaseConnectionError
```

### Payment Timeout

Payment gateway latency spikes until requests exceed the timeout threshold.

**Stages:** warning (300ms latency) → degraded (1500ms, timeout lowered to 3s) → critical (2500ms, timeout 2s — failures begin) → failure (5000ms, timeout 1s — all fail)

**What to look for in Better Stack:**
- Metric: `payment.latency_ms` histogram shifts right
- Logs: "Payment latency elevated" → "Payment timeout"
- Traces: `payment-gateway.process` span duration exceeds timeout, span has error status
- Error: `PaymentTimeoutError: Payment timed out after 2000ms (gateway latency: 2659ms)`

**How to test:**
```bash
curl -X POST http://localhost:3001/api/scenarios/traffic/start
curl -X POST http://localhost:3001/api/scenarios/payment-timeout/start
# Wait ~16s for the critical stage, then:
curl -X POST http://localhost:3001/api/orders \
  -H 'Content-Type: application/json' \
  -d '{"customerId":"test","items":[{"productId":"WIDGET-001","name":"Blue Widget","quantity":1,"price":29.99}]}'
# Returns 500: PaymentTimeoutError
```

### Memory Leak

Allocates buffers at increasing rates, causing GC pressure and heap growth.

**Stages:** warning (5MB/500ms) → degraded (10MB/300ms) → critical (20MB/200ms)

**What to look for in Better Stack:**
- Metric: `process.memory.heap_used` climbs steadily
- Logs: "GC pressure increasing" → "Memory leak detected" → "CRITICAL: Memory usage dangerously high"
- Health status transitions from `healthy` → `degraded` → `unhealthy`

**Note:** This scenario affects system performance but doesn't cause individual request failures until the process runs out of memory.

### Cascading Failure

Downstream payment latency causes retries and cascading failures across services.

**Stages:** warning (500ms payment latency) → degraded (2s latency, 70% success) → critical (4s latency, 30% success, DB slows) → failure (6s latency, times out, 10% success)

**What to look for in Better Stack:**
- Logs: "Downstream payment latency increasing" → "Cascading failure"
- Traces: `payment-gateway.process` child spans show 2s+ latency
- Metrics: payment latency and DB query latency both increase

### Disk Filling

Disk usage climbs from 20% to 100%.

**Stages:** warning (70%) → degraded (85%) → critical (95%) → failure (100%)

**What to look for in Better Stack:**
- Metric: `disk.usage_percent` climbs
- Logs: "Disk usage at 70%" → "DISK FULL"
- Health status transitions to `unhealthy`

### N+1 Query

Simulates excessive per-item database queries causing slowdowns.

**Stages:** warning (15ms query latency) → degraded (30ms) → critical (50ms)

**What to look for in Better Stack:**
- Metric: `db.query.count` increases
- Logs: "Query count per request increasing" → "N+1 pattern detected"
- Traces: many small `db.query` child spans per request

## API reference

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/health` | System health with live simulator state |
| GET | `/api/inventory` | List products |
| POST | `/api/orders` | Create an order |
| GET | `/api/orders` | List orders |
| GET | `/api/scenarios` | List all scenarios |
| GET | `/api/scenarios/state` | Current scenario, auto-run, and traffic status |
| POST | `/api/scenarios/:id/start` | Start a scenario |
| POST | `/api/scenarios/stop` | Stop the running scenario |
| POST | `/api/scenarios/traffic/start` | Start background traffic |
| POST | `/api/scenarios/traffic/stop` | Stop background traffic |
| POST | `/api/scenarios/auto-run/start` | Auto-cycle through all scenarios |
| POST | `/api/scenarios/auto-run/stop` | Stop auto-run |
| GET | `/api/events` | SSE stream of scenario progress and order events |

# Queue.js Implementation

## Overview

**Queue.js** is a Node.js implementation of the Enterprise Message Queue FSM defined in `queue.json`. It provides a fully-featured message queue simulator with:

- **Finite State Machine (FSM)** with 7 states and 14 transitions
- **Timing Model** tracking ingress-to-egress duration (sojourn time)
- **Circuit Breaker** pattern for fault tolerance
- **Backpressure Management** for load shedding
- **Idempotency** support to prevent duplicate processing
- **Retry Logic** with exponential backoff
- **Dead Letter Queue** for failed messages
- **Comprehensive Metrics** for monitoring and diagnostics

---

## Usage

### Basic Instantiation

```javascript
const Queue = require('./Queue.js');

// Create queue with default configuration
const queue = new Queue();

// Or with custom configuration
const queue = new Queue({
  capacity: 10000000,
  maxIngressRate: 5000,      // Messages per second
  maxEgressRate: 4000,
  leaseTimeoutSeconds: 30,
  maxSojournSeconds: 300,    // SLA threshold (5 minutes)
  maxRetries: 5,
  seed: 42                   // Deterministic RNG seed
});
```

### Message Lifecycle

#### 1. Producer receives message

```javascript
const messageId = queue.receiveMessage({
  idempotencyToken: 'unique-request-id',
  payload: { orderId: 'order-123', amount: 99.99 }
});

// Returns: messageId (string) or null if rejected
```

**FSM Transition**: `IDLE → INGESTING → PROCESSING`

**Validation Checks**:
- Capacity gate (current queue size < max capacity)
- Message size (< 256 KB)
- Idempotency (no duplicate token within 24-hour TTL)

#### 2. Consumer leases message

```javascript
const message = queue.leaseMessage();

if (message) {
  console.log(message.id);           // Message ID
  console.log(message.data);         // Payload
  console.log(message.ingressTimestamp);    // When received
  console.log(message.processingStartTime); // When leased
}

// Returns: message object or null if queue empty/failed
```

**FSM Transition**: `PROCESSING` (message in consumer hands)

**Auto-Checks**:
- Retention TTL: If message age > 14 days, move to DLQ
- Automatically sets lease timeout (30s visibility window)

#### 3. Consumer acknowledges completion

```javascript
queue.acknowledgeMessage(messageId);

// Returns: boolean (true if successful)
```

**FSM Transition**: `PROCESSING → IDLE` (message removed)

**Metrics Recorded**:
- `processingTime`: Duration in consumer hands
- `sojournsTime`: Total end-to-end time (ingress → egress)
- **SLA Check**: If sojourn > 300s, records SLA violation

#### 4. Consumer NACKs or lease expires

```javascript
queue.nackMessage(messageId);

// Automatically called if lease expires after 30 seconds
```

**FSM Transition**: `PROCESSING → INGESTING` (retry)

**Backoff Calculation**:
- Formula: `min(1000ms × 2^(retryCount-1), 32000ms)` + 10% jitter
- Retry Chain: 1s → 2s → 4s → 8s → 16s → 32s
- After 5 retries: move to DLQ

---

## FSM State Reference

| State | Description | Auto-Timeout |
| --- | --- | --- |
| **IDLE** | Queue ready, no activity | Never |
| **INGESTING** | Validating idempotency, persisting | 2x MAX_RETRIES |
| **PROCESSING** | Consumer processing, lease active | 30 seconds |
| **CONGESTED** | Backpressure active (ingress > 1.5x egress) | Until capacity < 80% |
| **CIRCUIT_BROKEN** | High error rate detected (>5%), halting egress | 60-second cooldown |
| **RECOVERING** | Health checks running, throttled throughput | Until health passes or cooldown re-triggers |
| **FAILED** | Systemic failure or exhausted retries | Manual intervention |

---

## Timing Model

### Recorded Timestamps (milliseconds, Unix epoch)

```javascript
message.ingressTimestamp      // When MESSAGE_RECEIVED triggers
message.processingStartTime   // When IDEMPOTENCY_VALIDATED triggers
message.egressTimestamp       // When MESSAGE_ACKNOWLEDGED triggers
```

### Calculated Metrics

```javascript
queueWaitTime = processingStartTime - ingressTimestamp
  // Time spent in INGESTING state (idempotency validation, storage)
  // HIGH VALUES indicate: Redis lookup slow, storage congestion

processingTime = egressTimestamp - processingStartTime
  // Time spent in PROCESSING state (consumer execution)
  // HIGH VALUES indicate: Slow downstream service, timeout issues

sojournsTime = egressTimestamp - ingressTimestamp
  // Total end-to-end time
  // CRITICAL THRESHOLD: 300s (triggers SLA_VIOLATION)
```

### SLA Thresholds

- **Warning**: 80% of SLA (240 seconds)
- **Critical**: 95% of SLA (285 seconds)  
- **Violation**: > 300 seconds → move to DLQ

### Percentile Tracking

The queue maintains full sojourn time history for analysis:

```javascript
const state = queue.getState();
console.log(state.metrics.avgSojournMs);     // Average
console.log(state.metrics.p95SojournMs);     // 95th percentile
console.log(state.metrics.p99SojournMs);     // 99th percentile
```

---

## Monitoring & Metrics

### Get Current State

```javascript
const state = queue.getState();

// State object structure:
{
  currentState: "PROCESSING",
  queueDepth: 1234,
  deadLetterSize: 5,
  metrics: {
    ingressCount: 50000,
    egressCount: 49000,
    deadLetterCount: 5,
    ingressRate: 3456,        // Current MPS
    egressRate: 2800,         // Current MPS
    duplicateCount: 2,
    slaDuplicateCount: 1,
    retryCount: 15,
    errorCount: 2,
    circuitBreakerTrips: 0,
    avgSojournMs: 123.45,
    p95SojournMs: 287.62,
    p99SojournMs: 298.94,
    avgQueueWaitMs: 45.23,
    avgProcessingMs: 78.22
  },
  circuitBreaker: {
    tripped: false,
    errorCount: 0
  }
}
```

### Key Metrics

| Metric | Interpretation | Action Threshold |
| --- | --- | --- |
| `ingressRate` | Messages arriving per second | > 5000 MPS triggers backpressure |
| `egressRate` | Messages processed per second | < 4000 MPS with high ingress = CONGESTED |
| `queueDepth` | Messages currently waiting | > 8M messages = capacity crisis |
| `avgSojournMs` | Typical message E2E latency | > 150ms indicates degradation |
| `p95SojournMs` | 95% of messages finish by this time | Monitor trending toward 285s (critical) |
| `p99SojournMs` | 99% of messages finish by this time | Watch for tail latency |
| `slaDuplicateCount` | SLA violations recorded | Any value > 0 requires investigation |
| `circuitBreakerTrips` | Number of circuit breaks | Each indicates major issue |

---

## Simulation & Testing

### Run One Simulation Step

```javascript
const nextState = queue.step();
// Performs:
// - Lease timeout checks
// - Backpressure evaluation
// - Circuit breaker updates
// - Random error simulation
```

### Load Testing Example

```javascript
const queue = new Queue();

// Ingest 10,000 messages
for (let i = 0; i < 10000; i++) {
  queue.receiveMessage({
    idempotencyToken: `msg-${i}`,
    payload: { index: i }
  });
}

// Drain at constant rate
for (let i = 0; i < 5000; i++) {
  const msg = queue.leaseMessage();
  if (msg) queue.acknowledgeMessage(msg.id);
}

// Analyze
const state = queue.getState();
console.log(`Backlog: ${state.queueDepth} messages`);
console.log(`SLA Violations: ${state.metrics.slaDuplicateCount}`);
```

### Chaos Testing (Retry Storms)

```javascript
// Simulate consumer failures
const msg = queue.leaseMessage();
for (let i = 0; i < 10; i++) {
  queue.nackMessage(msg.id); // Trigger retries
  queue.checkLeaseTimeouts();
}

// Check DLQ after max retries
console.log(`Dead Letter Queue: ${queue.deadLetterQueue.size}`);
```

---

## Configuration Reference

All config values from `queue.json` > `config` section:

```javascript
{
  // Capacity & Size
  capacity: 10000000,              // Max messages in queue
  maxMessageSizeKb: 256,           // Max payload size
  
  // Throughput
  maxIngressRate: 5000,            // Producer cap (MPS)
  maxEgressRate: 4000,             // Consumer cap (MPS)
  
  // Storage
  replicationFactor: 3,            // Durability nodes
  shardCount: 16,                  // Partition count
  retentionPeriodSeconds: 1209600, // Auto-expire age (14 days)
  
  // Reliability
  idempotencyTtlSeconds: 86400,    // Dedup window (24 hours)
  leaseTimeoutSeconds: 30,         // Visibility timeout
  maxSojournSeconds: 300,          // SLA threshold (5 min)
  maxRetries: 5,                   // Before DLQ
  retryInitialMs: 1000,            // First backoff
  retryMultiplier: 2.0,            // Exponential growth
  retryMaxMs: 32000,               // Cap backoff
  
  // Circuit Breaker
  errorRateThreshold: 0.05,        // Trip at 5% error rate
  cooldownPeriodSeconds: 60,       // Before health check
  
  // Backpressure
  ingressLimitMps: 5000,           // Hard ingress cap
  backpressureThresholdRatio: 1.5  // (ingress:egress) ratio
}
```

---

## Error Handling

### Message Rejection Cases

1. **CAPACITY_EXCEEDED**: `receiveMessage()` returns `null`
   - Current queue size ≥ max capacity
   
2. **OVERSIZED_MESSAGE**: `receiveMessage()` returns `null`
   - Payload > 256 KB
   
3. **DUPLICATE**: `receiveMessage()` returns existing message ID
   - Idempotency token matches within TTL

### Auto-Routing to DLQ

1. **MAX_RETRIES_EXCEEDED** (5 failures)
2. **RETENTION_TTL_EXPIRED** (> 14 days old)
3. **SOJOURN_TIME_EXCEEDED** (> 300 seconds total)

### Dead Letter Queue

```javascript
queue.deadLetterQueue // Map of failed messages
// Each entry: {
//   id: messageId,
//   data: {...},
//   reason: "max_retries_exceeded" | "retention_ttl_expired" | "sojourn_exceeded",
//   retryCount: 5,
//   ...
// }
```

---

## Examples

See `queue-example.js` for complete working examples including:
- Normal message processing
- Idempotency + duplicate detection
- Retry with exponential backoff
- State snapshots
- Load testing
- Backpressure detection
- Metrics reporting

Run with:
```bash
node queue-example.js
```

---

## EventBus Integration (Schema-Compliant Events)

Queue can emit and consume schema-compliant events using the local EventBus.

```javascript
const Queue = require('./Queue.js');
const EventBus = require('./EventBus.js');

const bus = new EventBus();
const queue = new Queue({
  eventBus: bus,
  componentUrn: 'urn:component:system:queue:enterprise-broker-001',
  seed: 42
});

// Queue consumes MESSAGE namespace events (for example: message.REQUEST_CREATED)
queue.attachEventBus(bus);

// Example external consumer
bus.subscribe('message', 'urn:consumer:1', (event) => {
  console.log(`Message event: ${event.type}`, event.payload);
});
```

Events emitted by Queue conform to the Event Schema Contract (v2.0), including
`namespace`, `route`, `hop`, and deterministic `sequence` fields.

---

## Implementation Notes

- **Thread Safety**: Not guaranteed in Node.js (use appropriate locking for production)
- **Persistence**: Messages only in-memory (use external storage for durability)
- **Clock Accuracy**: Millisecond precision; consider clock skew in distributed scenarios
- **Metric Resolution**: Updated on each operation; call `getState()` for snapshots

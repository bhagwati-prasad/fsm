Excellent — this is a **critical piece** of your platform.

The Event Schema Contract defines:

* How simulation events are represented
* How causality is tracked
* How deterministic replay works
* How tracing works
* How failures & stochastic modeling integrate
* How scrubbing is supported

This will be formal, versioned, and extensible.

---

# 📘 StateCraft Event Schema Contract

**Version: 2.0**

---

# 1. Design Principles

1. **Events are immutable**
2. **Events are append-only**
3. **Events are fully replayable**
4. **Events carry causality**
5. **Events are deterministic under fixed seed**
6. **Events must be serializable**
7. **Event processing is idempotent**

---

# 2. Event Categories

Events fall into 6 categories:

| Category  | Description                          |
| --------- | ------------------------------------ |
| SYSTEM    | Simulation control events            |
| COMPONENT | Internal component state transitions |
| MESSAGE   | Request / message flow               |
| FAILURE   | Failure injection & recovery         |
| METRIC    | Metric emission                      |
| USER      | Interactive timeline or loop control |

---

# 3. Base Event Contract

All events MUST conform to this base structure.

```json
{
  "$schema": "http://json-schema.org/draft-07/schema#",
  "title": "StateCraft Event",
  "type": "object",
  "required": [
    "eventId",
    "type",
    "namespace",
    "category",
    "timestamp",
    "simulationTime",
    "emitter",
    "source",
    "causationId",
    "correlationId",
    "version",
    "sequence",
    "route",
    "hop"
  ],
  "properties": {
    "version": {
      "type": "string",
      "const": "2.0"
    },
    "eventId": {
      "type": "string",
      "description": "Globally unique event identifier"
    },
    "type": {
      "type": "string",
      "description": "Namespaced event name (for example: queue.MESSAGE_ENQUEUED)"
    },
    "namespace": {
      "type": "string",
      "description": "Namespace used for routing (for example: queue, message, failure)"
    },
    "category": {
      "enum": [
        "SYSTEM",
        "COMPONENT",
        "MESSAGE",
        "FAILURE",
        "METRIC",
        "USER"
      ]
    },
    "timestamp": {
      "type": "number",
      "description": "Wall clock time (ms)"
    },
    "simulationTime": {
      "type": "number",
      "description": "Logical simulation time"
    },
    "emitter": {
      "type": "string",
      "description": "URN of the original emitting component"
    },
    "source": {
      "type": "string",
      "description": "URN of current component handling/emitting at this hop"
    },
    "target": {
      "type": ["string", "null"],
      "description": "Target component URN"
    },
    "correlationId": {
      "type": "string",
      "description": "Tracks a single request flow"
    },
    "causationId": {
      "type": ["string", "null"],
      "description": "Parent event ID"
    },
    "sequence": {
      "type": "integer",
      "description": "Monotonic sequence for deterministic ordering"
    },
    "route": {
      "type": "array",
      "minItems": 1,
      "items": {
        "type": "string"
      },
      "description": "Ordered list of component URNs the event has traversed"
    },
    "hop": {
      "type": "integer",
      "minimum": 0,
      "description": "Zero-based index into route for the current handler"
    },
    "payload": {
      "type": "object"
    },
    "metadata": {
      "type": "object"
    }
  }
}
```

Namespace and routing rules:

* `type` MUST be prefixed by `namespace` (for example: `queue.MESSAGE_ENQUEUED`)
* `route[0]` MUST equal `emitter`
* `source` MUST equal `route[hop]`

Namespace registry:

* Namespace prefixes MUST be lower-case, dot-free tokens (for example: `system`, `queue`, `message`)
* Organization-owned namespaces MUST use reverse-DNS ownership (for example: `io.statecraft.queue`)
* Shared namespaces are reserved: `system`, `component`, `message`, `failure`, `metric`, `user`
* Custom components MUST use a unique, owned namespace prefix

---

# 4. Deterministic Replay Requirements

To guarantee deterministic replay:

* Event ordering = `(simulationTime, sequence)`
* RNG must be seeded
* No external time references allowed
* All randomness must be derived from simulation seed
* Event emission must be pure given input event
* Event routing must be recorded via `route` and `hop`

---

# 5. Event Type Definitions

Below are canonical event types. Examples show full envelopes to make routing and bubbling explicit.

---

# 5.1 SYSTEM Events

---

### SIMULATION_STARTED

```json
{
  "type": "system.SIMULATION_STARTED",
  "namespace": "system",
  "category": "SYSTEM",
  "eventId": "evt-0001",
  "timestamp": 1700000000000,
  "simulationTime": 0,
  "sequence": 1,
  "emitter": "urn:sim:controller",
  "source": "urn:sim:controller",
  "route": ["urn:sim:controller"],
  "hop": 0,
  "correlationId": "corr-0001",
  "causationId": null,
  "version": "2.0",
  "payload": {
    "mode": "stochastic",
    "seed": 42,
    "duration": 60000
  }
}
```

---

### SIMULATION_COMPLETED

```json
{
  "type": "system.SIMULATION_COMPLETED",
  "namespace": "system",
  "category": "SYSTEM",
  "eventId": "evt-12000",
  "timestamp": 1700000060000,
  "simulationTime": 60000,
  "sequence": 12000,
  "emitter": "urn:sim:controller",
  "source": "urn:sim:controller",
  "route": ["urn:sim:controller"],
  "hop": 0,
  "correlationId": "corr-0001",
  "causationId": "evt-0001",
  "version": "2.0",
  "payload": {
    "totalEvents": 12000,
    "duration": 60000
  }
}
```

---

# 5.2 COMPONENT Events

---

### STATE_TRANSITION

```json
{
  "type": "component.STATE_TRANSITION",
  "namespace": "component",
  "category": "COMPONENT",
  "eventId": "evt-0450",
  "timestamp": 1700000001200,
  "simulationTime": 1200,
  "sequence": 450,
  "emitter": "urn:pod:1",
  "source": "urn:pod:1",
  "route": ["urn:pod:1"],
  "hop": 0,
  "correlationId": "corr-0310",
  "causationId": "evt-0449",
  "version": "2.0",
  "payload": {
    "fromState": "IDLE",
    "toState": "PROCESSING",
    "trigger": "MESSAGE_RECEIVED"
  }
}
```

---

### CAPACITY_REACHED

```json
{
  "type": "component.CAPACITY_REACHED",
  "namespace": "component",
  "category": "COMPONENT",
  "eventId": "evt-0451",
  "timestamp": 1700000001300,
  "simulationTime": 1300,
  "sequence": 451,
  "emitter": "urn:queue:2",
  "source": "urn:queue:2",
  "route": ["urn:queue:2"],
  "hop": 0,
  "correlationId": "corr-0310",
  "causationId": "evt-0450",
  "version": "2.0",
  "payload": {
    "capacity": 1000,
    "currentLoad": 1000
  }
}
```

---

# 5.3 MESSAGE Events

Used for request-response modeling.

---

### REQUEST_CREATED

```json
{
  "type": "message.REQUEST_CREATED",
  "namespace": "message",
  "category": "MESSAGE",
  "eventId": "evt-0301",
  "timestamp": 1700000000100,
  "simulationTime": 100,
  "sequence": 301,
  "emitter": "urn:client:1",
  "source": "urn:client:1",
  "route": ["urn:client:1"],
  "hop": 0,
  "correlationId": "corr-0310",
  "causationId": null,
  "version": "2.0",
  "payload": {
    "size": 512,
    "priority": 1
  }
}
```

---

### MESSAGE_ENQUEUED

```json
{
  "type": "message.MESSAGE_ENQUEUED",
  "namespace": "message",
  "category": "MESSAGE",
  "eventId": "evt-0310",
  "timestamp": 1700000000200,
  "simulationTime": 200,
  "sequence": 310,
  "emitter": "urn:queue:2",
  "source": "urn:queue:2",
  "route": ["urn:client:1", "urn:lb:1", "urn:queue:2"],
  "hop": 2,
  "correlationId": "corr-0310",
  "causationId": "evt-0301",
  "version": "2.0",
  "payload": {
    "queueDepth": 23
  }
}
```

---

### MESSAGE_PROCESSED

```json
{
  "type": "message.MESSAGE_PROCESSED",
  "namespace": "message",
  "category": "MESSAGE",
  "eventId": "evt-0330",
  "timestamp": 1700000000500,
  "simulationTime": 500,
  "sequence": 330,
  "emitter": "urn:pod:1",
  "source": "urn:pod:1",
  "route": ["urn:client:1", "urn:lb:1", "urn:pod:1"],
  "hop": 2,
  "correlationId": "corr-0310",
  "causationId": "evt-0310",
  "version": "2.0",
  "payload": {
    "latency": 12.5
  }
}
```

---

# 5.4 FAILURE Events

---

### COMPONENT_FAILED

```json
{
  "type": "failure.COMPONENT_FAILED",
  "namespace": "failure",
  "category": "FAILURE",
  "eventId": "evt-0700",
  "timestamp": 1700000002000,
  "simulationTime": 2000,
  "sequence": 700,
  "emitter": "urn:pod:1",
  "source": "urn:pod:1",
  "route": ["urn:pod:1"],
  "hop": 0,
  "correlationId": "corr-0700",
  "causationId": "evt-0699",
  "version": "2.0",
  "payload": {
    "reason": "InjectedFailure",
    "failureProbability": 0.02
  }
}
```

---

### COMPONENT_RECOVERED

```json
{
  "type": "failure.COMPONENT_RECOVERED",
  "namespace": "failure",
  "category": "FAILURE",
  "eventId": "evt-0710",
  "timestamp": 1700000007000,
  "simulationTime": 7000,
  "sequence": 710,
  "emitter": "urn:pod:1",
  "source": "urn:pod:1",
  "route": ["urn:pod:1"],
  "hop": 0,
  "correlationId": "corr-0700",
  "causationId": "evt-0700",
  "version": "2.0",
  "payload": {
    "recoveryTime": 5000
  }
}
```

---

# 5.5 METRIC Events

Metrics are emitted optionally during simulation.

---

### METRIC_EMITTED

```json
{
  "type": "metric.METRIC_EMITTED",
  "namespace": "metric",
  "category": "METRIC",
  "eventId": "evt-0500",
  "timestamp": 1700000001500,
  "simulationTime": 1500,
  "sequence": 500,
  "emitter": "urn:queue:2",
  "source": "urn:queue:2",
  "route": ["urn:queue:2"],
  "hop": 0,
  "correlationId": "corr-0310",
  "causationId": "evt-0310",
  "version": "2.0",
  "payload": {
    "metricName": "queueDepth",
    "value": 23
  }
}
```

---

# 5.6 USER Events

For scrubbing, looping, manual injections.

---

### LOOP_STARTED

```json
{
  "type": "user.LOOP_STARTED",
  "namespace": "user",
  "category": "USER",
  "eventId": "evt-0900",
  "timestamp": 1700000010000,
  "simulationTime": 10000,
  "sequence": 900,
  "emitter": "urn:user:console",
  "source": "urn:user:console",
  "route": ["urn:user:console"],
  "hop": 0,
  "correlationId": "corr-0900",
  "causationId": null,
  "version": "2.0",
  "payload": {
    "subgraph": ["urn:pod:1", "urn:queue:2"],
    "iterations": 100
  }
}
```

---

### TIME_SCRUBBED

```json
{
  "type": "user.TIME_SCRUBBED",
  "namespace": "user",
  "category": "USER",
  "eventId": "evt-0901",
  "timestamp": 1700000010200,
  "simulationTime": 10200,
  "sequence": 901,
  "emitter": "urn:user:console",
  "source": "urn:user:console",
  "route": ["urn:user:console"],
  "hop": 0,
  "correlationId": "corr-0900",
  "causationId": "evt-0900",
  "version": "2.0",
  "payload": {
    "from": 12000,
    "to": 8000
  }
}

---

# 5.7 Bubbling Example (Route Growth)

Below is the same logical event as it bubbles through three handlers. Each handler appends itself to `route` and increments `hop`.

### Hop 0 (origin)

```json
{
  "type": "message.MESSAGE_ENQUEUED",
  "namespace": "message",
  "category": "MESSAGE",
  "eventId": "evt-2000",
  "timestamp": 1700000002000,
  "simulationTime": 2000,
  "sequence": 2000,
  "emitter": "urn:client:1",
  "source": "urn:client:1",
  "route": ["urn:client:1"],
  "hop": 0,
  "correlationId": "corr-2000",
  "causationId": "evt-1999",
  "version": "2.0",
  "payload": {
    "queueDepth": 5
  }
}
```

### Hop 1 (load balancer)

```json
{
  "type": "message.MESSAGE_ENQUEUED",
  "namespace": "message",
  "category": "MESSAGE",
  "eventId": "evt-2000",
  "timestamp": 1700000002000,
  "simulationTime": 2000,
  "sequence": 2000,
  "emitter": "urn:client:1",
  "source": "urn:lb:1",
  "route": ["urn:client:1", "urn:lb:1"],
  "hop": 1,
  "correlationId": "corr-2000",
  "causationId": "evt-1999",
  "version": "2.0",
  "payload": {
    "queueDepth": 5
  }
}
```

### Hop 2 (queue)

```json
{
  "type": "message.MESSAGE_ENQUEUED",
  "namespace": "message",
  "category": "MESSAGE",
  "eventId": "evt-2000",
  "timestamp": 1700000002000,
  "simulationTime": 2000,
  "sequence": 2000,
  "emitter": "urn:client:1",
  "source": "urn:queue:2",
  "route": ["urn:client:1", "urn:lb:1", "urn:queue:2"],
  "hop": 2,
  "correlationId": "corr-2000",
  "causationId": "evt-1999",
  "version": "2.0",
  "payload": {
    "queueDepth": 5
  }
}
```
```

---

# 6. Causality Model

Each event supports:

* `correlationId` → groups request lifecycle
* `causationId` → parent event ID

This enables full trace tree:

```
REQUEST_CREATED
 ├─ LB_FORWARD
 │   ├─ POD_RECEIVED
 │   │   ├─ MESSAGE_ENQUEUED
 │   │   └─ STATE_TRANSITION
```

Trace reconstruction is tree-based.

For bubbling and handler sequencing:

* `route` captures the ordered traversal of component URNs
* `hop` indicates the current handler index in `route`
* `emitter` is always the original source; `source` is the current handler

---

# 7. Event Ordering Guarantees

Ordering is defined as:

```
Sort by:
1. simulationTime ASC
2. sequence ASC
```

No reliance on wall clock time.

Routing order is defined solely by `route` and `hop`, not by global ordering.

---

# 8. Event Storage Model

Event log is:

* Append-only
* Immutable
* Indexed by simulationTime
* Indexed by correlationId
* Indexed by source

---

# 9. Idempotency Rules

Processing event E must:

* Only mutate state once
* Be replay-safe
* Not depend on external mutable state

---

# 10. Versioning Strategy

* `version` field mandatory
* Breaking changes increment major
* Additions increment minor
* No backward-compatibility guarantee across major versions

Example:

* 1.0
* 1.1
* 2.0

---

# 11. Extension Mechanism

Custom components may define:

```
type: "CUSTOM_EVENT"
category: "COMPONENT"
```

But MUST:

* Follow base contract
* Avoid side effects outside simulation
* Respect deterministic replay
* Use a stable namespace prefix

---

# 12. Validation Rules

Event must be rejected if:

* simulationTime < previous simulationTime
* Missing correlationId for MESSAGE category
* causationId refers to non-existent event
* sequence is non-monotonic
* namespace does not match type prefix
* route is empty or route[0] != emitter
* hop < 0 or hop >= route.length
* source != route[hop]
* route is mutated except by appending during bubbling

---

# 13. Deterministic Randomness Contract

If distribution sampling occurs:

* RNG seed stored in SIMULATION_STARTED
* Sample index recorded in event metadata
* No Math.random usage allowed

---

# 14. Future Extensions (Reserved Fields)

Reserved for v3:

* distributedSimulationId
* multiRegionTag
* costAttribution
* SLA_BREACH_EVENT

---

# Summary

This Event Schema Contract ensures:

* Replayability
* Causality tracing
* Failure modeling
* Timeline scrubbing
* Subgraph looping
* Deterministic simulation
* Extensibility
* Enterprise-grade auditability

---
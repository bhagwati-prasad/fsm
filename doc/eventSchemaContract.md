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

**Version: 1.0**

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
    "category",
    "timestamp",
    "simulationTime",
    "source",
    "causationId",
    "correlationId",
    "version"
  ],
  "properties": {
    "version": {
      "type": "string",
      "const": "1.0"
    },
    "eventId": {
      "type": "string",
      "description": "Globally unique event identifier"
    },
    "type": {
      "type": "string",
      "description": "Event name"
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
    "source": {
      "type": "string",
      "description": "URN of emitting component"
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
      "type": "number",
      "description": "Monotonic sequence for deterministic ordering"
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

---

# 4. Deterministic Replay Requirements

To guarantee deterministic replay:

* Event ordering = `(simulationTime, sequence)`
* RNG must be seeded
* No external time references allowed
* All randomness must be derived from simulation seed
* Event emission must be pure given input event

---

# 5. Event Type Definitions

Below are canonical event types.

---

# 5.1 SYSTEM Events

---

### SIMULATION_STARTED

```json
{
  "type": "SIMULATION_STARTED",
  "category": "SYSTEM",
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
  "type": "SIMULATION_COMPLETED",
  "category": "SYSTEM",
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
  "type": "STATE_TRANSITION",
  "category": "COMPONENT",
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
  "type": "CAPACITY_REACHED",
  "category": "COMPONENT",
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
  "type": "REQUEST_CREATED",
  "category": "MESSAGE",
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
  "type": "MESSAGE_ENQUEUED",
  "category": "MESSAGE",
  "payload": {
    "queueDepth": 23
  }
}
```

---

### MESSAGE_PROCESSED

```json
{
  "type": "MESSAGE_PROCESSED",
  "category": "MESSAGE",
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
  "type": "COMPONENT_FAILED",
  "category": "FAILURE",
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
  "type": "COMPONENT_RECOVERED",
  "category": "FAILURE",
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
  "type": "METRIC_EMITTED",
  "category": "METRIC",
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
  "type": "LOOP_STARTED",
  "category": "USER",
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
  "type": "TIME_SCRUBBED",
  "category": "USER",
  "payload": {
    "from": 12000,
    "to": 8000
  }
}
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

---

# 7. Event Ordering Guarantees

Ordering is defined as:

```
Sort by:
1. simulationTime ASC
2. sequence ASC
```

No reliance on wall clock time.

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
* Backward-compatible additions increment minor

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

---

# 12. Validation Rules

Event must be rejected if:

* simulationTime < previous simulationTime
* Missing correlationId for MESSAGE category
* causationId refers to non-existent event
* sequence is non-monotonic

---

# 13. Deterministic Randomness Contract

If distribution sampling occurs:

* RNG seed stored in SIMULATION_STARTED
* Sample index recorded in event metadata
* No Math.random usage allowed

---

# 14. Future Extensions (Reserved Fields)

Reserved for v2:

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
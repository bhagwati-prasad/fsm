Excellent. Below is a **formal Technical Architecture Document (TAD)** followed by a **JSON Schema Specification (v1.0)** for your platform.

---

# 📘 Technical Architecture Document (TAD)

## 1. System Overview

**Product Name (Working):** StateCraft
**Category:** Architecture Modeling + Discrete Event Simulation Platform
**Primary Users:** Cloud & Enterprise Architects

StateCraft is a web-based system that allows users to:

1. Model architecture visually
2. Execute architecture as a finite state machine–driven discrete event simulation
3. Analyze performance, bottlenecks, and failures
4. Replay and scrub execution timelines
5. Loop subgraphs for repeated scenario testing

---

# 2. Architectural Principles

1. **Everything is a State Machine**
2. **Everything communicates via Events**
3. **Simulation is Discrete Event–Driven**
4. **Deterministic Replay is First-Class**
5. **Engine is Headless and UI-Agnostic**
6. **Architecture Models are Versioned & Serializable**

---

# 3. High-Level System Architecture

```
+------------------------+
|        Web UI          |
|------------------------|
| Diagram Editor         |
| Timeline Controller    |
| Metrics Dashboard      |
+-----------+------------+
            |
            v
+------------------------+
| Visualization Engine   |
|------------------------|
| Canvas/WebGL Renderer  |
| State Binding Layer    |
+-----------+------------+
            |
            v
+------------------------+
| Simulation Core Engine |
|------------------------|
| Event Scheduler        |
| FSM Processor          |
| Metrics Engine         |
| Snapshot Manager       |
+-----------+------------+
            |
            v
+------------------------+
| Persistence Layer      |
|------------------------|
| Architecture Store     |
| Event Log Store        |
| Snapshot Store         |
+------------------------+
```

---

# 4. Core Engine Architecture

## 4.1 Simulation Engine Type

Discrete Event Simulation (DES)

Core Loop:

```
while eventQueue not empty:
    event = popMinTimestamp()
    processEvent(event)
    updateComponentState()
    emitDerivedEvents()
    recordMetrics()
```

### Why DES?

* Efficient for sparse events
* Supports stochastic modeling
* Enables scrubbing
* Enables deterministic replay

---

## 4.2 Core Modules

---

### 4.2.1 Event Scheduler

**Responsibility:**

* Maintain priority queue sorted by `timestamp`
* Ensure deterministic ordering
* Support time travel (replay)

Data Structure:

* Min-heap (binary heap)
* Secondary sort key: eventId

---

### 4.2.2 FSM Processor

Each component contains an FSM:

* `initialState`
* `states`
* `transitions`

On event:

1. Evaluate transitions where `trigger == event.type`
2. Evaluate guard condition
3. Transition state
4. Execute action
5. Emit new events

---

### 4.2.3 Metrics Engine

Tracks:

* Throughput
* Latency (mean, p95, p99)
* Queue depth over time
* Utilization
* Drop rate
* Failure rate

Supports:

* Rolling windows
* Snapshot-based reconstruction

---

### 4.2.4 Snapshot Manager

Supports timeline scrubbing.

Two mechanisms:

1. Periodic full snapshot every N events
2. Event replay from nearest checkpoint

Snapshot contains:

```
componentId → currentState
componentId → metrics
eventQueue snapshot
simulationTime
```

---

### 4.2.5 Subgraph Loop Engine

Allows:

* Selection of subgraph
* Isolation from external edges
* Synthetic traffic injection
* Monte Carlo repetition
* Distribution metrics aggregation

---

# 5. Component Model

---

## 5.1 BaseComponent (Abstract)

All components inherit from this.

Fields:

* `urn`
* `name`
* `type`
* `fsm`
* `config`
* `ports`
* `visualCues`
* `metrics`

---

## 5.2 Component Categories

### Cloud Components

* VM
* Container
* Kubernetes Pod
* Load Balancer
* NAT
* PubSub
* Queue
* Database

### Software Components

* Service
* Worker
* EventBus
* Redux Store
* Circuit Breaker
* Rate Limiter

---

# 6. Event Model

Event structure (as per EventSchemaContract v1.0):

**Required Fields:**
* `eventId` - Globally unique identifier
* `type` - Event name
* `category` - Event classification (SYSTEM, COMPONENT, MESSAGE, FAILURE, METRIC, USER)
* `timestamp` - Wall clock time (ms)
* `simulationTime` - Logical simulation time
* `source` - URN of emitting component
* `causationId` - Parent event ID for causality tracking
* `sequence` - Monotonic sequence for deterministic ordering
* `version` - Schema version ("1.0")

**Optional Fields:**
* `target` - Target component URN
* `payload` - Event-specific data
* `metadata` - Additional metadata
* `correlationId` - Tracks single request flow

Supports request tracing similar in philosophy to Jaeger. Deterministic ordering via `(simulationTime, sequence)` tuple.

---

# 7. Simulation Modes

| Mode          | Description              |
| ------------- | ------------------------ |
| Logical       | Control flow only        |
| Deterministic | Fixed rates & latency    |
| Stochastic    | Random distributions     |
| Failure       | Inject crash, saturation |

---

# 8. Performance Modeling

Queue modeling using:

Utilization:

```
ρ = λ / μ
```

Expected queue length:

```
L = ρ / (1 − ρ)
```

Expected wait time:

```
W = 1 / (μ − λ)
```

Supported distributions:

* Constant
* Uniform
* Normal
* Exponential
* Poisson

---

# 9. Persistence Architecture

Architecture JSON:

* Versioned
* Git diffable
* Deterministic replayable

Event Log:

* Append-only
* Immutable

Snapshots:

* Indexed by timestamp

---

# 10. Non-Functional Requirements

* Deterministic replay (seeded RNG)
* Scrub < 100ms restore
* 500+ components supported
* 50k+ events per run
* Pluggable component model

---

# 11. Deployment Architecture

Phase 1:

* Web-only SPA
* Client-side simulation

Phase 2:

* Server-side heavy simulation (optional)
* Cloud-based persistence

---

# 12. Security Model

* No arbitrary code execution in plugins
* Sandbox component extensions
* Validate architecture JSON against schema

---

# 📘 JSON Schema Specification (v1.0)

Below is the formal schema definition.

---

## Root Architecture Schema

```json
{
  "$schema": "http://json-schema.org/draft-07/schema#",
  "title": "StateCraft Architecture Model",
  "type": "object",
  "required": ["version", "components", "connections", "simulationConfig"],
  "properties": {
    "version": {
      "type": "string"
    },
    "components": {
      "type": "array",
      "items": { "$ref": "#/definitions/component" }
    },
    "connections": {
      "type": "array",
      "items": { "$ref": "#/definitions/connection" }
    },
    "simulationConfig": {
      "$ref": "#/definitions/simulationConfig"
    }
  },
  "definitions": {
    "component": {
      "type": "object",
      "required": ["urn", "type", "fsm", "config"],
      "properties": {
        "urn": { "type": "string" },
        "name": { "type": "string" },
        "type": { "type": "string" },
        "config": { "$ref": "#/definitions/componentConfig" },
        "fsm": { "$ref": "#/definitions/fsm" },
        "ports": {
          "type": "array",
          "items": { "$ref": "#/definitions/port" }
        },
        "visualCues": { "$ref": "#/definitions/visualCues" },
        "metrics": { "$ref": "#/definitions/metrics" }
      }
    },
    "componentConfig": {
      "type": "object",
      "properties": {
        "maxIngressRate": { "$ref": "#/definitions/distribution" },
        "maxEgressRate": { "$ref": "#/definitions/distribution" },
        "capacity": { "type": "number" },
        "failureProbability": { "type": "number", "minimum": 0, "maximum": 1 }
      }
    },
    "distribution": {
      "type": "object",
      "required": ["type"],
      "properties": {
        "type": {
          "enum": ["constant", "normal", "exponential", "poisson", "uniform"]
        },
        "params": {
          "type": "object"
        }
      }
    },
    "fsm": {
      "type": "object",
      "required": ["initialState", "states", "transitions"],
      "properties": {
        "initialState": { "type": "string" },
        "states": {
          "type": "array",
          "items": { "type": "string" }
        },
        "transitions": {
          "type": "array",
          "items": { "$ref": "#/definitions/transition" }
        }
      }
    },
    "transition": {
      "type": "object",
      "required": ["from", "to", "trigger"],
      "properties": {
        "from": { "type": "string" },
        "to": { "type": "string" },
        "trigger": { "type": "string" },
        "guard": { "type": "string" },
        "action": { "type": "string" }
      }
    },
    "connection": {
      "type": "object",
      "required": ["from", "to"],
      "properties": {
        "from": { "type": "string" },
        "to": { "type": "string" },
        "latency": { "$ref": "#/definitions/distribution" }
      }
    },
    "port": {
      "type": "object",
      "required": ["name", "direction"],
      "properties": {
        "name": { "type": "string" },
        "direction": { "enum": ["ingress", "egress"] }
      }
    },
    "visualCues": {
      "type": "object",
      "properties": {
        "defaultColor": { "type": "string" },
        "stateColors": {
          "type": "object",
          "additionalProperties": { "type": "string" }
        }
      }
    },
    "metrics": {
      "type": "object",
      "properties": {
        "throughput": { "type": "array", "items": { "type": "string" } },
        "latency": { "type": "array", "items": { "type": "string" } },
        "utilization": { "type": "array", "items": { "type": "string" } }
      }
    },
    "simulationConfig": {
      "type": "object",
      "required": ["mode", "duration"],
      "properties": {
        "mode": {
          "enum": ["logical", "deterministic", "stochastic", "failure"]
        },
        "seed": { "type": "number" },
        "duration": { "type": "number" }
      }
    }
  }
}
```

---

# Conclusion

You now have:

1. A formal Technical Architecture Document
2. A versioned JSON Schema specification
3. Deterministic simulation structure
4. FSM-driven extensible model
5. Scrubbable and loopable simulation foundation

---
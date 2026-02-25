# StateCraft - Core Modules & Directory Structure

**Version: 1.0**  
**Status: Baseline Architecture**

---

## 1. Directory Structure Overview

```
statecraft/
├── core/                          # Headless engine (zero UI dependencies)
│   ├── engine/
│   │   ├── SimulationEngine.js    # DES scheduler, event loop
│   │   ├── EventScheduler.js      # Min-heap, timestamp ordering
│   │   ├── FSMProcessor.js        # State machine executor
│   │   └── SnapshotManager.js     # Timeline snapshots + restore
│   │
│   ├── components/
│   │   ├── BaseComponent.js       # Abstract base class
│   │   ├── Component.js           # Concrete component class
│   │   ├── CompositeComponent.js  # Nested graph support
│   │   └── Registry.js            # Component type registry
│   │
│   ├── events/
│   │   ├── Event.js               # Event class
│   │   ├── EventBus.js            # Global namespaced event bus
│   │   ├── EventLog.js            # Append-only event log
│   │   └── schemas/
│   │       └── eventSchema.json   # Event validation schema
│   │
│   ├── metrics/
│   │   ├── MetricsEngine.js       # Throughput, latency, etc.
│   │   ├── QueueTheory.js         # ρ, L, W calculations
│   │   └── MetricsCollector.js    # Per-component aggregation
│   │
│   ├── storage/
│   │   ├── StorageManager.js      # Abstraction layer
│   │   ├── drivers/
│   │   │   ├── LocalStorageDriver.js
│   │   │   ├── IndexDBDriver.js
│   │   │   ├── SessionStorageDriver.js
│   │   │   └── RemoteDriver.js
│   │   └── schema.json            # Storage contract
│   │
│   ├── graph/
│   │   ├── Graph.js               # Graph algorithms
│   │   ├── Validator.js           # Connection validation
│   │   └── Serializer.js          # Graph to/from JSON
│   │
│   ├── time/
│   │   ├── Clock.js               # Simulation time management
│   │   └── TimeTravel.js          # Scrubbing + replay
│   │
│   └── utils/
│       ├── URN.js                 # URN uniqueness + parsing
│       ├── UUID.js                # Event ID generation
│       ├── Seeding.js             # Deterministic RNG
│       └── Distributions.js       # Constant, Normal, Exponential, Poisson, Uniform
│
├── library/                       # Preconfigured component definitions (per-component folders)
│   ├── cloud/
│   │   ├── aws/
│   │   │   ├── Queue/
│   │   │   │   ├── Queue.json
│   │   │   │   ├── Queue.js              # Optional
│   │   │   │   ├── queue.md              # Optional
│   │   │   │   └── queue-example.js      # Optional
│   │   │   ├── SNS/
│   │   │   │   ├── SNS.json
│   │   │   │   ├── SNS.js
│   │   │   │   ├── sns.md
│   │   │   │   └── sns-example.js
│   │   │   ├── SQS/
│   │   │   │   ├── SQS.json
│   │   │   │   ├── SQS.js
│   │   │   │   ├── sqs.md
│   │   │   │   └── sqs-example.js
│   │   │   ├── Lambda/
│   │   │   │   ├── Lambda.json
│   │   │   │   ├── Lambda.js
│   │   │   │   ├── lambda.md
│   │   │   │   └── lambda-example.js
│   │   │   └── ...
│   │   ├── gcp/
│   │   │   ├── PubSub/
│   │   │   │   ├── PubSub.json
│   │   │   │   ├── PubSub.js
│   │   │   │   ├── pubsub.md
│   │   │   │   └── pubsub-example.js
│   │   │   ├── Dataflow/
│   │   │   │   ├── Dataflow.json
│   │   │   │   ├── Dataflow.js
│   │   │   │   ├── dataflow.md
│   │   │   │   └── dataflow-example.js
│   │   │   └── ...
│   │   └── azure/
│   │       ├── ServiceBus/
│   │       │   ├── ServiceBus.json
│   │       │   ├── ServiceBus.js
│   │       │   ├── servicebus.md
│   │       │   └── servicebus-example.js
│   │       └── ...
│   │
│   ├── software/
│   │   ├── Queue/
│   │   │   ├── Queue.json
│   │   │   ├── Queue.js
│   │   │   ├── queue.md
│   │   │   └── queue-example.js
│   │   ├── PubSub/
│   │   │   ├── PubSub.json
│   │   │   ├── PubSub.js
│   │   │   ├── pubsub.md
│   │   │   └── pubsub-example.js
│   │   └── ...
│   │
│   ├── infrastructure/
│   │   ├── Container/
│   │   │   ├── Container.json
│   │   │   ├── Container.js
│   │   │   ├── container.md
│   │   │   └── container-example.js
│   │   └── ...
│   │
│   ├── icons/                     # SVG icons library
│   │   ├── cloud-generic.svg
│   │   ├── queue.svg
│   │   ├── pubsub.svg
│   │   ├── service.svg
│   │   ├── database.svg
│   │   └── ...
│   │
│   └── connectionRules.json       # Invalid connection constraints
│
├── ui/
│   ├── UIBridge.js                # Abstraction layer to renderers
│   ├── EditorState.js             # Build mode state management
│   ├── SimulationController.js    # Play/pause/scrub logic
│   │
│   ├── renderers/
│   │   ├── d3/
│   │   │   ├── D3Renderer.js      # D3 implementation
│   │   │   ├── D3Canvas.js        # SVG drawing
│   │   │   ├── D3Animator.js      # Transitions + CSS classes
│   │   │   ├── D3Interactions.js  # Drag, drop, snap
│   │   │   └── D3Utils.js         # Helper calculations
│   │   │
│   │   ├── three/
│   │   │   ├── ThreeRenderer.js
│   │   │   ├── ThreeCamera.js
│   │   │   ├── ThreeAnimator.js
│   │   │   └── ThreeInteractions.js
│   │   │
│   │   └── konva/
│   │       ├── KonvaRenderer.js
│   │       ├── KonvaStage.js
│   │       ├── KonvaAnimator.js
│   │       └── KonvaInteractions.js
│   │
│   ├── components/
│   │   ├── Canvas.js              # Container
│   │   ├── ComponentNode.js       # Visual component
│   │   ├── DataBusLink.js         # Visual link
│   │   ├── Timeline.js            # Scrubber control
│   │   ├── EventLog.js            # Event list viewer
│   │   ├── MetricsPanel.js        # Stats dashboard
│   │   ├── ComponentDetails.js    # Info modal
│   │   ├── PropertyInspector.js   # Config editor
│   │   └── LoopConfigurator.js    # Loop section UI
│   │
│   ├── modes/
│   │   ├── BuildMode.js           # Drag-drop, edit
│   │   ├── SimulateMode.js        # Play, pause, scrub
│   │   └── AnalyzeMode.js         # Bottleneck detection
│   │
│   └── styles/
│       ├── base.css
│       ├── components.css
│       ├── animations.css
│       ├── timeline.css
│       └── responsive.css
│
├── app/
│   ├── App.js                     # Root application
│   ├── config.js                  # Global configuration
│   ├── index.html                 # Entry point
│   └── main.css                   # Global styles
│
├── tests/
│   ├── unit/
│   │   ├── engine/
│   │   ├── components/
│   │   ├── events/
│   │   ├── metrics/
│   │   ├── storage/
│   │   └── graph/
│   │
│   ├── integration/
│   │   ├── simulationFlow.test.js
│   │   ├── timelineControl.test.js
│   │   └── dataExport.test.js
│   │
│   └── fixtures/
│       ├── architectures/         # Sample diagrams
│       ├── components/            # Component definitions
│       └── events/                # Sample event logs
│
├── doc/
│   ├── architecture/
│   │   ├── 01-modules.md                    # THIS FILE
│   │   ├── 02-components-catalog.md
│   │   ├── 03-components-schemas.md
│   │   ├── 04-uibridge-spec.md
│   │   ├── 05-storage-driver.md
│   │   ├── 06-validation-rules.md
│   │   └── 07-mvp-features.md
│   │
│   ├── api/
│   │   ├── SimulationEngine.md
│   │   ├── EventBus.md
│   │   ├── Storage.md
│   │   └── UIBridge.md
│   │
│   ├── guides/
│   │   ├── creating-components.md
│   │   ├── writing-component-scripts.md
│   │   ├── integrating-renderer.md
│   │   └── deployment.md
│   │
│   └── examples/
│       ├── simple-queue.md
│       ├── microservices.md
│       └── failure-injection.md
│
└── samples/
    ├── architectures/
    │   ├── simple-queue.json
    │   ├── microservices-1.json
    │   ├── microservices-2.json
    │   └── failure-injection.json
    │
    └── html/
        ├── index.html             # With D3 renderer
        ├── styles.css
        └── app.js
```

---

## 2. Module Dependency Graph

```
┌─────────────────────────────────────────────────┐
│              UI Layer (Presentational)           │
│  ┌────────────────────────────────────────────┐ │
│  │ Renderers (D3, Three, Konva)               │ │
│  │ ↓ (write to canvas, emit user events)      │ │
│  ├────────────────────────────────────────────┤ │
│  │ UIBridge (lifcycle hooks, API facade)      │ │
│  │ ↓ (calls engine start/resume/step)         │ │
│  └────────────────────────────────────────────┘ │
└──────────────────┬──────────────────────────────┘
                   │
┌──────────────────▼──────────────────────────────┐
│         Core Engine (Headless / Pure Logic)     │
│ ┌────────────────────────────────────────────┐ │
│ │ SimulationEngine (main event loop)         │ │
│ │  ├─ EventScheduler (priority queue)        │ │
│ │  ├─ FSMProcessor (state transitions)       │ │
│ │  ├─ SnapshotManager (timeline support)     │ │
│ │  └─ Clock (time management)                │ │
│ ├────────────────────────────────────────────┤ │
│ │ Components Subsystem                       │ │
│ │  ├─ BaseComponent / Component              │ │
│ │  ├─ CompositeComponent (nested graphs)     │ │
│ │  └─ Registry (type resolution)             │ │
│ ├────────────────────────────────────────────┤ │
│ │ Event System                               │ │
│ │  ├─ EventBus (publish-subscribe)           │ │
│ │  ├─ EventLog (append-only history)         │ │
│ │  └─ Event (schema + validation)            │ │
│ ├────────────────────────────────────────────┤ │
│ │ Metrics Engine                             │ │
│ │  ├─ MetricsCollector (per-component)       │ │
│ │  ├─ QueueTheory (formulas)                 │ │
│ │  └─ Distributions (sampling)               │ │
│ ├────────────────────────────────────────────┤ │
│ │ Graph Subsystem                            │ │
│ │  ├─ Graph (algorithms)                     │ │
│ │  ├─ Validator (connection rules)           │ │
│ │  └─ Serializer (JSON I/O)                  │ │
│ ├────────────────────────────────────────────┤ │
│ │ Utils & Helpers                            │ │
│ │  ├─ URN (identity)                         │ │
│ │  ├─ UUID (events)                          │ │
│ │  ├─ Seeding (determinism)                  │ │
│ │  └─ Distributions (RNG)                    │ │
│ └────────────────────────────────────────────┘ │
└──────────────────┬──────────────────────────────┘
                   │
┌──────────────────▼──────────────────────────────┐
│        Persistence & Storage Layer               │
│ ┌────────────────────────────────────────────┐ │
│ │ StorageManager (abstraction + routing)     │ │
│ │  ├─ LocalStorageDriver                     │ │
│ │  ├─ IndexDBDriver                          │ │
│ │  ├─ SessionStorageDriver                   │ │
│ │  └─ RemoteDriver (WebSocket/HTTP)          │ │
│ └────────────────────────────────────────────┘ │
└─────────────────────────────────────────────────┘
```

---

## 3. Core Modules Detailed Descriptions

### 3.1 **Simulation Engine** (`core/engine/`)

**Responsibility:** DES event loop, time progression, state transitions

**Key Files:**
- `SimulationEngine.js` - Main loop orchestrator
  - `start(initialConfig)` - Initialize and begin
  - `pause()` / `resume()` - Timeline control
  - `step()` - Advance one event
  - `getState()` - Read current state (R/O)
  - `setConfiguration(componentUrn, newConfig)` - Mid-run reconfiguration

- `EventScheduler.js` - Min-heap priority queue
  - Deterministic ordering by (simulationTime, sequence)
  - Support for time travel (remove/reinsert)

- `FSMProcessor.js` - State machine executor
  - Guard/action evaluation
  - Event cascading (one event → multiple derived events)

- `SnapshotManager.js` - Timeline snapshots
  - Periodic snapshots every N events
  - Replay-from-checkpoint for scrubbing
  - Memory-efficient restore

---

### 3.2 **Components Subsystem** (`core/components/`)

**Responsibility:** Component lifecycle, composition, type registry

**Key Files:**
- `BaseComponent.js` - Abstract class
  - Properties: urn, name, type, fsm, config, ports, visualCues, metrics
  - Methods: `onEvent(event)`, `emitEvent(type, payload)`, `getState()`

- `Component.js` - Atomic component
  - Wraps user's component definition (JSON + optional .js)
  - Executes FSM transitions

- `CompositeComponent.js` - Nested graph
  - Contains internal subgraph of components
  - Internal FSM reflects child state
  - Handles port mapping (external → internal)

- `Registry.js` - Type resolution
  - Load component definitions from library
  - Resolve URN → component type
  - Plugin registration

---

### 3.3 **Event System** (`core/events/`)

**Responsibility:** Event creation, publication, logging, tracing

**Key Files:**
- `Event.js` - Immutable event class
  - All fields per eventSchema.json contract
  - Serializable to JSON

- `EventBus.js` - Global pub-sub
  - Namespaced subscriptions (e.g., `component:*`, `system:simulation-start`)
  - Deterministic ordering

- `EventLog.js` - Append-only history
  - Store events for replay
  - Query by time range, source, correlation ID
  - Replayable from any point

---

### 3.4 **Metrics Engine** (`core/metrics/`)

**Responsibility:** Performance measurement, queue theory math

**Key Files:**
- `MetricsCollector.js` - Per-component aggregation
  - Throughput (events/sec)
  - Latency percentiles (p50, p95, p99)
  - Queue depth over time
  - Utilization (busy time / total time)
  - Drop/failure rates

- `QueueTheory.js` - M/M/1 approximations
  - ρ = λ / μ
  - L = ρ / (1 - ρ)
  - W = 1 / (μ - λ)

- `MetricsEngine.js` - Orchestrator
  - Compute metrics in real-time
  - Rolling windows
  - Snapshot-based reconstruction

---

### 3.5 **Storage Layer** (`core/storage/`)

**Responsibility:** Persistence, data retrieval, driver abstraction

**Key Files:**
- `StorageManager.js` - Facade
  - `setDriver(driverType)` - Switch at init
  - `saveArchitecture(diagram)` - Serialize
  - `loadArchitecture(id)` - Deserialize
  - `saveEventLog(log)` - Append-only
  - `saveAnnotations(componentUrn, metadata)` - Optional separate store

- Drivers (pluggable):
  - `LocalStorageDriver.js` - Browser key-value
  - `IndexDBDriver.js` - Browser NoSQL
  - `SessionStorageDriver.js` - Temporary
  - `RemoteDriver.js` - HTTP/WebSocket

---

### 3.6 **Graph Subsystem** (`core/graph/`)

**Responsibility:** Architecture topology, validation, serialization

**Key Files:**
- `Graph.js` - Algorithms
  - DFS/BFS traversal
  - Cycle detection
  - Reachability analysis
  - Composite flattening

- `Validator.js` - Connection validation
  - Load `connectionRules.json`
  - Check (sourceType, targetType) compatibility
  - Component-specific constraints

- `Serializer.js` - Architecture JSON
  - Component → JSON
  - JSON → Component (with type resolution)
  - Config preservation

---

### 3.7 **Time Management** (`core/time/`)

**Responsibility:** Simulation clock, scrubbing, replay

**Key Files:**
- `Clock.js` - Logical time
  - Wall time vs simulation time
  - Time scale (1x, 10x, etc.)
  - Pause/resume semantics

- `TimeTravel.js` - Scrubbing
  - Seek to timestamp
  - Restore from nearest snapshot
  - Replay missing events

---

### 3.8 **Utilities** (`core/utils/`)

**Responsibility:** Helpers for identity, randomness, distributions

**Key Files:**
- `URN.js` - Unique Resource Names
  - Format: `urn:component:containerUrn:componentId`
  - Parsing and validation

- `UUID.js` - Event ID generation
  - Globally unique, deterministic under seed

- `Seeding.js` - Deterministic RNG
  - Seed initialization for stochastic consistency

- `Distributions.js` - Sampling
  - Constant, Uniform, Normal, Exponential, Poisson
  - Support parameterized config

---

### 3.9 **UI Bridge** (`ui/UIBridge.js`)

**Responsibility:** Abstraction layer between renderers and core engine

See detailed spec in `doc/architecture/04-uibridge-spec.md`

---

### 3.10 **Renderers** (`ui/renderers/`)

**Responsibility:** Canvas-specific drawing and interaction

Three implementations:
- **D3 Renderer** (MVP) - SVG-based 2D
- **Three.js Renderer** - WebGL 3D
- **Konva Renderer** - Canvas 2D/interactive

---

## 4. Module Load Order (Runtime Initialization)

```
1. Load core/utils/* (utils have no dependencies)
2. Load core/events/* (light dependencies)
3. Load core/components/* (depends on events)
4. Load core/storage/* (database drivers)
5. Load core/time/* (time management)
6. Load core/metrics/* (depends on distributions)
7. Load core/graph/* (depends on validator)
8. Load core/engine/* (depends on most)
9. Load library/* (component definitions)
10. Load ui/UIBridge
11. Load ui/renderers/* (specific renderer)
12. Load app/App.js (root)
```

---

## 5. Communication Patterns

### 5.1 Core → Renderer

```
Engine emits event
  → EventBus.publish("component:state-changed", {urn, newState, oldState})
  → UIBridge listens
  → UIBridge calls renderer.onComponentStateChange(urn, newState)
  → Renderer applies CSS class or updates visual property
```

### 5.2 Renderer → Core

```
User drags component on canvas
  → D3Renderer emits user interaction
  → UIBridge.onUserAction("dragComponent", {urn, newPosition})
  → UIBridge calls EditorState.moveComponent(urn, position)
  → EditorState updates diagram (no simulation impact in build mode)
```

### 5.3 User Input Flow (Simulation Control)

```
User clicks "Play"
  → SimulationController.play()
  → UIBridge.startSimulation(config)
  → SimulationEngine.start(config)
  → Event loop begins
  → Each event emitted via EventBus
  → Renderer subscribes, updates state
```

---

## 6. File Size Estimates (Reference Only)

| Module | Est. Lines | Est. Size |
|--------|-----------|-----------|
| SimulationEngine.js | 400-600 | ~12 KB |
| EventScheduler.js | 250-350 | ~8 KB |
| FSMProcessor.js | 200-300 | ~6 KB |
| Component.js | 300-400 | ~10 KB |
| EventBus.js | 150-200 | ~5 KB |
| MetricsEngine.js | 400-500 | ~12 KB |
| Graph.js | 300-400 | ~10 KB |
| StorageManager.js | 200-300 | ~8 KB |
| UIBridge.js | 250-350 | ~8 KB |
| D3Renderer.js | 600-800 | ~20 KB |
| **TOTAL (Core)** | **~3500-5000** | **~100-150 KB** |

---

## 7. Configuration Files (in Repository Root)

```
config.js
  - SIMULATION_DEFAULTS (speed, mode)
  - STORAGE_CONFIG (driver type, default)
  - SNAP_RADIUS (for component attach)
  - SNAPSHOT_INTERVAL (events between snapshots)
  - DEBUG_MODE
```

---

**Next:** Component Catalog & Schemas (doc/architecture/02-components-catalog.md)

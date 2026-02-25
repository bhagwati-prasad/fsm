# StateCraft - MVP Features & Workflows

**Version: 1.0**  
**Status: MVP Scope Definition**

**Target Release:** Phase 1 - Executable Architecture MVP

---

## 1. MVP Scope Summary

The MVP focuses on **fundamental architecture visualization + deterministic simulation** without stochastic modeling, failure injection, or real-time cloud integration.

| Feature | Included | Notes |
|---------|----------|-------|
| **Diagram Editor** | ✅ | Build mode with drag-drop |
| **Component Library** | ✅ | ~15 core components |
| **Simulation Engine** | ✅ | DES, deterministic only |
| **Timeline Control** | ✅ | Play, pause, scrub, step |
| **Event Logging** | ✅ | Append-only, queryable |
| **Metrics Dashboard** | ✅ | Basic throughput, latency, queue depth |
| **D3 Renderer** | ✅ | 2D SVG-based visualization |
| **Storage (LocalStorage)** | ✅ | Browser-only persistence |
| **Export/Import** | ✅ | JSON architecture + logs |
| **Stochastic Mode** | ❌ | Phase 2 |
| **Failure Injection** | ❌ | Phase 2 |
| **Loop Sections** | ❌ | Phase 2 (basic support only) |
| **Composites** | ❌ | Phase 2 (nested graphs) |
| **Three.js Renderer** | ❌ | Phase 2 |
| **Konva Renderer** | ❌ | Phase 2 |
| **Remote Storage** | ❌ | Phase 2 |
| **Collaboration** | ❌ | Phase 3 |

---

## 2. Core MVP Components

**Included in MVP Component Library:**

### Software (9 components)
1. Queue
2. PubSub
3. Service
4. Worker
5. Cache
6. Database
7. LoadBalancer
8. CircuitBreaker
9. RateLimiter

### Infrastructure (4 components)
10. Container
11. KubernetesPod
12. VM
13. Firewall

### Data Connectivity (1 component - special)
14. DataBus (replaces explicit edges)

**NOT in MVP:**
- Cloud-specific components (AWS SQS, GCP Pub/Sub, etc.) - Phase 2
- Advanced infrastructure (NAT, Proxy, Auto-Scaler) - Phase 2
- Behavioral patterns (Circuit Breaker for MVP just a pass-through) - Phase 2

---

## 3. User Workflows (MVP)

### 3.1 Workflow A: Create Simple Architecture

**Actor:** Cloud Architect  
**Goal:** Design a simple queue-based system
**Precondition:** App is open, in BUILD mode

```
1. User sees empty canvas with welcome prompt:
   "Drag and Drop components to create system"

2. User clicks "+" button (or drag from palette)
   → Selects "Queue" from library

3. Queue component appears on canvas with:
   - Default icon (SVG)
   - Default color (#3498db from visualCues)
   - Two default data-buses (one ingress, one egress)
   - Local URN: urn:component:root:queue-0

4. User drags component to reposition it
   → D3 updates position, stored in EditorState

5. User clicks info icon (ℹ️) on component
   → Modal opens showing:
     - Title: "Message Queue"
     - Description: "FIFO message queue"
     - Capabilities: [enqueue, dequeue, peek]
     - Usage: "Use for async message processing"
     - Current Config: {capacity: 10000, maxIngressRate: 1000}

6. User closes modal

7. User clicks configuration icon (⚙️) on component
   → PropertyInspector opens
   → User changes capacity to 5000
   → User saves
   → Component config updated in graph

8. User drags second component (Service) onto canvas
   → Service appears

9. User drags Service closer to Queue
   → Auto-snap occurs if within 50px radius
   → Connection suggested visually

10. User releases
    → System checks compatibility via Validator
    → Connection valid (Queue → Service)
    → DataBus created with default config (one-to-one, no latency)
    
11. User can now add more components or proceed to simulation

12. User clicks "Start Simulation"
    → Switches to SIMULATE mode
    → PropertyInspector and annotation icons disappear
    → Play/Pause/Stop controls appear
```

---

### 3.2 Workflow B: Run Deterministic Simulation

**Actor:** Cloud Architect  
**Goal:** Observe message flow through system
**Precondition:** Architecture created in BUILD mode

```
1. User switches to SIMULATE mode
   → UI rendering changes (edit icons hidden, state colors shown)

2. SimulationController displays:
   - Input dialog: "Provide initial input"
   - Dropdown: Simulation mode = "deterministic"
   - Dropdown: Speed = "1x" (real-time) | "10x" | "100x"
   - Input field: "Number of messages: 100"

3. User enters config and clicks "Play"
   → SimulationEngine.start({mode: 'deterministic', input: {count: 100}})
   → First message sent to first component (Queue)
   → After delay = component.config.processingLatency

4. Component transitions: IDLE → PROCESSING
   → Component FSM fires state-changed event
   → EventBus publishes: "component:queue-0:state-changed"
   → UIBridge.onComponentStateChange callback triggered
   → D3Renderer.updateComponentState called
   → CSS class applied: PROCESSING → orange color
   → CSS animation plays: pulse 0.5s infinite

5. Message arrives at Service after DataBus latency
   → Service.onEvent(MESSAGE_RECEIVED)
   → Service transitions IDLE → PROCESSING
   → Visual update

6. Service processes and emits response
   → Reaches next component or dies (if final)

7. Timeline progress bar updates
   → Show current time / total duration
   → User can scrub

8. Event Log accumulates:
   - evt-001: MESSAGE_RECEIVED, queue-0, time=0
   - evt-002: STATE_CHANGED, queue-0, IDLE→PROCESSING, time=0
   - evt-003: MESSAGE_SENT, queue-0, time=10
   - evt-004: MESSAGE_RECEIVED, service-0, time=15
   - ... etc

9. Metrics updated in real-time:
   - Queue throughput: 98 msg/sec
   - Queue latency: p50=5ms, p95=12ms
   - Service latency: p50=25ms, p95=45ms

10. User can:
    - Click "Pause" → simulation pauses
    - Click "Next" → executes one event
    - Click "Previous" → goes back one event (from snapshot)
    - Scrub timeline → jump to time T
    
11. Simulation completes (all events processed)
    → "Simulation Complete" message
    → Can review results or export

12. User exports results
    → Includes event log + metrics as JSON
```

---

### 3.3 Workflow C: Analyze Bottleneck

**Actor:** Cloud Architect  
**Goal:** Identify why system under-performs
**Precondition:** Simulation completed

```
1. User reviews Metrics Panel showing:
   - Queue throughput: 500 msg/sec (target: 1000)
   - Queue latency: p95=2000ms (target: <100ms)
   - Service latency: p50=5ms (seems fine)

2. User click "Analyze" button (or enters ANALYZE mode)
   → Triggers bottleneck detection

3. System scans metrics:
   - Queue has 8900/10000 capacity at peak
   - Service only processed 50% of time
   
4. Bottleneck identified:
   - "Service is too slow: capacity vs throughput mismatch"
   - Suggestion: "Increase Service concurrency or add LoadBalancer"

5. User switches back to BUILD mode
   → Pauses simulation
   → Can reconfigure Service.maxConcurrency

6. User changes Service.maxConcurrency from 10 to 50
   → Saves

7. User re-runs simulation with new config
   → Now Service throughput improves
   → Queue empties faster
   → New bottleneck may emerge elsewhere
```

---

### 3.4 Workflow D: Test with Different Inputs

**Actor:** Pipeline Engineer  
**Goal:** Test system with various load profiles
**Precondition:** Architecture defined

```
1. User creates three simulation runs:
   - Run 1: 100 messages, normal latency distribution
   - Run 2: 10 messages (low load test)
   - Run 3: 1000 messages (stress test)

2. For each run:
   - Simulation executed deterministically
   - Metrics collected
   - Event logs saved with ID: "sim-run-1", "sim-run-2", "sim-run-3"

3. User exports all three runs
   → JSON file contains:
     {
       "architecture": {...},
       "simulations": [
         { "config": {...}, "eventLog": [...], "metrics": {...} },
         { "config": {...}, "eventLog": [...], "metrics": {...} },
         { "config": {...}, "eventLog": [...], "metrics": {...} }
       ]
     }

4. User shares export with team for review
```

---

### 3.5 Workflow E: Annotate Components

**Actor:** Enterprise Architect  
**Goal:** Document architecture with notes
**Precondition:** In BUILD mode

```
1. User right-clicks on Queue component
   → Context menu: "Add Annotation"

2. Annotation dialog opens:
   - Title: "Input Queue"
   - Description: "Receives events from API gateway, critical path"
   - Metadata: {"owner": "backend-team", "sla": "99.99%"}

3. User saves
   → Annotation stored separately in localStorage
   → (Not included in architecture JSON by default)

4. Later, when user exports:
   → Checkbox: "Include annotations"
   → If checked, architecture JSON expanded with annotations array

5. Another user imports this JSON
   → Annotations merged with local annotations
   → No conflicts (user data is preserved)
```

---

## 4. Key Use Cases (MVP)

| Use Case | Workflow | Duration |
|----------|----------|----------|
| Design microservice architecture | 3A | ~30 min |
| Run 100-message load test | 3B | ~5 min |
| Identify bottleneck | 3C | ~10 min |
| Compare 3 scenarios | 3D | ~15 min |
| Document for team | 3E | ~10 min |

---

## 5. MVP Feature Checklist

### 5.1 Build Mode Features

- [x] Empty canvas with welcome prompt
- [x] Component palette (14 types)
- [x] Drag-drop components onto canvas
- [x] Auto-snap when close to another component
- [x] Reposition component by dragging
- [x] Delete component
- [x] Connect components via DataBus
- [x] Disconnect components
- [x] Visual feedback for invalid connections (with reason)
- [x] Edit component properties (config)
- [x] View component info (modal with description, capabilities)
- [x] Annotate component (title, description, metadata)
- [x] Clear canvas
- [x] Save architecture to LocalStorage
- [x] Load previous architecture
- [x] Export architecture as JSON

### 5.2 Simulate Mode Features

- [x] Switch to simulate mode (read-only rendering)
- [x] Input dialog for initial config
- [x] Simulation mode selector (deterministic only)
- [x] Simulation speed selector (1x, 10x, 100x)
- [x] Play button
- [x] Pause button
- [x] Stop button
- [x] Step forward (when paused)
- [x] Step backward (from snapshot)
- [x] Scrub to timeline position
- [x] Progress bar with current/total time
- [x] Event log viewer (list of events)
- [x] Filter events by component, type, time range
- [x] Real-time metrics display
- [x] Metrics history chart
- [x] Component state visualization (color changes)
- [x] Animation during state transitions
- [x] Message flow animation on data-buses (optional for MVP)

### 5.3 Renderer (D3) Features

- [x] Render components as circles/shapes with icon
- [x] Render connections as SVG paths with arrows
- [x] Apply CSS classes for states (IDLE, PROCESSING, FULL, FAILED)
- [x] Apply CSS animations for state-specific feedback
- [x] Hover effects
- [x] Click to select / get info
- [x] Drag to move (in build mode)
- [x] Fit to viewport button
- [x] Zoom controls
- [x] Pan controls
- [x] Grid snap (optional)

### 5.4 Storage Features

- [x] Save architecture to LocalStorage
- [x] Load architecture from LocalStorage
- [x] List saved architectures
- [x] Delete architecture
- [x] Append event log to LocalStorage
- [x] Retrieve event log (full or filtered)
- [x] Save/load annotations separately
- [x] Export all data as JSON
- [x] Import data from JSON
- [x] Handle quota exceeded (warn user)

### 5.5 Engine Features

- [x] Discrete Event Simulation (DES) deterministic mode
- [x] FSM state transitions with guards and actions
- [x] Event scheduling by timestamp
- [x] Component event handling
- [x] Metrics collection (throughput, latency, queue depth)
- [x] Snapshot-based timeline (scrubbing)
- [x] Cloned event replay for time travel
- [x] Pause/resume with state preservation
- [x] Step execution for frame-by-frame review
- [x] Event causality tracking

### 5.6 Validation Features

- [x] Prevent invalid component connections
- [x] Warn on unusual patterns
- [x] Validate component config
- [x] Check component capacity constraints
- [x] Prevent infinite nesting

---

## 6. Out of Scope for MVP

### Phase 2 (Stochastic & Failure)
- Stochastic distributions (Exponential, Poisson, etc.)
- Failure injection simulation
- Recovery strategies
- Auto-scaling modeling
- Loop sections with exit conditions

### Phase 3 (Advanced)
- Composite/nested components
- Three.js 3D renderer
- Konva canvas renderer
- Multi-user collaboration
- Cloud vendor-specific components
- Cost modeling
- Policy linting engine
- AI-powered suggestions

### Not Planned (Intentional Non-Goals)
- Real-time cloud integration
- IaC deployment (Terraform/Helm export)
- Execution on real infrastructure
- Real-time monitoring sync

---

## 7. Technical MVP Requirements

### Performance Targets
- Component render: <100ms for 100 components
- Scrub restore: <100ms for 1000 events
- Simulation speed: 10x real-time for moderate graphs
- Storage quota: <5MB for typical architecture + logs

### Browser Support
- Chrome/Chromium (latest 2 versions)
- Firefox (latest 2 versions)
- Safari (latest 2 versions)
- Edge (latest 2 versions)

### Dependencies (Minimal)
- **D3.js** (v7+) - visualization only
- **No UI framework** - vanilla JS
- **No build tools** - plain HTML/CSS/JS (initially)
- **JSON Schema** - for validation only

---

## 8. MVP Data Model Simplifications

### Simplified Component Schema (for MVP)

```json
{
  "urn": "urn:component:root:queue-0",
  "type": "Queue",
  "name": "Input Queue",
  "config": {
    "capacity": 10000,
    "maxIngressRate": 1000,
    "maxEgressRate": 800,
    "processingLatency": 0
  },
  "fsm": {
    "initialState": "IDLE",
    "states": ["IDLE", "PROCESSING", "FULL"],
    "transitions": [
      { "from": "IDLE", "to": "PROCESSING", "trigger": "MESSAGE_RECEIVED" },
      { "from": "PROCESSING", "to": "IDLE", "trigger": "MESSAGE_SENT" }
    ]
  },
  "position": { "x": 100, "y": 200 }
}
```

### Simplified Simulation Config

```json
{
  "mode": "deterministic",
  "seed": 42,
  "duration": 60000,
  "initialInput": {
    "count": 100,
    "componentUrn": "urn:component:root:queue-0"
  }
}
```

---

## 9. MVP Rollout Plan

### Week 1-2: Core Engine
- [x] SimulationEngine + EventScheduler
- [x] FSMProcessor
- [x] Component base class
- [x] Event system

### Week 3: Persistence
- [x] StorageManager + LocalStorageDriver
- [x] Architecture serialization

### Week 4: Validation
- [x] Graph validator
- [x] Connection rules

### Week 5: UIBridge + D3 Renderer
- [x] UIBridge implementation
- [x] D3 canvas and interactions

### Week 6: Editor (BUILD mode)
- [x] Drag-drop components
- [x] Delete, annotate, configure
- [x] Component palette

### Week 7: Simulator (SIMULATE mode)
- [x] Playback controls
- [x] Timeline scrubber
- [x] Metrics dashboard

### Week 8: Polish & Testing
- [x] Bug fixes
- [x] Performance optimization
- [x] E2E testing

---

## 10. Success Criteria for MVP

1. **Functional**
   - Users can create a 10-component architecture in <5 minutes
   - Simulate deterministically and replay any point in timeline
   - Export/import architecture without data loss

2. **Performance**
   - Canvas render <100ms for 50 components
   - Event scrub restore <100ms
   - Simulation runs at 10x or faster

3. **User Experience**
   - New user can complete basic workflow without documentation
   - All visual feedback is immediate (<200ms latency)
   - No console errors in normal usage

4. **Architectural**
   - Headless engine fully isolated from UI
   - D3 renderer pluggable via UIBridge (could swap for new renderer)
   - Storage driver abstraction proven (easy to add new drivers)

---

**Appendix A: Example MVP Architectures**

### Example 1: Simple Queue System

```
APIGateway → Queue → Service → Database
```

**Components:** 4
**Connections:** 3
**Typical sim time:** 10-30 seconds

### Example 2: Load-Balanced Services

```
APIGateway → LoadBalancer → Service [x3] → Database
```

**Components:** 6
**Connections:** 5
**Typical sim time:** 15-45 seconds

### Example 3: Event-Driven with Cache

```
EventSource → PubSub → {Service1, Service2, Service3}
Service1 → Cache
Service2 → Database
```

**Components:** 8
**Connections:** 6
**Typical sim time:** 20-60 seconds

---

**Next Steps After MVP:**
1. Gather user feedback
2. Implement Phase 2 features (stochastic, failure injection)
3. Add composite components
4. Release Three.js and Konva renderers
5. Plan enterprise features (collaboration, policy engine)


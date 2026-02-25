# StateCraft - Complete Architecture Documentation Index

**Version: 1.0**  
**Last Updated:** 2026-02-25  
**Status:** Ready for Development


---

## System Properties

### Event Driven
- Components emit events which (queue1.dispatch('processing')).
- It should update state of the queue, the attached components should listen to this event and change it's state accordingly.
- UI listenes to all events and changes the state of components by adding classes.

---

## 📋 Documentation Structure

All architecture documentation lives in `/doc/architecture/` and follows a logical progression:

### Phase 1: System Design (Foundation)
1. **[01-modules.md](01-modules.md)** - Core modules & directory structure
   - System-wide architecture
   - Module dependency graph
   - 10 core subsystems explained
   - File organization for ~3500-5000 LOC

2. **[02-components-catalog.md](02-components-catalog.md)** - Component definitions
   - Base component schema
   - 14 MVP components (software, infrastructure)
   - Component port definitions
   - Type hierarchy

3. **[03-components-schemas.md](03-components-schemas.md)** - Component-specific schemas
   - Detailed schema for each component type
   - FSM states and transitions
   - Configuration parameters
   - Custom script interface

### Phase 2: Integration Layer (Interfaces)
4. **[04-uibridge-spec.md](04-uibridge-spec.md)** - UIBridge interface
   - 80+ public methods for renderer integration
   - Lifecycle hooks (init, update, cleanup)
   - Data flow diagrams
   - Example D3 integration

5. **[05-storage-driver.md](05-storage-driver.md)** - Storage abstraction
   - StorageManager interface
   - LocalStorageDriver (MVP)
   - Driver base class (for future IndexDB, Remote)
   - Data schemas for architectures, annotations, event logs

### Phase 3: Constraints & Rules (Validation)
6. **[06-validation-rules.md](06-validation-rules.md)** - Connection constraints
   - 10+ MVP invalid connection rules
   - Component contract specifications
   - Constraint rules (nesting, cycles, etc.)
   - Rule override mechanism

### Phase 4: Product Definition (Features)
7. **[07-mvp-features.md](07-mvp-features.md)** - MVP scope & workflows
   - Complete MVP feature checklist
   - 5 detailed user workflows (A-E)
   - Use case mapping
   - Success criteria
   - 8-week development roadmap

---

## 🗂️ Logical Dependencies

```
01-modules.md (What exists)
├── 02-components-catalog.md (What components are available)
│   └── 03-components-schemas.md (How each component is defined)
│
├── 04-uibridge-spec.md (How UI connects to system)
│   └── 05-storage-driver.md (How data persists)
│
├── 06-validation-rules.md (What's allowed)
│
└── 07-mvp-features.md (What to build first)
    └── Ties them all together
```

---

## ⚙️ System Overview

### Architecture Stack
```
UI Layer (D3 Renderer)
    ↓
UIBridge (80+ methods, lifecycle hooks)
    ↓
Core Engine (Headless, DES, FSM, Metrics)
    ↓
Storage Layer (LocalStorage, future: IndexDB, Remote)
```

### 10 Core Modules
| Module | Purpose | LOC Est. |
|--------|---------|---------|
| SimulationEngine | DES event loop | 400-600 |
| EventScheduler | Min-heap priority queue | 250-350 |
| FSMProcessor | State machine execution | 200-300 |
| Components | Component lifecycle | 300-400 |
| EventBus | Pub-sub event system | 150-200 |
| MetricsEngine | Throughput, latency, queue depth | 400-500 |
| Graph | Topology & algorithms | 300-400 |
| StorageManager | Persistence abstraction | 200-300 |
| UIBridge | Renderer integration | 250-350 |
| Validators | Connection rules | 150-200 |

---

## 🎯 MVP Scope At a Glance

**Included:**
- ✅ 14 software/infrastructure components
- ✅ Deterministic simulation (no randomness)
- ✅ Timeline scrubbing + replay
- ✅ Event logging + metrics
- ✅ D3.js 2D renderer
- ✅ LocalStorage persistence
- ✅ Build mode (drag-drop editor)
- ✅ Simulate mode (playback + analysis)

**Excluded from MVP (Phase 2+):**
- ❌ Stochastic distributions
- ❌ Failure injection
- ❌ Composite/nested components
- ❌ Three.js & Konva renderers
- ❌ Loop sections
- ❌ Remote storage

---

## 📊 Key Data Structures

### Architecture Diagram (top-level)
```json
{
  "version": "1.0",
  "components": [Component],
  "connections": [DataBus],
  "config": SimulationConfig
}
```

### Component Instance
```json
{
  "urn": "urn:component:root:queue-1",
  "type": "Queue",
  "config": {capacity: 10000, maxIngressRate: 1000},
  "fsm": {initialState, states, transitions},
  "position": {x, y}
}
```

### Event (Global Event Bus)
```json
{
  "eventId": "evt-123",
  "type": "MESSAGE_RECEIVED",
  "category": "COMPONENT",
  "simulationTime": 1000,
  "source": "urn:component:root:queue-1",
  "causationId": "evt-122",
  "correlationId": "req-99",
  "payload": {...}
}
```

---

## 🔄 User Workflows (MVP)

### Workflow A: Create Architecture
**Duration:** ~30 minutes
1. Open app (BUILD mode)
2. Drag 4-5 components
3. Connect them (auto-snap)
4. Annotate titles/descriptions
5. Save to LocalStorage

### Workflow B: Run Simulation
**Duration:** ~5 minutes
1. Switch to SIMULATE mode
2. Set input (count, component)
3. Click Play
4. Watch states change, metrics update
5. Pause, step, scrub timeline

### Workflow C: Analyze Results
**Duration:** ~10 minutes
1. Review event log
2. Check metrics (throughput, latency, queue depth)
3. Identify bottleneck
4. Export results as JSON

### Workflow D: Compare Scenarios
**Duration:** ~15 minutes
1. Run 3 simulations with different configs
2. Compare metrics side-by-side
3. Export all runs in single JSON
4. Share with team

### Workflow E: Document for Team
**Duration:** ~10 minutes
1. Annotate all components
2. Add descriptions, metadata, ownership
3. Export with annotations included
4. Share via email/chat

---

## 📁 Directory Structure (Core) : Exists within '/src' directory

```
core/
├── engine/                 # DES Simulation
│   ├── SimulationEngine.js
│   ├── EventScheduler.js
│   ├── FSMProcessor.js
│   └── SnapshotManager.js
│
├── components/             # Component System
│   ├── BaseComponent.js
│   ├── Component.js
│   ├── CompositeComponent.js
│   └── Registry.js
│
├── events/                 # Event System
│   ├── Event.js
│   ├── EventBus.js
│   ├── EventLog.js
│   └── schemas/
│
├── metrics/                # Metrics Calculation
│   ├── MetricsEngine.js
│   ├── MetricsCollector.js
│   └── QueueTheory.js
│
├── storage/                # Persistence
│   ├── StorageManager.js
│   └── drivers/
│       ├── LocalStorageDriver.js
│       ├── IndexDBDriver.js (future)
│       └── RemoteDriver.js (future)
│
├── graph/                  # Graph Algorithms
│   ├── Graph.js
│   ├── Validator.js
│   └── Serializer.js
│
├── time/                   # Time Management
│   ├── Clock.js
│   └── TimeTravel.js
│
└── utils/                  # Helpers
    ├── URN.js
    ├── UUID.js
    ├── Seeding.js
    └── Distributions.js

library/                     # Component Definitions
├── software/
│   ├── Queue.json
│   ├── Service.json
│   └── ...
├── infrastructure/
│   ├── Container.json
│   ├── VM.json
│   └── ...
├── scripts/
│   ├── Queue.js
│   ├── Service.js
│   └── ...
├── icons/
│   └── *.svg
└── connectionRules.json

ui/
├── UIBridge.js             # Main interface
├── renderers/
│   └── d3/
│       ├── D3Renderer.js
│       ├── D3Canvas.js
│       ├── D3Animator.js
│       └── D3Interactions.js
├── modes/
│   ├── BuildMode.js
│   └── SimulateMode.js
└── styles/
    ├── base.css
    ├── animations.css
    └── responsive.css

tests/
├── unit/
├── integration/
└── fixtures/

doc/architecture/            # This documentation
├── 01-modules.md           (This structure)
├── 02-components-catalog.md
├── 03-components-schemas.md
├── 04-uibridge-spec.md
├── 05-storage-driver.md
├── 06-validation-rules.md
└── 07-mvp-features.md
```

---

## 🚀 Development Phases

### Phase 1: MVP (weeks 1-8)
**Goal:** Deterministic simulator with D3 renderer
- [ ] Core engine (Events, FSM, Scheduler, Snapshots)
- [ ] 14 base components
- [ ] LocalStorage driver
- [ ] UIBridge (80+ methods)
- [ ] D3 renderer (2D, SVG-based)
- [ ] Build mode (drag-drop editor)
- [ ] Simulate mode (playback controls)
- [ ] Metrics dashboard
- [ ] Export/import JSON

### Phase 2: Advanced (weeks 9-16)
**Goal:** Stochastic simulation + failure injection
- [ ] Stochastic distributions
- [ ] Failure injection engine
- [ ] Composite components (nested graphs)
- [ ] Loop sections with conditions
- [ ] Cloud vendor components (AWS, GCP, Azure)
- [ ] IndexDB driver
- [ ] 3D visualization (Three.js)
- [ ] Canvas rendering (Konva)

### Phase 3: Enterprise (weeks 17-24)
**Goal:** Collaboration + intelligence
- [ ] Real-time collaboration (WebSocket)
- [ ] Policy engine (lint rules)
- [ ] Cost modeling
- [ ] AI optimization suggestions
- [ ] Remote storage (backend API)
- [ ] Multi-user workspaces
- [ ] Timeline branching
- [ ] Version control (git-like)

---

## ✅ Validation Rules Summary

**Hard Errors (Block):**
- Database → Database
- Service → Firewall
- CircuitBreaker → Cache

**Warnings (Allow, but alert):**
- Cache → RateLimiter
- VM → Database
- LoadBalancer → LoadBalancer chain

**Info (Suggestions):**
- Service → Service (consider queue)
- PubSub → Consumer (add rate limiter)

---

## 🧪 Testing Strategy (MVP)

### Unit Tests
- SimulationEngine event processing
- FSM state transitions
- Component lifecycle
- Event scheduling
- Validator rules

### Integration Tests
- Full simulation workflow
- Timeline scrubbing
- Event log replay
- Storage persistence
- UIBridge callbacks

### E2E Tests
- Create architecture → simulate → export
- Load previous architecture → re-simulate
- Pause, step, scrub, resume

---

## 📚 Related Documentation

### Already Exists (in /doc/)
- [prd.md](../prd.md) - Product Requirements
- [techArch.md](../techArch.md) - Technical Architecture (older version)
- [eventSchemaContract.md](../eventSchemaContract.md) - Event specification

### To Create
- **API Reference** (autogen from JSDoc)
- **Component Development Guide** (how to write custom components)
- **Renderer Integration Guide** (how to build Three.js renderer)
- **Deployment Guide** (how to host StateCraft)
- **User Manual** (end-user docs)

---

## 🔍 Quick Reference

### When Building Feature X, Check:
- **New Component Type?** → See 02-components-catalog.md
- **Adding UI Interaction?** → See 04-uibridge-spec.md
- **Need to Persist Data?** → See 05-storage-driver.md
- **Connecting Components?** → See 06-validation-rules.md
- **Unsure of Scope?** → See 07-mvp-features.md

### File Organization Rationale:
- **01 → 07:** Natural progression from infrastructure → UI → features
- **Each doc:** Self-contained but cross-referenced
- **No duplication:** Single source of truth per topic
- **Appendices:** Examples and case studies

---

## 💾 Configuration Files

```javascript
// config.js (root level)
const CONFIG = {
  // Simulation defaults
  SIMULATION_DEFAULTS: {
    mode: 'deterministic',
    seed: 42,
    duration: 60000,
    speed: '1x'
  },

  // Storage
  STORAGE: {
    driver: 'localStorage',
    options: {}
  },

  // UI
  SNAP_RADIUS: 50,
  GRID_SIZE: 10,

  // Validation
  VALIDATION_MODE: 'strict',
  MAX_COMPONENTS: 500,

  // Debug
  DEBUG: false,
  LOG_EVENTS: false
};
```

---

## 🎓 Learning Path for New Developers

1. **Read 01-modules.md** → Get system overview (30 min)
2. **Read 02-components-catalog.md** → Understand component model (20 min)
3. **Pick a module** (e.g., SimulationEngine) → Read unit tests → Study code (60 min)
4. **Read 04-uibridge-spec.md** → Understand renderer integration (30 min)
5. **Read 07-mvp-features.md** → See real workflows (20 min)
6. **Implement first feature** (e.g., new component type) (120+ min)

---

## 🤝 Contributing

### Adding New Component (Phase 2)
1. Define JSON schema in `library/[category]/ComponentType.json`
2. Write tests in `tests/unit/components/`
3. Add to component registry
4. Update 02-components-catalog.md

### Adding New Validation Rule
1. Add rule object to `library/connectionRules.json`
2. Add test in `tests/unit/graph/validator.test.js`
3. Document in 06-validation-rules.md

### Implementing New Renderer (Phase 2)
1. Study 04-uibridge-spec.md
2. Implement IRenderer interface
3. Register in renderer factory
4. Add integration tests
5. Document in renderer guide

---

## 📞 Questions & Clarifications

**Q: Why LocalStorage-only for MVP?**
A: Simplicity + sufficient for single-user, single-device. IndexDB added in Phase 2 for larger datasets. Remote storage in Phase 3 for collaboration.

**Q: Why no UI framework?**
A: Reduce dependencies, keep headless engine pure, make it swap-friendly. D3 is lightweight visualization, not a framework.

**Q: How are composites done if not in MVP?**
A: Implement as regular nested Component objects in Phase 2. Current architecture supports it; just deprioritized for MVP.

**Q: Can I run this in Node.js?**
A: Engine yes, renderers no. Phase 2 can add server-side simulation for batch processing.

---

## 🎯 Success Metrics

- **Feature Completeness:** All 40+ MVP features in checklist ✅
- **Code Quality:** >80% test coverage for core engine
- **Performance:** Scrub <100ms, simulate 10x real-time
- **UX:** First-time user completes Workflow A in <10 min
- **Maintainability:** Clear module boundaries, <500 LOC per file

---

**Version History:**
| Version | Date | Changes |
|---------|------|---------|
| 1.0 | 2026-02-25 | Initial comprehensive documentation |
| TBD | TBD | Phase 2 updates (stochastic, composites) |

---

**Next:** Begin Phase 1 implementation. Start with core engine modules.

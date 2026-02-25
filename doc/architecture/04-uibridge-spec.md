# StateCraft - UIBridge Interface Specification

**Version: 1.0**  
**Status: API Contract for Renderer Integration**

---

## 1. Overview

The **UIBridge** is the abstraction layer that decouples the **headless simulation engine** from **renderer implementations** (D3, Three.js, Konva).

**Design Principle:** Medium bridge - provides lifecycle hooks (init, update, cleanup) without prescribing drawing primitives.

**Responsibility:**
1. Expose core engine APIs to renderers
2. Provide lifecycle callbacks for renderer initialization and cleanup
3. Translate UI events into engine commands
4. Subscribe to engine events and notify renderer of state changes
5. Manage simulation control (play, pause, resume, scrub, step)

---

## 2. UIBridge Class Structure

```javascript
class UIBridge {
  // ========================================
  // INITIALIZATION & LIFECYCLE
  // ========================================
  constructor(options = {})
  
  /**
   * Initialize the bridge and attach a renderer
   * @param {Object} renderer - Renderer implementation
   * @param {Object} config - Configuration
   * @returns {Promise<void>}
   */
  async init(renderer, config = {})
  
  /**
   * Called when renderer is ready
   * @returns {Promise<void>}
   */
  async onRendererReady()
  
  /**
   * Cleanup resources, pause simulation
   * @returns {Promise<void>}
   */
  async destroy()

  // ========================================
  // CORE ENGINE ACCESS
  // ========================================
  
  /**
   * Get the simulation engine instance
   * @returns {SimulationEngine}
   */
  getEngine()
  
  /**
   * Get the architecture graph
   * @returns {Graph}
   */
  getGraph()
  
  /**
   * Get storage manager
   * @returns {StorageManager}
   */
  getStorage()
  
  /**
   * Get event bus
   * @returns {EventBus}
   */
  getEventBus()

  // ========================================
  // SIMULATION CONTROL (Build Mode)
  // ========================================
  
  /**
   * Switch to BUILD mode (editing enabled)
   * @returns {void}
   */
  switchToBuildMode()
  
  /**
   * Switch to SIMULATE mode (read-only rendering + playback)
   * @returns {Promise<void>}
   */
  async switchToSimulateMode()
  
  /**
   * Get current mode
   * @returns {String} 'build' | 'simulate' | 'analyze'
   */
  getMode()

  // ========================================
  // DIAGRAM EDITING (Build Mode Only)
  // ========================================
  
  /**
   * Add component to diagram
   * @param {String} componentType - e.g., 'Queue', 'Service'
   * @param {Object} position - {x, y}
   * @param {Object} config - Optional override config
   * @returns {String} URN of created component
   */
  addComponent(componentType, position, config = {})
  
  /**
   * Remove component from diagram
   * @param {String} componentUrn - URN to remove
   * @returns {void}
   */
  removeComponent(componentUrn)
  
  /**
   * Move component on canvas
   * @param {String} componentUrn - URN to move
   * @param {Object} position - {x, y}
   * @returns {void}
   */
  moveComponent(componentUrn, position)
  
  /**
   * Connect two components with a data bus
   * @param {String} sourceUrn - Source component URN
   * @param {String} targetUrn - Target component URN
   * @param {Object} config - Data bus config (latency, type, etc.)
   * @returns {String} URN of created data bus, or null if invalid
   */
  connectComponents(sourceUrn, targetUrn, config = {})
  
  /**
   * Disconnect two components
   * @param {String} dataBusUrn - Data bus URN to remove
   * @returns {void}
   */
  disconnectComponents(dataBusUrn)
  
  /**
   * Update component annotation (title, description, metadata)
   * @param {String} componentUrn
   * @param {Object} annotation - {title, description, metadata}
   * @returns {Promise<void>}
   */
  async updateComponentAnnotation(componentUrn, annotation)
  
  /**
   * Group components into composite
   * @param {Array<String>} componentUrns - URNs to group
   * @param {String} compositeName - Name for new composite
   * @returns {String} URN of composite, or null if invalid
   */
  groupComponents(componentUrns, compositeName)
  
  /**
   * Ungroup composite back to original components
   * @param {String} compositeUrn - Composite URN to ungroup
   * @returns {Array<String>} Original component URNs
   */
  ungroupComponents(compositeUrn)
  
  /**
   * Get diagram state
   * @returns {Object} {components, connections, composites}
   */
  getDiagram()
  
  /**
   * Clear diagram
   * @returns {void}
   */
  clearDiagram()

  // ========================================
  // SIMULATION CONTROL (Simulate Mode)
  // ========================================
  
  /**
   * Start simulation with initial config
   * @param {Object} config - Simulation config
   *   - {String} mode: 'logical' | 'deterministic' | 'stochastic' | 'failure'
   *   - {Number} seed: Random seed (for stochastic)
   *   - {Number} duration: Max simulation time (ms)
   *   - {Object} initialInput: Input to first component
   * @returns {Promise<void>}
   */
  async startSimulation(config)
  
  /**
   * Pause simulation
   * @returns {void}
   */
  pauseSimulation()
  
  /**
   * Resume paused simulation
   * @returns {void}
   */
  resumeSimulation()
  
  /**
   * Execute one event/frame
   * Only available when paused or just after pause
   * @returns {Promise<void>}
   */
  async stepSimulation()
  
  /**
   * Stop simulation (reset to beginning)
   * @returns {void}
   */
  stopSimulation()
  
  /**
   * Scrub to specific simulation time
   * @param {Number} simulationTime - Time in ms
   * @returns {Promise<void>}
   */
  async scrubToTime(simulationTime)
  
  /**
   * Get current simulation time
   * @returns {Number}
   */
  getCurrentSimulationTime()
  
  /**
   * Get total simulation duration
   * @returns {Number}
   */
  getTotalSimulationDuration()
  
  /**
   * Get simulation status
   * @returns {Object} {status: 'idle'|'running'|'paused'|'finished', progress: 0-1}
   */
  getSimulationStatus()

  // ========================================
  // MID-RUN CONFIGURATION (Build & Simulate)
  // ========================================
  
  /**
   * Update component configuration during simulation
   * @param {String} componentUrn
   * @param {Object} newConfig - Config overrides
   * @returns {Promise<void>}
   */
  async updateComponentConfig(componentUrn, newConfig)
  
  /**
   * Get component configuration
   * @param {String} componentUrn
   * @returns {Object}
   */
  getComponentConfig(componentUrn)

  // ========================================
  // LOOP SECTIONS (Simulate Mode)
  // ========================================
  
  /**
   * Create a loop section for repeated execution
   * @param {Object} config - Loop config
   *   - {String} startComponentUrn: Entry point
   *   - {String} endComponentUrn: Exit point
   *   - {Number} iterations: How many times to loop
   *   - {Number} delayBetweenIterations: ms between end and restart
   *   - {Function} exitCondition: Optional function(iteration, metrics) -> boolean
   * @returns {String} Loop section ID
   */
  createLoopSection(config)
  
  /**
   * Cancel a loop section
   * @param {String} loopSectionId
   * @returns {void}
   */
  cancelLoopSection(loopSectionId)
  
  /**
   * Get active loop sections
   * @returns {Array<Object>}
   */
  getLoopSections()

  // ========================================
  // EVENT LOG & REPLAY
  // ========================================
  
  /**
   * Get event log
   * @param {Object} filters - Optional filters
   *   - {Number} startTime
   *   - {Number} endTime
   *   - {String} sourceUrn
   *   - {String} type
   * @returns {Array<Event>}
   */
  getEventLog(filters = {})
  
  /**
   * Replay events
   * @param {Array<Event>} events
   * @returns {Promise<void>}
   */
  async replayEvents(events)
  
  /**
   * Get event log filtering/query interface
   * @returns {EventLogQuery}
   */
  getEventLogQuery()

  // ========================================
  // COMPONENT INTROSPECTION
  // ========================================
  
  /**
   * Get component details (for info modal)
   * @param {String} componentUrn
   * @returns {Object} {title, description, capabilities, usage, ports, config}
   */
  getComponentDetails(componentUrn)
  
  /**
   * Get all available component types (for palette)
   * @returns {Array<Object>} [{type, name, icon, description}]
   */
  getAvailableComponentTypes()
  
  /**
   * Check if two components can connect
   * @param {String} sourceUrn
   * @param {String} targetUrn
   * @returns {Object} {canConnect: boolean, reason?: string}
   */
  canConnect(sourceUrn, targetUrn)
  
  /**
   * Get compatible targets for a component
   * @param {String} componentUrn
   * @returns {Array<String>} URNs of compatible components
   */
  getCompatibleTargets(componentUrn)

  // ========================================
  // METRICS & ANALYTICS
  // ========================================
  
  /**
   * Get metrics for a component
   * @param {String} componentUrn
   * @returns {Object} {throughput, latency, queueDepth, ...}
   */
  getComponentMetrics(componentUrn)
  
  /**
   * Get system-wide metrics
   * @returns {Object}
   */
  getSystemMetrics()
  
  /**
   * Get metric history for visualization
   * @param {String} componentUrn
   * @param {String} metricName
   * @returns {Array<{time, value}>}
   */
  getMetricHistory(componentUrn, metricName)

  // ========================================
  // DATA EXPORT/IMPORT
  // ========================================
  
  /**
   * Export architecture as JSON
   * @param {Object} options
   *   - {Boolean} includeAnnotations: Include local annotations
   *   - {Boolean} includeEventLog: Include event log
   * @returns {Promise<String>} JSON string
   */
  async exportArchitecture(options = {})
  
  /**
   * Import architecture from JSON
   * @param {String} jsonString
   * @param {Object} options
   *   - {Boolean} mergeAnnotations: Merge with existing
   * @returns {Promise<void>}
   */
  async importArchitecture(jsonString, options = {})
  
  /**
   * Export simulation results
   * @returns {Promise<String>} JSON with event log + metrics
   */
  async exportSimulationResults()

  // ========================================
  // EVENT SUBSCRIPTIONS (For Renderer)
  // ========================================
  
  /**
   * Subscribe to component state change
   * @param {String} componentUrn - Or '*' for all components
   * @param {Function} callback - Called with (urn, newState, oldState)
   * @returns {Function} Unsubscribe function
   */
  onComponentStateChange(componentUrn, callback)
  
  /**
   * Subscribe to component added
   * @param {Function} callback - Called with (componentUrn, definition)
   * @returns {Function} Unsubscribe function
   */
  onComponentAdded(callback)
  
  /**
   * Subscribe to component removed
   * @param {Function} callback - Called with (componentUrn)
   * @returns {Function} Unsubscribe function
   */
  onComponentRemoved(callback)
  
  /**
   * Subscribe to connection created
   * @param {Function} callback - Called with (dataBusUrn, sourceUrn, targetUrn)
   * @returns {Function} Unsubscribe function
   */
  onConnectionCreated(callback)
  
  /**
   * Subscribe to connection removed
   * @param {Function} callback - Called with (dataBusUrn)
   * @returns {Function} Unsubscribe function
   */
  onConnectionRemoved(callback)
  
  /**
   * Subscribe to mode change
   * @param {Function} callback - Called with (newMode)
   * @returns {Function} Unsubscribe function
   */
  onModeChange(callback)
  
  /**
   * Subscribe to simulation event (raw engine event)
   * @param {String} eventType - Or '*' for all events
   * @param {Function} callback - Called with (event)
   * @returns {Function} Unsubscribe function
   */
  onSimulationEvent(eventType, callback)
  
  /**
   * Subscribe to metrics update
   * @param {String} componentUrn - Or '*' for all
   * @param {Function} callback - Called with (componentUrn, metrics)
   * @returns {Function} Unsubscribe function
   */
  onMetricsUpdate(componentUrn, callback)
  
  /**
   * Subscribe to simulation status change
   * @param {Function} callback - Called with ({status, progress})
   * @returns {Function} Unsubscribe function
   */
  onSimulationStatusChange(callback)
}
```

---

## 3. Renderer Interface (What Renderers Must Implement)

The **UIBridge** calls these methods on the renderer:

```javascript
class IRenderer {
  // ========================================
  // LIFECYCLE
  // ========================================
  
  /**
   * Initialize renderer with DOM container
   * @param {HTMLElement} container
   * @param {Object} options
   * @returns {Promise<void>}
   */
  async init(container, options)
  
  /**
   * Called when UIBridge is ready to send updates
   * @returns {Promise<void>}
   */
  async onReady()
  
  /**
   * Cleanup and destroy renderer
   * @returns {Promise<void>}
   */
  async destroy()

  // ========================================
  // DIAGRAM UPDATES
  // ========================================
  
  /**
   * Render a component on canvas
   * @param {String} componentUrn
   * @param {Object} definition - Component schema
   * @param {Object} position - {x, y}
   * @returns {void}
   */
  renderComponent(componentUrn, definition, position)
  
  /**
   * Remove component from canvas
   * @param {String} componentUrn
   * @returns {void}
   */
  removeComponent(componentUrn)
  
  /**
   * Update component position
   * @param {String} componentUrn
   * @param {Object} position - {x, y}
   * @returns {void}
   */
  updateComponentPosition(componentUrn, position)
  
  /**
   * Render a connection (data bus) between components
   * @param {String} dataBusUrn
   * @param {String} sourceUrn
   * @param {String} targetUrn
   * @param {Object} config
   * @returns {void}
   */
  renderConnection(dataBusUrn, sourceUrn, targetUrn, config)
  
  /**
   * Remove connection from canvas
   * @param {String} dataBusUrn
   * @returns {void}
   */
  removeConnection(dataBusUrn)
  
  /**
   * Clear entire canvas
   * @returns {void}
   */
  clearCanvas()

  // ========================================
  // STATE VISUALIZATION
  // ========================================
  
  /**
   * Update component visual state
   * Called when component FSM state changes
   * @param {String} componentUrn
   * @param {String} newState - FSM state
   * @param {String} oldState
   * @returns {void}
   */
  updateComponentState(componentUrn, newState, oldState)
  
  /**
   * Animate message flow on connection
   * @param {String} dataBusUrn
   * @param {Object} message - Message data
   * @returns {Promise<void>} Resolves when animation completes
   */
  animateMessageFlow(dataBusUrn, message)
  
  /**
   * Update metrics display for component
   * @param {String} componentUrn
   * @param {Object} metrics - {throughput, latency, queueDepth, ...}
   * @returns {void}
   */
  updateMetrics(componentUrn, metrics)

  // ========================================
  // INTERACTION HANDLING
  // ========================================
  
  /**
   * Called when user clicks component
   * Should trigger UIBridge callback or internal state update
   * @param {String} componentUrn
   * @returns {void}
   */
  onComponentClick(componentUrn)
  
  /**
   * Called when user starts dragging component
   * @param {String} componentUrn
   * @returns {void}
   */
  onComponentDragStart(componentUrn)
  
  /**
   * Called while user drags component
   * @param {String} componentUrn
   * @param {Object} position - {x, y}
   * @returns {void}
   */
  onComponentDrag(componentUrn, position)
  
  /**
   * Called when user drops component
   * @param {String} componentUrn
   * @param {Object} position - {x, y}
   * @returns {void}
   */
  onComponentDrop(componentUrn, position)

  // ========================================
  // MODE & VISUALIZATION SWITCHING
  // ========================================
  
  /**
   * Switch visual appearance to BUILD mode
   * Show edit icons, handles, etc.
   * @returns {void}
   */
  switchToBuildMode()
  
  /**
   * Switch visual appearance to SIMULATE mode
   * Hide edit icons, show state colors
   * @returns {void}
   */
  switchToSimulateMode()
  
  /**
   * Request to fit diagram in viewport
   * @returns {void}
   */
  fitToViewport()
  
  /**
   * Highlight a component (e.g., during tracing)
   * @param {String} componentUrn
   * @param {String} color - Optional highlight color
   * @returns {void}
   */
  highlightComponent(componentUrn, color)
  
  /**
   * Clear all highlights
   * @returns {void}
   */
  clearHighlights()

  // ========================================
  // TIMELINE VISUALIZATION
  // ========================================
  
  /**
   * Update progress bar / timeline indicator
   * @param {Number} currentTime - Current simulation time
   * @param {Number} totalTime - Total duration
   * @returns {void}
   */
  updateTimeline(currentTime, totalTime)
  
  /**
   * Enable/disable scrubbing
   * @param {Boolean} enabled
   * @returns {void}
   */
  setTimelineScrubbingEnabled(enabled)

  // ========================================
  // NOTIFICATIONS & FEEDBACK
  // ========================================
  
  /**
   * Show error message
   * @param {String} message
   * @returns {void}
   */
  showError(message)
  
  /**
   * Show warning message
   * @param {String} message
   * @returns {void}
   */
  showWarning(message)
  
  /**
   * Show info message
   * @param {String} message
   * @returns {void}
   */
  showInfo(message)
  
  /**
   * Show toast notification (temporary)
   * @param {String} message
   * @param {Number} durationMs
   * @returns {void}
   */
  showToast(message, durationMs)
}
```

---

## 4. Data Flow Diagrams

### 4.1 Build Mode Data Flow

```
User Action (Drop Component)
    ↓
D3Renderer.onComponentDrop(urn, {x, y})
    ↓
UIBridge.moveComponent(urn, {x, y})
    ↓
EditorState.updateComponentPosition(urn, {x, y})
    ↓
Diagram in memory updated
    ↓
UIBridge.onComponentMoved callback fired
    ↓
D3Renderer receives notification
    ↓
D3Renderer.updateComponentPosition(urn, {x, y})
    ↓
SVG element repositioned on canvas
```

### 4.2 Simulation Start Flow

```
User clicks "Play"
    ↓
D3Renderer emits user action
    ↓
UIBridge.startSimulation(config)
    ↓
UIBridge.switchToSimulateMode()
    ↓
Renderer.switchToSimulateMode() called
    ↓
SimulationEngine.start(config)
    ↓
Event loop begins
    ↓
Each event published to EventBus
    ↓
Component FSM updates
    ↓
UIBridge.onComponentStateChange callback fired
    ↓
Renderer.updateComponentState(urn, newState) called
    ↓
CSS class applied to SVG element
    ↓
Animation plays (defined in component visualCues)
    ↓
Metrics updated
    ↓
UIBridge.onMetricsUpdate callback fired
    ↓
Renderer.updateMetrics(urn, metrics) called
    ↓
Charts/gauges updated
```

### 4.3 Scrubbing Flow

```
User drags timeline scrubber to time T
    ↓
D3Renderer emits scrub event
    ↓
UIBridge.scrubToTime(T)
    ↓
UIBridge.pauseSimulation() (ensure paused)
    ↓
SnapshotManager.restoreToTime(T)
    ↓
All component states restored from snapshot
    ↓
For each restored component:
  UIBridge.onComponentStateChange fired
  → Renderer.updateComponentState() called
  → Metrics updated
    ↓
Simulation resumed (if it was running)
```

---

## 5. Event Namespace Reference

UIBridge publishes to EventBus using these namespaces:

```javascript
// Component-related events
`component:${componentUrn}:state-changed`
`component:${componentUrn}:added`
`component:${componentUrn}:removed`
`component:${componentUrn}:config-changed`
`component:${componentUrn}:annotation-changed`

// Connection events
`connection:created`
`connection:${dataBusUrn}:removed`
`connection:${dataBusUrn}:message-flow`

// Mode events
`ui:mode-changed`
`ui:build-mode-entered`
`ui:simulate-mode-entered`

// Simulation events
`simulation:started`
`simulation:paused`
`simulation:resumed`
`simulation:stopped`
`simulation:scrubbed`
`simulation:step-executed`
`simulation:completed`

// Metrics events
`metrics:updated`
`metrics:${componentUrn}:updated`

// Errors
`ui:error`
`ui:warning`
```

---

## 6. Example: Implementing D3 Renderer Integration

```javascript
// D3Renderer.js - integrating with UIBridge

class D3Renderer extends IRenderer {
  async init(container, options) {
    this.container = container;
    this.svg = d3.select(container).append('svg');
    // ... D3 setup
  }

  onReady() {
    // Bridge is ready, set up subscriptions
    this.uiBridge.onSimulationEvent('component:*:state-changed', (urn, newState) => {
      this.updateComponentState(urn, newState);
    });
    
    this.uiBridge.onMetricsUpdate('*', (urn, metrics) => {
      this.updateMetrics(urn, metrics);
    });
  }

  renderComponent(componentUrn, definition, position) {
    const node = this.svg.append('g')
      .datum({ urn: componentUrn })
      .attr('class', `component ${definition.type}`)
      .attr('transform', `translate(${position.x}, ${position.y})`);

    node.append('circle').attr('r', 40);
    node.append('text').text(definition.name);
    
    node.on('click', () => {
      this.uiBridge.getComponentDetails(componentUrn);
    });
  }

  updateComponentState(componentUrn, newState) {
    const definition = this.uiBridge.getComponentDetails(componentUrn);
    const color = definition.visualCues.stateColors[newState];
    
    this.svg.select(`[data-urn="${componentUrn}"] circle`)
      .transition()
      .attr('fill', color);
    
    // Apply animation if defined
    const animation = definition.visualCues.animations[newState];
    if (animation) {
      this.svg.select(`[data-urn="${componentUrn}"]`)
        .classed(`anim-${newState}`, true);
    }
  }
}
```

---

**Next:** Storage Driver Architecture (doc/architecture/05-storage-driver.md)

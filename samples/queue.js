class QueueArchitectEngine {
  constructor(config) {
    this.config = config;
    this.currentState = config.lifecycle_management.fsm_logic.initial_state;
    this.metrics = {
      IngressRate: 0,
      EgressRate: 0,
      QueueDepth: 0,
      CircuitBroken: false
    };
  }

  // 1. Process incoming events and transition the FSM
  processEvent(event) {
    const transition = this.config.lifecycle_management.fsm_logic.transitions.find(
      (t) => t.from === this.currentState && t.event === event
    );

    if (transition) {
      console.log(`State Change: ${this.currentState} -> ${transition.to}`);
      this.currentState = transition.to;
    }
    return this.calculateStyles();
  }

  // 2. Update real-time metrics (e.g., from a WebSocket)
  updateMetrics(newMetrics) {
    this.metrics = { ...this.metrics, ...newMetrics };
    return this.calculateStyles();
  }

  // 3. Map State + Metrics to CSS Properties
  calculateStyles() {
    const baseStyle = this.config.visual_mapping.css_state_library[this.currentState];
    const cues = this.config.visual_mapping.dynamic_cues;

    // Evaluate dynamic math expressions defined in the JSON
    return {
      backgroundColor: baseStyle.bg,
      borderColor: baseStyle.border,
      opacity: baseStyle.opacity || 1.0,
      boxShadow: `0 0 ${this.evalMath(cues.box_shadow_spread)} rgba(0,0,0,0.2)`,
      borderWidth: this.evalMath(cues.stroke_width),
      borderStyle: this.metrics.CircuitBroken ? 'dotted' : 'solid',
      transition: 'all 0.3s ease-in-out'
    };
  }

  evalMath(expr) {
    // Simple mock evaluator for the JSON expressions
    const { IngressRate, QueueDepth } = this.metrics;
    if (expr.includes('log10')) {
        return `${2 + Math.log10(IngressRate + 1) * 2}px`;
    }
    if (expr.includes('QueueDepth')) {
        return `${Math.min(25, (QueueDepth / 1000000) * 50)}px`;
    }
    return expr;
  }
}

// Example Usage:
const queueSim = new QueueArchitectEngine(masterJSON);

// Simulate a "Retry Storm"
queueSim.updateMetrics({ IngressRate: 8000, QueueDepth: 500000 });
const uiUpdate = queueSim.processEvent("BACKPRESSURE_THRESHOLD_HIT");

console.log("Apply these styles to the Browser UI:", uiUpdate);
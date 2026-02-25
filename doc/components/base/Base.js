/**
 * Base Component Template
 * Minimal FSM and event hooks for reuse.
 */
class BaseComponent {
  constructor(config = {}) {
    this.states = {
      IDLE: 'IDLE',
      ACTIVE: 'ACTIVE',
      FAILED: 'FAILED'
    };

    this.currentState = this.states.IDLE;
    this.previousState = null;

    this.config = {
      maxConcurrency: 1,
      failureProbability: 0.0,
      ...config
    };

    this.metrics = {
      workStarted: 0,
      workCompleted: 0,
      errorCount: 0
    };
  }

  receiveWork(payload = {}) {
    if (this.currentState !== this.states.IDLE) {
      return false;
    }

    this._transition('WORK_RECEIVED');
    this.metrics.workStarted += 1;
    return payload;
  }

  completeWork() {
    if (this.currentState !== this.states.ACTIVE) {
      return false;
    }

    this._transition('WORK_COMPLETED');
    this.metrics.workCompleted += 1;
    return true;
  }

  fail(reason = 'ERROR') {
    this._transition('ERROR');
    this.metrics.errorCount += 1;
    return reason;
  }

  getState() {
    return {
      currentState: this.currentState,
      previousState: this.previousState,
      metrics: { ...this.metrics }
    };
  }

  _transition(trigger) {
    const transitions = {
      WORK_RECEIVED: {
        from: [this.states.IDLE],
        to: this.states.ACTIVE
      },
      WORK_COMPLETED: {
        from: [this.states.ACTIVE],
        to: this.states.IDLE
      },
      ERROR: {
        from: ['*'],
        to: this.states.FAILED
      }
    };

    const transition = transitions[trigger];
    if (!transition) return false;

    if (transition.from[0] !== '*' && !transition.from.includes(this.currentState)) {
      return false;
    }

    this.previousState = this.currentState;
    this.currentState = transition.to;
    return true;
  }
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = BaseComponent;
}

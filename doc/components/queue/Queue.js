/**
 * Enterprise Message Queue Simulator
 * Implements FSM-based queue with timing model, circuit breaker, and backpressure
 * 
 * Configuration: queue.json
 * Documentation: queue.md
 */

function createSeededRng(seed) {
  let state = seed >>> 0;
  return function next() {
    state += 0x6D2B79F5;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

class Queue {
  constructor(config = {}) {
    // FSM States
    this.states = {
      IDLE: 'IDLE',
      INGESTING: 'INGESTING',
      PROCESSING: 'PROCESSING',
      CONGESTED: 'CONGESTED',
      CIRCUIT_BROKEN: 'CIRCUIT_BROKEN',
      RECOVERING: 'RECOVERING',
      FAILED: 'FAILED'
    };

    this.currentState = this.states.IDLE;
    this.previousState = null;

    // Configuration (from queue.json defaults)
    this.config = {
      capacity: 10000000,
      maxMessageSizeKb: 256,
      maxIngressRate: 5000, // MPS
      maxEgressRate: 4000, // MPS
      failureProbability: 0.001,
      
      // Storage
      replicationFactor: 3,
      shardCount: 16,
      retentionPeriodSeconds: 1209600, // 14 days
      
      // Reliability
      idempotencyTtlSeconds: 86400, // 24 hours
      leaseTimeoutSeconds: 30,
      maxSojournSeconds: 300,
      visibilityTimeoutSeconds: 30,
      maxRetries: 5,
      retryInitialMs: 1000,
      retryMultiplier: 2.0,
      retryMaxMs: 32000,
      
      // Circuit Breaker
      errorBudgetPercentage: 0.05,
      errorRateThreshold: 0.05,
      cooldownPeriodSeconds: 60,
      
      // Backpressure
      ingressLimitMps: 5000,
      backpressureThresholdRatio: 1.5,
      
      // SLA
      warningThresholdPercent: 80,
      criticalThresholdPercent: 95,
      criticalLagSeconds: 300,

      // Eventing and determinism
      eventBus: null,
      componentUrn: 'urn:component:system:queue:enterprise-broker-001',
      eventVersion: '2.0',
      namespacePrefixes: {
        component: 'component',
        message: 'message',
        metric: 'metric',
        failure: 'failure'
      },
      seed: 1,
      simulationTimeStart: 0,
      simulationTimeStepMs: 1,
      clock: () => Date.now(),
      
      ...config
    };

    this.clock = this.config.clock;
    this.rng = createSeededRng(this.config.seed);
    this.simulationTime = this.config.simulationTimeStart;
    this.eventSequence = 0;
    this.messageSequence = 0;
    this.eventBus = this.config.eventBus || null;

    // Message queue and tracking
    this.messages = new Map(); // messageId -> message object
    this.messageQueue = []; // FIFO queue of message IDs
    this.deadLetterQueue = new Map();
    this.idempotencyCache = new Map(); // idempotencyToken -> messageId
    
    // Metrics
    this.metrics = {
      ingressCount: 0,
      egressCount: 0,
      deadLetterCount: 0,
      ingressRate: 0, // current
      egressRate: 0,  // current
      queueDepth: 0,
      retryCount: 0,
      duplicateCount: 0,
      slaDuplicateCount: 0,
      circuitBreakerTrips: 0,
      errorCount: 0,
      sojourns: [], // for percentile calculation
      queueWaitTimes: [],
      processingTimes: []
    };

    // State tracking
    this.circuitBreakerState = {
      tripped: false,
      tripTime: null,
      errorCount: 0
    };

    this.lastProcessTime = this.clock();
    this.lastIngressTime = this.clock();
  }

  /**
   * Process a message through the queue
   */
  receiveMessage(messageData) {
    const messageId = this.generateId();
    const idempotencyToken = messageData.idempotencyToken || null;

    // Guard: Capacity check
    if (this.messageQueue.length >= this.config.capacity) {
      this._emitEvent({
        type: 'CAPACITY_REACHED',
        namespace: this.config.namespacePrefixes.component,
        category: 'COMPONENT',
        payload: {
          capacity: this.config.capacity,
          currentLoad: this.messageQueue.length
        }
      });
      this._transition('MESSAGE_RECEIVED', { reason: 'capacity exceeded' });
      return null;
    }

    // Guard: Message size check
    const messageSizeKb = JSON.stringify(messageData).length / 1024;
    if (messageSizeKb > this.config.maxMessageSizeKb) {
      return null; // Reject oversized
    }

    // Transition: IDLE -> INGESTING
    this._transition('MESSAGE_RECEIVED');

    // Check for duplicate (idempotency)
    if (idempotencyToken) {
      if (this.idempotencyCache.has(idempotencyToken)) {
        this._transition('DUPLICATE_DETECTED');
        this.metrics.duplicateCount++;
        return this.idempotencyCache.get(idempotencyToken);
      }
      this.idempotencyCache.set(idempotencyToken, messageId);
    }

    // Create message object with timestamps
    const message = {
      id: messageId,
      data: messageData,
      idempotencyToken,
      ingressTimestamp: this.clock(),
      processingStartTime: null,
      egressTimestamp: null,
      state: this.states.INGESTING,
      retryCount: 0,
      leaseExpireTime: null
    };

    // Persist to storage
    this.messages.set(messageId, message);
    this.messageQueue.push(messageId);
    
    this.metrics.ingressCount++;
    this.metrics.queueDepth = this.messageQueue.length;

    this._emitEvent({
      type: 'MESSAGE_ENQUEUED',
      namespace: this.config.namespacePrefixes.message,
      category: 'MESSAGE',
      payload: {
        queueDepth: this.messageQueue.length
      }
    });

    // Transition: INGESTING -> PROCESSING
    this._transition('IDEMPOTENCY_VALIDATED');

    return messageId;
  }

  /**
   * Lease a message to a consumer
   */
  leaseMessage() {
    if (this.messageQueue.length === 0) {
      return null;
    }

    const messageId = this.messageQueue.shift();
    const message = this.messages.get(messageId);

    if (!message) return null;

    // Check for retention TTL expiry
    const age = (this.clock() - message.ingressTimestamp) / 1000;
    if (age > this.config.retentionPeriodSeconds) {
      this._transition('RETENTION_TTL_EXPIRED');
      this.deadLetterQueue.set(messageId, { ...message, reason: 'retention_ttl_expired' });
      this.metrics.deadLetterCount++;
      return null;
    }

    message.processingStartTime = this.clock();
    message.state = this.states.PROCESSING;
    message.leaseExpireTime = this.clock() + (this.config.leaseTimeoutSeconds * 1000);

    // Calculate queue wait time
    const queueWaitTime = message.processingStartTime - message.ingressTimestamp;
    this.metrics.queueWaitTimes.push(queueWaitTime);

    this.metrics.queueDepth = this.messageQueue.length;

    return message;
  }

  /**
   * Consumer acknowledges message completion
   */
  acknowledgeMessage(messageId) {
    const message = this.messages.get(messageId);
    if (!message) return false;

    if (message.state !== this.states.PROCESSING) {
      return false;
    }

    message.egressTimestamp = this.clock();
    message.state = null; // Message complete

    // Calculate metrics
    const processingTime = message.egressTimestamp - message.processingStartTime;
    const sojournsTime = message.egressTimestamp - message.ingressTimestamp;

    this.metrics.processingTimes.push(processingTime);
    this.metrics.sojourns.push(sojournsTime);

    // Check for SLA violation
    if (sojournsTime > (this.config.maxSojournSeconds * 1000)) {
      this._transition('SOJOURN_TIME_EXCEEDED');
      this.metrics.slaDuplicateCount++;
    }

    this._emitEvent({
      type: 'MESSAGE_PROCESSED',
      namespace: this.config.namespacePrefixes.message,
      category: 'MESSAGE',
      payload: {
        latency: processingTime
      }
    });

    // Transition: PROCESSING -> IDLE
    this._transition('MESSAGE_ACKNOWLEDGED');

    this.messages.delete(messageId);
    this.metrics.egressCount++;

    return true;
  }

  /**
   * Consumer NACK or lease timeout
   */
  nackMessage(messageId) {
    const message = this.messages.get(messageId);
    if (!message) return false;

    message.retryCount++;

    // Check max retries
    if (message.retryCount >= this.config.maxRetries) {
      this._transition('MAX_RETRIES_EXCEEDED');
      this.deadLetterQueue.set(messageId, { ...message, reason: 'max_retries_exceeded' });
      this.metrics.deadLetterCount++;
      this.messages.delete(messageId);
      return false;
    }

    // Calculate exponential backoff
    const backoffMs = Math.min(
      this.config.retryInitialMs * Math.pow(this.config.retryMultiplier, message.retryCount - 1),
      this.config.retryMaxMs
    );

    // Add jitter (10%)
    const jitteredBackoffMs = backoffMs * (0.9 + this._random() * 0.2);

    // Re-queue for retry
    message.processingStartTime = null;
    message.state = this.states.INGESTING;
    message.leaseExpireTime = null;

    this.messageQueue.push(messageId);
    this._transition('LEASE_TIMEOUT');
    this.metrics.retryCount++;

    this._emitEvent({
      type: 'MESSAGE_ENQUEUED',
      namespace: this.config.namespacePrefixes.message,
      category: 'MESSAGE',
      payload: {
        queueDepth: this.messageQueue.length,
        retry: true
      }
    });

    return true;
  }

  /**
   * Check for lease timeouts
   */
  checkLeaseTimeouts() {
    const now = this.clock();
    const expiredMessages = [];

    for (const [messageId, message] of this.messages.entries()) {
      if (message.state === this.states.PROCESSING &&
          message.leaseExpireTime &&
          now > message.leaseExpireTime) {
        expiredMessages.push(messageId);
      }
    }

    // Auto-nack expired messages
    expiredMessages.forEach(msgId => this.nackMessage(msgId));

    return expiredMessages.length;
  }

  /**
   * Detect and manage backpressure
   */
  updateBackpressure() {
    const ingressRate = this._calculateIngressRate();
    const egressRate = this._calculateEgressRate();

    this.metrics.ingressRate = ingressRate;
    this.metrics.egressRate = egressRate;

    // Guard: Backpressure threshold
    if (ingressRate > egressRate * this.config.backpressureThresholdRatio) {
      this._transition('BACKPRESSURE_THRESHOLD_HIT');
      return true;
    }

    // Guard: Capacity restored
    if (this.messageQueue.length < this.config.capacity * 0.8 &&
        this.currentState === this.states.CONGESTED) {
      this._transition('CAPACITY_RESTORED');
      return false;
    }

    return this.currentState === this.states.CONGESTED;
  }

  /**
   * Simulate error rate and circuit breaker
   */
  updateCircuitBreaker() {
    const errorRate = this.metrics.errorCount / Math.max(this.metrics.egressCount, 1);

    // Guard: Error rate exceeded
    if (errorRate > this.config.errorRateThreshold &&
        this.currentState === this.states.CONGESTED) {
      this._transition('ERROR_RATE_EXCEEDED');
      this.circuitBreakerState.tripped = true;
      this.circuitBreakerState.tripTime = Date.now();
      this.metrics.circuitBreakerTrips++;
      return true;
    }

    // Guard: Cooldown expired
    if (this.circuitBreakerState.tripped &&
        this.currentState === this.states.CIRCUIT_BROKEN) {
      const elapsed = (Date.now() - this.circuitBreakerState.tripTime) / 1000;
      if (elapsed > this.config.cooldownPeriodSeconds) {
        this._transition('COOLDOWN_EXPIRED');
        return false;
      }
    }

    // Guard: Recovery success
    if (this.currentState === this.states.RECOVERING &&
        errorRate < this.config.errorRateThreshold * 0.5) {
      this._transition('RECOVERY_SUCCESS');
      this.circuitBreakerState.tripped = false;
      return false;
    }

    return this.currentState === this.states.CIRCUIT_BROKEN;
  }

  /**
   * Simulate a random failure
   */
  simulateError() {
    if (this._random() < this.config.failureProbability) {
      this.metrics.errorCount++;
      return true;
    }
    return false;
  }

  /**
   * Get queue state snapshot
   */
  getState() {
    return {
      currentState: this.currentState,
      queueDepth: this.messageQueue.length,
      deadLetterSize: this.deadLetterQueue.size,
      metrics: {
        ingressCount: this.metrics.ingressCount,
        egressCount: this.metrics.egressCount,
        deadLetterCount: this.metrics.deadLetterCount,
        ingressRate: this.metrics.ingressRate,
        egressRate: this.metrics.egressRate,
        duplicateCount: this.metrics.duplicateCount,
        slaDuplicateCount: this.metrics.slaDuplicateCount,
        retryCount: this.metrics.retryCount,
        errorCount: this.metrics.errorCount,
        circuitBreakerTrips: this.metrics.circuitBreakerTrips,
        avgSojournMs: this._calculatePercentile(this.metrics.sojourns, 50),
        p95SojournMs: this._calculatePercentile(this.metrics.sojourns, 95),
        p99SojournMs: this._calculatePercentile(this.metrics.sojourns, 99),
        avgQueueWaitMs: this._calculateAverage(this.metrics.queueWaitTimes),
        avgProcessingMs: this._calculateAverage(this.metrics.processingTimes)
      },
      circuitBreaker: {
        tripped: this.circuitBreakerState.tripped,
        errorCount: this.circuitBreakerState.errorCount
      }
    };
  }

  /**
   * FSM Transition logic
   */
  _transition(trigger, context = {}) {
    const transitions = {
      MESSAGE_RECEIVED: {
        from: [this.states.IDLE],
        to: this.states.INGESTING,
        guard: () => this.messageQueue.length < this.config.capacity,
        action: () => {}
      },
      IDEMPOTENCY_VALIDATED: {
        from: [this.states.INGESTING],
        to: this.states.PROCESSING,
        guard: () => true,
        action: () => {}
      },
      DUPLICATE_DETECTED: {
        from: [this.states.INGESTING],
        to: this.states.IDLE,
        guard: () => true,
        action: () => this.metrics.duplicateCount++
      },
      MESSAGE_ACKNOWLEDGED: {
        from: [this.states.PROCESSING],
        to: this.states.IDLE,
        guard: () => true,
        action: () => {}
      },
      LEASE_TIMEOUT: {
        from: [this.states.PROCESSING],
        to: this.states.INGESTING,
        guard: () => true,
        action: () => this.metrics.retryCount++
      },
      MAX_RETRIES_EXCEEDED: {
        from: [this.states.INGESTING],
        to: this.states.FAILED,
        guard: () => true,
        action: () => this.metrics.deadLetterCount++
      },
      BACKPRESSURE_THRESHOLD_HIT: {
        from: ['*'],
        to: this.states.CONGESTED,
        guard: () => this.metrics.ingressRate > this.metrics.egressRate * this.config.backpressureThresholdRatio,
        action: () => {}
      },
      ERROR_RATE_EXCEEDED: {
        from: [this.states.CONGESTED],
        to: this.states.CIRCUIT_BROKEN,
        guard: () => true,
        action: () => this.metrics.circuitBreakerTrips++
      },
      COOLDOWN_EXPIRED: {
        from: [this.states.CIRCUIT_BROKEN],
        to: this.states.RECOVERING,
        guard: () => true,
        action: () => {}
      },
      RECOVERY_SUCCESS: {
        from: [this.states.RECOVERING],
        to: this.states.IDLE,
        guard: () => true,
        action: () => { this.circuitBreakerState.tripped = false; }
      },
      RECOVERY_FAILED: {
        from: [this.states.RECOVERING],
        to: this.states.CIRCUIT_BROKEN,
        guard: () => true,
        action: () => {}
      },
      CAPACITY_RESTORED: {
        from: [this.states.CONGESTED],
        to: this.states.IDLE,
        guard: () => this.messageQueue.length < this.config.capacity * 0.8,
        action: () => {}
      },
      SOJOURN_TIME_EXCEEDED: {
        from: [this.states.PROCESSING],
        to: this.states.FAILED,
        guard: () => true,
        action: () => this.metrics.slaDuplicateCount++
      },
      RETENTION_TTL_EXPIRED: {
        from: [this.states.INGESTING],
        to: this.states.FAILED,
        guard: () => true,
        action: () => {}
      }
    };

    const transition = transitions[trigger];
    if (!transition) {
      console.warn(`Unknown trigger: ${trigger}`);
      return false;
    }

    // Check guard
    if (!transition.guard()) {
      return false;
    }

    // Execute transition
    this.previousState = this.currentState;
    this.currentState = transition.to;
    transition.action();

    this._emitEvent({
      type: 'STATE_TRANSITION',
      namespace: this.config.namespacePrefixes.component,
      category: 'COMPONENT',
      payload: {
        fromState: this.previousState,
        toState: this.currentState,
        trigger
      }
    });

    if (this.currentState === this.states.FAILED) {
      this._emitEvent({
        type: 'COMPONENT_FAILED',
        namespace: this.config.namespacePrefixes.failure,
        category: 'FAILURE',
        payload: {
          reason: trigger,
          failureProbability: this.config.failureProbability
        }
      });
    }

    if (trigger === 'RECOVERY_SUCCESS') {
      this._emitEvent({
        type: 'COMPONENT_RECOVERED',
        namespace: this.config.namespacePrefixes.failure,
        category: 'FAILURE',
        payload: {
          recoveryTime: this.config.cooldownPeriodSeconds * 1000
        }
      });
    }

    return true;
  }

  // Helper methods

  generateId() {
    this.messageSequence += 1;
    return `msg-${String(this.messageSequence).padStart(8, '0')}`;
  }

  _nextEventSequence() {
    this.eventSequence += 1;
    return this.eventSequence;
  }

  _nextEventId() {
    return `evt-${String(this._nextEventSequence()).padStart(8, '0')}`;
  }

  _random() {
    return this.rng();
  }

  _nextSimulationTime() {
    const time = this.simulationTime;
    this.simulationTime += this.config.simulationTimeStepMs;
    return time;
  }

  _emitEvent({ type, namespace, category, payload = {}, target = null, metadata = {} }) {
    if (!this.eventBus) return;

    const event = {
      version: this.config.eventVersion,
      eventId: this._nextEventId(),
      type: `${namespace}.${type}`,
      namespace,
      category,
      timestamp: this.clock(),
      simulationTime: this._nextSimulationTime(),
      emitter: this.config.componentUrn,
      source: this.config.componentUrn,
      target,
      correlationId: metadata.correlationId || `corr-${String(this.eventSequence).padStart(8, '0')}`,
      causationId: metadata.causationId || null,
      sequence: this.eventSequence,
      route: [this.config.componentUrn],
      hop: 0,
      payload,
      metadata
    };

    this.eventBus.publish(event);
  }

  attachEventBus(eventBus) {
    this.eventBus = eventBus;
    if (!this.eventBus) return;

    this.eventBus.subscribe(this.config.namespacePrefixes.message, this.config.componentUrn, (event) => {
      this.consumeEvent(event);
    });
  }

  consumeEvent(event) {
    if (!event || !event.type || !event.namespace) return false;

    const type = event.type.split('.').slice(1).join('.');
    if (event.namespace === this.config.namespacePrefixes.message) {
      if (type === 'REQUEST_CREATED') {
        const messageData = event.payload && event.payload.message ? event.payload.message : event.payload;
        this.receiveMessage(messageData || {});
        return true;
      }

      if (type === 'MESSAGE_ACKNOWLEDGED' && event.payload && event.payload.messageId) {
        return this.acknowledgeMessage(event.payload.messageId);
      }

      if (type === 'MESSAGE_NACKED' && event.payload && event.payload.messageId) {
        return this.nackMessage(event.payload.messageId);
      }
    }

    return false;
  }

  _calculateIngressRate() {
    const now = this.clock();
    const elapsed = (now - this.lastIngressTime) / 1000;
    if (elapsed < 1) return this.metrics.ingressRate;
    
    const rate = this.metrics.ingressCount / elapsed;
    this.lastIngressTime = now;
    return Math.min(rate, this.config.maxIngressRate);
  }

  _calculateEgressRate() {
    const now = this.clock();
    const elapsed = (now - this.lastProcessTime) / 1000;
    if (elapsed < 1) return this.metrics.egressRate;
    
    const rate = this.metrics.egressCount / elapsed;
    this.lastProcessTime = now;
    return Math.min(rate, this.config.maxEgressRate);
  }

  _calculatePercentile(values, percentile) {
    if (values.length === 0) return 0;
    const sorted = [...values].sort((a, b) => a - b);
    const index = Math.ceil((percentile / 100) * sorted.length) - 1;
    return sorted[Math.max(0, index)];
  }

  _calculateAverage(values) {
    if (values.length === 0) return 0;
    return values.reduce((a, b) => a + b, 0) / values.length;
  }

  _calculateSLAViolationRate() {
    const violations = this.metrics.slaDuplicateCount;
    const total = this.metrics.egressCount;
    if (total === 0) return 0;
    return (violations / total) * 100;
  }

  // Public API for simulation

  /**
   * Run a simulation step
   */
  step() {
    // Check for lease timeouts
    this.checkLeaseTimeouts();

    // Update backpressure and circuit breaker
    this.updateBackpressure();
    this.updateCircuitBreaker();

    // Simulate random error
    this.simulateError();

    this._emitEvent({
      type: 'METRIC_EMITTED',
      namespace: this.config.namespacePrefixes.metric,
      category: 'METRIC',
      payload: {
        metricName: 'queueDepth',
        value: this.messageQueue.length
      }
    });

    return this.getState();
  }

  /**
   * Reset queue to initial state
   */
  reset() {
    this.currentState = this.states.IDLE;
    this.previousState = null;
    this.messages.clear();
    this.messageQueue = [];
    this.deadLetterQueue.clear();
    this.idempotencyCache.clear();
    
    this.metrics = {
      ingressCount: 0,
      egressCount: 0,
      deadLetterCount: 0,
      ingressRate: 0,
      egressRate: 0,
      queueDepth: 0,
      retryCount: 0,
      duplicateCount: 0,
      slaDuplicateCount: 0,
      circuitBreakerTrips: 0,
      errorCount: 0,
      sojourns: [],
      queueWaitTimes: [],
      processingTimes: []
    };

    this.circuitBreakerState = {
      tripped: false,
      tripTime: null,
      errorCount: 0
    };

    this.eventSequence = 0;
    this.messageSequence = 0;
    this.simulationTime = this.config.simulationTimeStart;
  }
}

// Export for Node.js/CommonJS environments
if (typeof module !== 'undefined' && module.exports) {
  module.exports = Queue;
}

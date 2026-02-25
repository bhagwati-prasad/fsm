# StateCraft - Component Catalog & Library

**Version: 1.0**  
**Status: Reference Definition**

---

## 1. Overview

All components are **instances of BaseComponent** with specific type-derived configurations. Each component has:

1. **JSON Definition** (`library/[category]/ComponentType.json`) - Schema & properties
2. **Optional Script** (`library/scripts/ComponentType.js`) - Custom execution logic
3. **Visual Definition** - Icon (SVG), default colors, state-to-color mapping
4. **FSM Definition** - States, transitions, guards, actions

---

## 2. Base Component Schema

### 2.1 BaseComponent Contract

Every component MUST conform to this structure:

```json
{
  "urn": "urn:component:parent-urn:component-id",
  "name": "Component Display Name",
  "type": "ComponentType",
  "category": "software|cloud|infrastructure",
  "fsm": {
    "initialState": "IDLE",
    "states": {
      "IDLE": { "description": "Component is idle, awaiting input" },
      "PROCESSING": { "description": "Component is actively processing work" },
      "FULL": { "description": "Component has reached maximum capacity" },
      "FAILED": { "description": "Component has encountered a failure condition" },
      "RECOVERING": { "description": "Component is recovering from a failed state" }
    },
    "transitions": [
      {
        "from": "IDLE",
        "to": "PROCESSING",
        "trigger": "MESSAGE_RECEIVED",
        "guard": "queueNotFull()",
        "action": "startProcessing()"
      }
    ]
  },
  "config": {
    "displayName": "My Queue",
    "description": "A message queue for async processing",
    "maxIngressRate": {
      "type": "constant",
      "params": { "value": 1000 }
    },
    "maxEgressRate": {
      "type": "constant",
      "params": { "value": 800 }
    },
    "capacity": 10000,
    "failureProbability": 0.001,
    "metadata": {}
  },
  "ports": [
    {
      "name": "input",
      "direction": "ingress",
      "capacity": 10000,
      "dataType": "message"
    },
    {
      "name": "output",
      "direction": "egress",
      "dataType": "message"
    }
  ],
  "visualCues": {
    "icon": "queue.svg",
    "defaultColor": "#3498db",
    "stateColors": {
      "IDLE": "#3498db",
      "PROCESSING": "#f39c12",
      "FULL": "#e74c3c",
      "FAILED": "#c0392b",
      "RECOVERING": "#9b59b6"
    },
    "animations": {
      "PROCESSING": "pulse 0.5s infinite",
      "FULL": "shake 0.3s infinite",
      "FAILED": "blink 0.5s infinite"
    }
  },
  "metrics": {
    "tracked": [
      "throughput",
      "latency",
      "queueDepth",
      "utilization",
      "dropRate",
      "failureRate"
    ],
    "sampling": "event-driven"
  },
  "scriptFile": "Queue.js",
  "version": "1.0"
}
```

### 2.2 FSM State Definition Requirements

All FSM states **MUST be defined as an object with state names as keys**, where each state includes a `description` field. This structure enables efficient state lookups and operations:

```json
"states": {
  "STATE_NAME": { "description": "Clear explanation of what this state represents" }
}
```

**State Description Guidelines:**
- **Length**: 5-15 words, concise and actionable
- **Content**: Explain what the component is doing or waiting for in this state
- **Clarity**: Use simple language that developers and domain experts can understand
- **Context**: Include operational implications (e.g., "low resource consumption", "resources exhausted")

**Examples:**
- ✅ `"IDLE": { "description": "Awaiting ingress, low resource consumption." }`
- ✅ `"INGESTING": { "description": "Active write operations and idempotency validation." }`
- ✅ `"CIRCUIT_BROKEN": { "description": "Downstream failure detected; Egress halted." }`
- ❌ `"IDLE": {}` (missing description)
- ❌ Very long descriptions that exceed 15 words

### 2.3 Base Component Class (JavaScript)

```javascript
// BaseComponent.js - Abstract base
class BaseComponent {
  constructor(definition, options = {}) {
    this.urn = definition.urn;
    this.name = definition.name;
    this.type = definition.type;
    this.fsm = new FSM(definition.fsm);
    this.config = definition.config;
    this.ports = definition.ports;
    this.visualCues = definition.visualCues;
    this.metrics = new MetricsCollector(definition.metrics);
    
    this.listeners = {}; // event subscriptions
    this._customScript = null; // optional user script
  }

  /**
   * Handle incoming event
   * @param {Event} event 
   */
  onEvent(event) {
    // Check and execute FSM transition
    const transition = this.fsm.findTransition(
      event.type,
      this.fsm.currentState
    );
    
    if (!transition) return; // no transition for this event/state

    // Evaluate guard
    if (transition.guard && !this._evaluateGuard(transition.guard)) {
      return; // guard failed
    }

    // Execute action
    this._executeAction(transition.action);

    // Transition state
    const oldState = this.fsm.currentState;
    this.fsm.transition(transition.to);

    // Emit derived events
    this._emitDerivedEvents(event, oldState, transition.to);

    // Record metrics
    this.metrics.recordStateChange(oldState, transition.to);
  }

  /**
   * Emit event from this component
   * @param {String} type - event type
   * @param {Object} payload - event data
   */
  emitEvent(type, payload = {}) {
    const event = new Event({
      type,
      source: this.urn,
      causationId: Event.currentEventId,
      correlationId: Event.currentCorrelationId,
      payload
    });
    
    // Publish to EventBus
    EventBus.publish(event);
  }

  /**
   * Get current FSM state
   */
  getState() {
    return this.fsm.currentState;
  }

  /**
   * Called by simulation when configuration changes mid-run
   */
  updateConfiguration(newConfig) {
    this.config = { ...this.config, ...newConfig };
  }

  // Protected methods for subclasses to override
  _evaluateGuard(guardExpression) {
    // Default: evaluate if custom script provides it
    if (this._customScript?.evaluateGuard) {
      return this._customScript.evaluateGuard(guardExpression, this);
    }
    return true;
  }

  _executeAction(actionExpression) {
    if (this._customScript?.executeAction) {
      this._customScript.executeAction(actionExpression, this);
    }
  }

  _emitDerivedEvents(triggeringEvent, oldState, newState) {
    if (this._customScript?.getDerivedEvents) {
      const events = this._customScript.getDerivedEvents(
        triggeringEvent,
        oldState,
        newState,
        this
      );
      events.forEach(e => this.emitEvent(e.type, e.payload));
    }
  }
}
```

---

## 3. Component Categories

### 3.1 Software Components (Core Abstractions)

#### **Queue**

```json
{
  "urn": "urn:component:system:queue-001",
  "name": "Message Queue",
  "type": "Queue",
  "category": "software",
  "fsm": {
    "initialState": "IDLE",
    "states": {
      "IDLE": { "description": "Queue is idle, ready to receive messages" },
      "PROCESSING": { "description": "Messages are being processed and sent to consumers" },
      "FULL": { "description": "Queue has reached maximum capacity" },
      "FAILED": { "description": "Queue has encountered a failure condition" }
    },
    "transitions": [
      {
        "from": "IDLE",
        "to": "PROCESSING",
        "trigger": "MESSAGE_RECEIVED",
        "guard": "capacity < maxCapacity",
        "action": "addToQueue()"
      },
      {
        "from": "PROCESSING",
        "to": "IDLE",
        "trigger": "MESSAGE_SENT",
        "action": "removeFromQueue()"
      },
      {
        "from": "*",
        "to": "FULL",
        "trigger": "QUEUE_FULL",
        "action": ""
      },
      {
        "from": "FAILED",
        "to": "IDLE",
        "trigger": "RECOVERY_SUCCESS",
        "action": "resetQueue()"
      }
    ]
  },
  "config": {
    "displayName": "My Queue",
    "description": "FIFO message queue",
    "maxIngressRate": {
      "type": "constant",
      "params": { "value": 1000 }
    },
    "maxEgressRate": {
      "type": "constant",
      "params": { "value": 800 }
    },
    "capacity": 10000,
    "failureProbability": 0.001,
    "retryPolicy": "exponential-backoff",
    "maxRetries": 3
  },
  "ports": [
    {
      "name": "input",
      "direction": "ingress",
      "capacity": 10000,
      "dataType": "message"
    },
    {
      "name": "output",
      "direction": "egress",
      "dataType": "message"
    }
  ],
  "visualCues": {
    "icon": "queue.svg",
    "defaultColor": "#3498db",
    "stateColors": {
      "IDLE": "#3498db",
      "PROCESSING": "#f39c12",
      "FULL": "#e74c3c",
      "FAILED": "#c0392b"
    },
    "animations": {
      "PROCESSING": "pulse 0.5s infinite",
      "FULL": "shake 0.3s infinite",
      "FAILED": "blink 0.5s infinite"
    }
  },
  "metrics": {
    "tracked": [
      "throughput",
      "latency",
      "queueDepth",
      "utilization",
      "dropRate",
      "failureRate"
    ]
  },
  "scriptFile": "Queue.js",
  "version": "1.0"
}
```

#### **PubSub**

```json
{
  "urn": "",
  "name": "Publish-Subscribe",
  "type": "PubSub",
  "category": "software",
  "fsm": {
    "initialState": "READY",
    "states": ["READY", "PUBLISHING", "FAILED"],
    "transitions": [
      {
        "from": "READY",
        "to": "PUBLISHING",
        "trigger": "MESSAGE_PUBLISHED",
        "action": "fanoutMessage()"
      },
      {
        "from": "PUBLISHING",
        "to": "READY",
        "trigger": "ALL_SUBSCRIBERS_RECEIVED",
        "action": "ackPublish()"
      }
    ]
  },
  "config": {
    "displayName": "Event Topic",
    "description": "Pub-Sub topic for event distribution",
    "maxSubscribers": 1000,
    "retentionPeriod": 3600000,
    "maxIngressRate": { "type": "constant", "params": { "value": 5000 } },
    "maxEgressRate": { "type": "constant", "params": { "value": 10000 } },
    "failureProbability": 0.0005
  },
  "ports": [
    {
      "name": "publisher",
      "direction": "ingress",
      "capacity": 1000,
      "dataType": "message"
    },
    {
      "name": "subscribers",
      "direction": "egress",
      "capacity": 10000,
      "dataType": "message",
      "multiplicity": "many"
    }
  ],
  "visualCues": {
    "icon": "pubsub.svg",
    "defaultColor": "#27ae60",
    "stateColors": {
      "READY": "#27ae60",
      "PUBLISHING": "#f39c12",
      "FAILED": "#e74c3c"
    },
    "animations": {
      "PUBLISHING": "pulse 0.3s infinite"
    }
  },
  "metrics": {
    "tracked": ["throughput", "fanoutDegree", "deliveryRate", "failureRate"]
  },
  "scriptFile": "PubSub.js",
  "version": "1.0"
}
```

#### **Service**

```json
{
  "name": "Service",
  "type": "Service",
  "category": "software",
  "fsm": {
    "initialState": "IDLE",
    "states": ["IDLE", "PROCESSING", "OVERLOADED", "FAILED"],
    "transitions": [
      {
        "from": "IDLE",
        "to": "PROCESSING",
        "trigger": "REQUEST_RECEIVED",
        "guard": "activeRequests < maxConcurrent",
        "action": "startProcessing()"
      },
      {
        "from": "PROCESSING",
        "to": "IDLE",
        "trigger": "REQUEST_COMPLETED",
        "action": "completeRequest()"
      },
      {
        "from": "*",
        "to": "OVERLOADED",
        "trigger": "QUEUE_LENGTH_EXCEEDED",
        "action": "startRejecting()"
      }
    ]
  },
  "config": {
    "displayName": "API Service",
    "description": "HTTP/gRPC service",
    "maxConcurrency": 100,
    "serviceLatency": {
      "type": "normal",
      "params": { "mean": 50, "stddev": 10 }
    },
    "failureProbability": 0.001,
    "circuitBreakerThreshold": 0.5
  },
  "ports": [
    {
      "name": "request",
      "direction": "ingress",
      "dataType": "request"
    },
    {
      "name": "response",
      "direction": "egress",
      "dataType": "response"
    }
  ],
  "visualCues": {
    "icon": "service.svg",
    "defaultColor": "#9b59b6",
    "stateColors": {
      "IDLE": "#9b59b6",
      "PROCESSING": "#3498db",
      "OVERLOADED": "#e74c3c",
      "FAILED": "#c0392b"
    }
  },
  "metrics": {
    "tracked": ["responseTime", "concurrency", "errorRate", "throughput"]
  },
  "scriptFile": "Service.js"
}
```

#### **Worker**

```json
{
  "name": "BackgroundWorker",
  "type": "Worker",
  "category": "software",
  "fsm": {
    "initialState": "IDLE",
    "states": ["IDLE", "PROCESSING", "IDLE"],
    "transitions": [
      {
        "from": "IDLE",
        "to": "PROCESSING",
        "trigger": "JOB_RECEIVED",
        "action": "startJob()"
      },
      {
        "from": "PROCESSING",
        "to": "IDLE",
        "trigger": "JOB_COMPLETED",
        "action": "endJob()"
      }
    ]
  },
  "config": {
    "displayName": "Background Worker",
    "description": "Processes async jobs",
    "workerCount": 4,
    "processingTime": {
      "type": "exponential",
      "params": { "lambda": 0.002 }
    },
    "failureProbability": 0.005
  },
  "ports": [
    {
      "name": "jobInput",
      "direction": "ingress"
    },
    {
      "name": "jobOutput",
      "direction": "egress"
    }
  ],
  "visualCues": {
    "icon": "worker.svg",
    "defaultColor": "#16a085",
    "stateColors": {
      "IDLE": "#16a085",
      "PROCESSING": "#f39c12"
    }
  },
  "metrics": {
    "tracked": ["jobsCompleted", "avgProcessingTime", "failureRate"]
  }
}
```

#### **Cache**

```json
{
  "name": "Cache",
  "type": "Cache",
  "category": "software",
  "fsm": {
    "initialState": "READY",
    "states": ["READY", "EVICTING", "FAILED"],
    "transitions": [
      {
        "from": "READY",
        "to": "EVICTING",
        "trigger": "CAPACITY_EXCEEDED",
        "action": "evictLRU()"
      },
      {
        "from": "EVICTING",
        "to": "READY",
        "trigger": "EVICTION_COMPLETE",
        "action": ""
      }
    ]
  },
  "config": {
    "displayName": "In-Memory Cache",
    "description": "LRU or LFU cache",
    "maxSize": 1000,
    "evictionPolicy": "lru",
    "ttl": 3600000,
    "hitRatioTarget": 0.8
  },
  "ports": [
    {
      "name": "get",
      "direction": "ingress"
    },
    {
      "name": "value",
      "direction": "egress"
    }
  ],
  "visualCues": {
    "icon": "cache.svg",
    "defaultColor": "#f1c40f"
  },
  "metrics": {
    "tracked": ["hitRate", "missRate", "evictionRate"]
  }
}
```

#### **Database**

```json
{
  "name": "Database",
  "type": "Database",
  "category": "software",
  "fsm": {
    "initialState": "READY",
    "states": ["READY", "QUERYING", "LOCKED", "FAILED"],
    "transitions": [
      {
        "from": "READY",
        "to": "QUERYING",
        "trigger": "QUERY_RECEIVED",
        "action": "startQuery()"
      },
      {
        "from": "QUERYING",
        "to": "READY",
        "trigger": "QUERY_COMPLETE",
        "action": "returnResults()"
      },
      {
        "from": "*",
        "to": "LOCKED",
        "trigger": "TABLE_LOCK",
        "action": "acquireLock()"
      }
    ]
  },
  "config": {
    "displayName": "Database",
    "description": "Relational or NoSQL database",
    "dbType": "postgresql|mongodb|dynamodb",
    "maxConnections": 100,
    "queryLatency": {
      "type": "exponential",
      "params": { "lambda": 0.1 }
    },
    "failureProbability": 0.0001
  },
  "ports": [
    {
      "name": "query",
      "direction": "ingress"
    },
    {
      "name": "result",
      "direction": "egress"
    }
  ],
  "visualCues": {
    "icon": "database.svg",
    "defaultColor": "#34495e"
  },
  "metrics": {
    "tracked": ["queryLatency", "connections", "slowerQueries"]
  }
}
```

#### **LoadBalancer**

```json
{
  "name": "LoadBalancer",
  "type": "LoadBalancer",
  "category": "software",
  "fsm": {
    "initialState": "DISTRIBUTING",
    "states": ["DISTRIBUTING", "HEALTH_CHECK", "FAILED"],
    "transitions": [
      {
        "from": "DISTRIBUTING",
        "to": "HEALTH_CHECK",
        "trigger": "CHECK_INTERVAL",
        "action": "checkBackendHealth()"
      },
      {
        "from": "HEALTH_CHECK",
        "to": "DISTRIBUTING",
        "trigger": "HEALTH_CHECK_COMPLETE",
        "action": "updateBackendStatus()"
      }
    ]
  },
  "config": {
    "displayName": "Load Balancer",
    "description": "Distributes traffic to backends",
    "algorithm": "round-robin|least-connections|weighted",
    "healthCheckInterval": 5000,
    "failureThreshold": 3
  },
  "ports": [
    {
      "name": "frontend",
      "direction": "ingress",
      "multiplicity": "one-to-many"
    },
    {
      "name": "backends",
      "direction": "egress",
      "multiplicity": "one-to-many"
    }
  ],
  "visualCues": {
    "icon": "loadbalancer.svg",
    "defaultColor": "#2980b9"
  },
  "metrics": {
    "tracked": ["requestsPerBackend", "backendHealth"]
  }
}
```

#### **CircuitBreaker**

```json
{
  "name": "CircuitBreaker",
  "type": "CircuitBreaker",
  "category": "software",
  "fsm": {
    "initialState": "CLOSED",
    "states": ["CLOSED", "OPEN", "HALF_OPEN"],
    "transitions": [
      {
        "from": "CLOSED",
        "to": "OPEN",
        "trigger": "FAILURE_THRESHOLD_EXCEEDED",
        "action": "openCircuit()"
      },
      {
        "from": "OPEN",
        "to": "HALF_OPEN",
        "trigger": "TIMEOUT_EXPIRED",
        "action": "attemptReset()"
      },
      {
        "from": "HALF_OPEN",
        "to": "CLOSED",
        "trigger": "TEST_REQUEST_SUCCESS",
        "action": "closeCircuit()"
      },
      {
        "from": "HALF_OPEN",
        "to": "OPEN",
        "trigger": "TEST_REQUEST_FAILED",
        "action": "reopenCircuit()"
      }
    ]
  },
  "config": {
    "displayName": "Circuit Breaker",
    "failureThreshold": 5,
    "successThreshold": 2,
    "timeout": 60000,
    "halfOpenTestRequests": 1
  },
  "ports": [
    {
      "name": "request",
      "direction": "ingress"
    },
    {
      "name": "upstream",
      "direction": "egress"
    }
  ],
  "visualCues": {
    "icon": "circuit-breaker.svg",
    "defaultColor": "#c0392b",
    "stateColors": {
      "CLOSED": "#27ae60",
      "OPEN": "#e74c3c",
      "HALF_OPEN": "#f39c12"
    }
  },
  "metrics": {
    "tracked": ["tripCount", "failureRate"]
  }
}
```

#### **RateLimiter**

```json
{
  "name": "RateLimiter",
  "type": "RateLimiter",
  "category": "software",
  "fsm": {
    "initialState": "ACCEPTING",
    "states": ["ACCEPTING", "THROTTLING"],
    "transitions": [
      {
        "from": "ACCEPTING",
        "to": "THROTTLING",
        "trigger": "RATE_EXCEEDED",
        "action": "startThrottling()"
      },
      {
        "from": "THROTTLING",
        "to": "ACCEPTING",
        "trigger": "RATE_BELOW_LIMIT",
        "action": "stopThrottling()"
      }
    ]
  },
  "config": {
    "displayName": "API Rate Limiter",
    "rateLimit": 1000,
    "window": 1000,
    "algorithm": "token-bucket|sliding-window",
    "burstAllowance": 1.5
  },
  "ports": [
    {
      "name": "request",
      "direction": "ingress"
    },
    {
      "name": "allowedRequest",
      "direction": "egress"
    },
    {
      "name": "deniedRequest",
      "direction": "egress"
    }
  ],
  "visualCues": {
    "icon": "rate-limiter.svg",
    "defaultColor": "#d35400"
  },
  "metrics": {
    "tracked": ["allowedRate", "deniedRate"]
  }
}
```

---

### 3.2 Infrastructure Components

#### **Container**

```json
{
  "name": "Container",
  "type": "Container",
  "category": "infrastructure",
  "config": {
    "displayName": "Docker Container",
    "image": "my-service:latest",
    "cpu": "1000m",
    "memory": "512Mi",
    "maxRestarts": 5
  }
}
```

#### **KubernetesPod**

```json
{
  "name": "KubernetesPod",
  "type": "KubernetesPod",
  "category": "infrastructure",
  "config": {
    "displayName": "Kubernetes Pod",
    "replicas": 3,
    "readinessProbe": 5000,
    "livenessProbe": 10000
  }
}
```

#### **VM**

```json
{
  "name": "VM",
  "type": "VM",
  "category": "infrastructure",
  "config": {
    "displayName": "Virtual Machine",
    "instanceType": "t3.medium",
    "bootTime": 30000
  }
}
```

#### **Firewall**

```json
{
  "name": "Firewall",
  "type": "Firewall",
  "category": "infrastructure",
  "fsm": {
    "initialState": "FILTERING",
    "states": ["FILTERING", "BLOCKED"],
    "transitions": [
      {
        "from": "FILTERING",
        "to": "BLOCKED",
        "trigger": "RULE_VIOLATION",
        "action": "dropPacket()"
      }
    ]
  },
  "config": {
    "displayName": "Firewall",
    "rules": []
  }
}
```

---

### 3.3 Cloud Vendor Components

#### AWS Example (SQS Queue)

```json
{
  "name": "AWS SQS",
  "type": "SQS",
  "category": "cloud",
  "vendor": "aws",
  "fsm": {
    "initialState": "READY",
    "states": ["READY", "PROCESSING", "FAILED"],
    "transitions": [
      {
        "from": "READY",
        "to": "PROCESSING",
        "trigger": "MESSAGE_RECEIVED",
        "action": "addMessage()"
      },
      {
        "from": "PROCESSING",
        "to": "READY",
        "trigger": "MESSAGE_DELETED",
        "action": "removeMessage()"
      }
    ]
  },
  "config": {
    "displayName": "SQS Queue",
    "visibilityTimeout": 30000,
    "messageRetention": 1209600000,
    "delaySeconds": 0,
    "maxSize": 262144,
    "throughput": {
      "type": "constant",
      "params": { "value": 3000 }
    }
  },
  "ports": [
    {
      "name": "SendMessage",
      "direction": "ingress"
    },
    {
      "name": "ReceiveMessage",
      "direction": "egress"
    }
  ],
  "visualCues": {
    "icon": "aws-sqs.svg",
    "defaultColor": "#FF9900"
  }
}
```

---

## 4. Component Script Files

### 4.1 Queue.js Example

```javascript
// library/scripts/Queue.js

const QUEUE_CAPACITY = 'config.capacity';
const MAX_INGRESS = 'config.maxIngressRate';
const MAX_EGRESS = 'config.maxEgressRate';

module.exports = {
  /**
   * Evaluate guard condition
   */
  evaluateGuard(guardExpression, component) {
    switch (guardExpression) {
      case 'queueNotFull()':
        const depth = component.metrics.getQueueDepth();
        return depth < component.config.capacity;
      
      case 'hasMessages()':
        return component.metrics.getQueueDepth() > 0;
      
      default:
        return true;
    }
  },

  /**
   * Execute action
   */
  executeAction(actionExpression, component) {
    switch (actionExpression) {
      case 'addToQueue()':
        component.metrics.incrementQueueDepth();
        break;
      
      case 'removeFromQueue()':
        component.metrics.decrementQueueDepth();
        break;
      
      case 'resetQueue()':
        component.metrics.resetQueueDepth();
        break;
    }
  },

  /**
   * Get events derived from state change
   */
  getDerivedEvents(triggeringEvent, oldState, newState, component) {
    const events = [];

    if (newState === 'FULL') {
      events.push({
        type: 'QUEUE_FULL',
        payload: {
          capacity: component.config.capacity,
          current: component.metrics.getQueueDepth()
        }
      });
    }

    if (newState === 'FAILED') {
      events.push({
        type: 'QUEUE_FAILURE',
        payload: {
          reason: 'Internal error'
        }
      });
    }

    return events;
  }
};
```

### 4.2 Service.js Example

```javascript
// library/scripts/Service.js

module.exports = {
  evaluateGuard(guardExpression, component) {
    switch (guardExpression) {
      case 'activeRequests < maxConcurrent':
        return component.metrics.getActiveCount() < component.config.maxConcurrency;
      
      case 'queueLengthWithinLimit()':
        return component.metrics.getQueueLength() < 100;
      
      default:
        return true;
    }
  },

  executeAction(actionExpression, component) {
    switch (actionExpression) {
      case 'startProcessing()':
        const latency = this._sampleLatency(component.config.serviceLatency);
        component.metrics.recordLatencySample(latency);
        component.metrics.incrementActiveCount();
        break;
      
      case 'completeRequest()':
        component.metrics.decrementActiveCount();
        break;
      
      case 'startRejecting()':
        component.config.isRejecting = true;
        break;
    }
  },

  getDerivedEvents(triggeringEvent, oldState, newState, component) {
    const events = [];

    if (newState === 'OVERLOADED') {
      events.push({
        type: 'SERVICE_OVERLOADED',
        payload: {
          activeRequests: component.metrics.getActiveCount(),
          maxConcurrency: component.config.maxConcurrency
        }
      });
    }

    return events;
  },

  _sampleLatency(latencyConfig) {
    // Would use Distributions module to sample
    return Distributions.sample(latencyConfig);
  }
};
```

---

## 5. Component Registry Usage

When a component is instantiated:

```javascript
const componentDef = registry.getDefinition('Queue');
const scriptModule = registry.getScript('Queue');

const component = new Component(componentDef, { script: scriptModule });
```

The registry resolves:
- JSON definition → component schema
- .js file → executable logic
- Icon → visual asset
- FSM → state machine definition

---

## 6. Component Type Hierarchy

```
BaseComponent
├── AtomicComponent (no internal graph)
│   ├── Queue
│   ├── PubSub
│   ├── Service
│   ├── Worker
│   ├── Cache
│   ├── Database
│   ├── LoadBalancer
│   ├── CircuitBreaker
│   ├── RateLimiter
│   ├── Container
│   ├── KubernetesPod
│   ├── VM
│   └── ... (cloud-specific types)
│
└── CompositeComponent (contains subgraph)
    ├── Microservice (Service + internal handler)
    ├── Cluster (multiple Pods/VMs)
    └── CustomSystem (user-defined composite)
```

---

## 7. Port Definition Contract

Ports define connection points:

```json
{
  "name": "input",
  "direction": "ingress|egress",
  "capacity": 10000,
  "dataType": "message|request|job",
  "multiplicity": "one-to-one|one-to-many|many-to-one|many-to-many",
  "compatibility": {
    "accepts": ["message", "request"],
    "emits": ["message"]
  }
}
```

---

## 8. Compatibility Rules

Not all components can connect:

```javascript
// Example incompatibilities (see connectionRules.json for full list)
const INVALID_CONNECTIONS = [
  { from: 'RateLimiter', to: 'Database' },    // Rate limiter → DB doesn't make sense
  { from: 'Cache', to: 'Queue' },             // Cache → Queue unusual
  { from: 'vm', to: 'kubernetesSpod' }        // Infrastructure mixing
];
```

---

**Next:** Component-specific schemas deep dive (doc/architecture/03-components-schemas.md)

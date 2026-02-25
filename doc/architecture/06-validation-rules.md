# StateCraft - Validation Rules & Connection Constraints

**Version: 1.0**  
**Status: MVP Constraints (Expandable)**

---

## 1. Overview

Validation rules prevent users from creating architecturally invalid diagrams. There are two types:

1. **Incompatibility Rules** - Which components cannot connect
2. **Constraint Rules** - Context-specific constraints (e.g., nesting limits)

---

## 2. Invalid Connection Rules (connectionRules.json)

This file defines pairs of component types that **cannot** be directly connected via a data bus.

```json
{
  "version": "1.0",
  "rules": [
    {
      "id": "rule-001",
      "description": "Direct VM-to-Container connections not allowed",
      "from": ["VM"],
      "to": ["Container"],
      "severity": "error",
      "message": "VMs cannot directly connect to Containers; use a Load Balancer or Orchestrator"
    },
    {
      "id": "rule-002",
      "description": "Circular database connections not allowed",
      "from": ["Database"],
      "to": ["Database"],
      "severity": "error",
      "message": "Databases should not directly feed data back to other physical databases; use a service layer"
    },
    {
      "id": "rule-003",
      "description": "Cache should not feed into Rate Limiter",
      "from": ["Cache"],
      "to": ["RateLimiter"],
      "severity": "warning",
      "message": "Unusual pattern: Cache → Rate Limiter. Did you mean Rate Limiter → Cache?"
    },
    {
      "id": "rule-004",
      "description": "Firewall must come before services",
      "from": ["Service", "Database", "Cache"],
      "to": ["Firewall"],
      "severity": "error",
      "message": "Firewall should protect services, not the reverse"
    },
    {
      "id": "rule-005",
      "description": "No direct VM-to-Database (use Container or Service)",
      "from": ["VM"],
      "to": ["Database"],
      "severity": "warning",
      "message": "Best practice: VM connections should go through a service abstraction"
    },
    {
      "id": "rule-006",
      "description": "LoadBalancer → LoadBalancer chain (max 2 levels)",
      "from": ["LoadBalancer"],
      "to": ["LoadBalancer"],
      "severity": "warning",
      "message": "Multiple load balancer levels are unusual; consider merging configuration"
    },
    {
      "id": "rule-007",
      "description": "CircuitBreaker must wrap a remote call",
      "from": ["CircuitBreaker"],
      "to": ["Container", "VM", "KubernetesPod"],
      "severity": "error",
      "message": "Circuit Breaker should wrap Services/Databases, not raw infrastructure"
    },
    {
      "id": "rule-008",
      "description": "RateLimiter on Publisher-side (not Subscriber-side)",
      "from": ["RateLimiter"],
      "to": ["PubSub"],
      "severity": "info",
      "message": "Apply rate limiting at the publisher, not subscriber"
    },
    {
      "id": "rule-009",
      "description": "EventBus to EventBus chain not recommended",
      "from": ["EventBus"],
      "to": ["EventBus"],
      "severity": "warning",
      "message": "Two EventBus components should not feed each other; use topics or explicit routing"
    },
    {
      "id": "rule-010",
      "description": "Mixing cloud vendors in same path",
      "from": ["aws:*"],
      "to": ["gcp:*"],
      "severity": "warning",
      "message": "Mixing AWS and GCP in a data flow increases complexity and cost"
    }
  ],
  "metadata": {
    "lastUpdated": "2026-02-25",
    "author": "Architecture Team",
    "notes": "Rules can be overridden at project level with governance approval"
  }
}
```

---

## 3. Rule Evaluation Logic

```javascript
// core/graph/Validator.js

class Validator {
  constructor() {
    this.rules = this._loadConnectionRules();
  }

  /**
   * Check if two components can connect
   * @param {String} sourceType - Component type
   * @param {String} targetType - Component type
   * @returns {Object} {
   *   canConnect: boolean,
   *   errors: [{id, message, severity}],
   *   warnings: [{id, message, severity}]
   * }
   */
  canConnect(sourceType, targetType) {
    const errors = [];
    const warnings = [];

    for (const rule of this.rules) {
      if (this._ruleMatches(rule, sourceType, targetType)) {
        const feedback = {
          id: rule.id,
          message: rule.message,
          severity: rule.severity
        };

        if (rule.severity === 'error') {
          errors.push(feedback);
        } else if (rule.severity === 'warning') {
          warnings.push(feedback);
        }
      }
    }

    return {
      canConnect: errors.length === 0, // Warnings are allowed
      errors,
      warnings
    };
  }

  /**
   * Get alternative suggestions if connection fails
   */
  getAlternatives(sourceType, targetType) {
    // Provide suggestions for valid architectures
    // For example:
    // "VM → Database is not allowed. Try: VM → Service → Database"
    return [];
  }

  _ruleMatches(rule, sourceType, targetType) {
    const fromMatch = rule.from.some(t => this._typeMatches(t, sourceType));
    const toMatch = rule.to.some(t => this._typeMatches(t, targetType));
    return fromMatch && toMatch;
  }

  _typeMatches(pattern, type) {
    if (pattern === '*') return true;
    if (pattern.endsWith(':*')) {
      // Vendor pattern like "aws:*"
      return type.startsWith(pattern.slice(0, -2));
    }
    return pattern === type;
  }

  _loadConnectionRules() {
    // Load from connectionRules.json
    // Would be injected or loaded from file
    return require('../../library/connectionRules.json').rules;
  }
}
```

---

## 4. Constraint Rules (Beyond Connections)

```javascript
// core/graph/constraints.js

const CONSTRAINT_RULES = {
  /**
   * Nesting constraints
   */
  COMPOSITE_MAX_DEPTH: {
    rule: (composite) => {
      // Count nesting depth
      let depth = 0;
      let current = composite;
      while (current.parent) {
        depth++;
        current = current.parent;
        if (depth > 3) return false; // Max 3 levels deep
      }
      return true;
    },
    message: 'Composite nesting depth cannot exceed 3 levels'
  },

  /**
   * Cycle detection
   */
  NO_INFINITE_CYCLES: {
    rule: (graph) => {
      // A cycle is allowed IF there's an exit condition
      // (e.g., eventual termination, not circular forever)
      return !graph.hasPredictablyInfiniteCycle();
    },
    message: 'Architecture contains an infinite loop with no exit condition'
  },

  /**
   * Component limits
   */
  MAX_COMPONENTS_PER_DIAGRAM: {
    rule: (diagram) => diagram.components.length <= 500,
    message: 'Maximum 500 components per diagram (performance)'
  },

  /**
   * Connection limits
   */
  MAX_CONNECTIONS_PER_COMPONENT: {
    rule: (component) => {
      const connections = component.getConnections();
      return connections.length <= 20; // Reasonable limit
    },
    message: 'Single component cannot have more than 20 direct connections'
  },

  /**
   * Port compatibility
   */
  PORT_TYPE_COMPATIBILITY: {
    rule: (sourceComponent, targetComponent, sourcePort, targetPort) => {
      // Check if port types are compatible
      const sourceEmits = sourcePort.compatibility?.emits || [];
      const targetAccepts = targetPort.compatibility?.accepts || [];
      
      return sourceEmits.some(t => targetAccepts.includes(t));
    },
    message: 'Source port type incompatible with target port type'
  },

  /**
   * No orphaned components
   */
  NO_ISOLATED_CRITICAL_COMPONENTS: {
    rule: (component, diagram) => {
      // Some components should not be isolated
      const criticalTypes = ['APIGateway', 'LoadBalancer', 'Firewall'];
      
      if (!criticalTypes.includes(component.type)) {
        return true; // Not critical
      }

      const connections = diagram.getConnectionsFor(component);
      return connections.length > 0; // Must have at least one connection
    },
    message: `Critical component '${component.type}' should have at least one connection`
  },

  /**
   * State consistency
   */
  STATEFUL_COMPONENT_PERSISTENCE: {
    rule: (component) => {
      if (!component.config.isStateful) return true;
      
      // If stateful, should have persistence (Database, Cache, StateStore)
      // This would require checking the architecture...
      return true;
    },
    message: 'Stateful component should be backed by persistence layer'
  }
};
```

---

## 5. Component Type Compatibility Rules

Some components have **specific required connections**:

```javascript
const COMPONENT_CONTRACTS = {
  CircuitBreaker: {
    requiredDownstream: ['Service', 'Database', 'External'],
    description: 'Must wrap a remote or fallible call'
  },
  
  RateLimiter: {
    restrictedDownstream: ['Firewall'],
    message: 'Rate Limiter should not feed into Firewall'
  },
  
  LoadBalancer: {
    minimumDownstream: 2,
    message: 'Load Balancer must have at least 2 backends'
  },
  
  Firewall: {
    position: 'entry-point',
    message: 'Firewall should be an entry point, not a mid-flow component'
  },

  PubSub: {
    allowMultipleSubscribers: true,
    description: 'Pub-Sub can fan out to multiple consumers'
  }
};
```

---

## 6. Validation Workflow

```javascript
// Usage in UIBridge

async connectComponents(sourceUrn, targetUrn, config) {
  const sourceComponent = this.graph.getComponent(sourceUrn);
  const targetComponent = this.graph.getComponent(targetUrn);

  // Step 1: Check connection rules
  const connResult = validator.canConnect(
    sourceComponent.type,
    targetComponent.type
  );

  if (!connResult.canConnect) {
    // Show error to user
    throw new Error(
      `Cannot connect: ${connResult.errors[0].message}`
    );
  }

  // Warn about warnings
  if (connResult.warnings.length > 0) {
    notifyUser('warning', connResult.warnings[0].message);
  }

  // Step 2: Check component contracts
  const contractCheck = this._checkComponentContract(
    sourceComponent,
    targetComponent
  );

  if (!contractCheck.valid) {
    notifyUser('warning', contractCheck.message);
  }

  // Step 3: Check constraints
  const constraintViolations = this._validateConstraints(
    sourceComponent,
    targetComponent
  );

  if (constraintViolations.length > 0) {
    throw new Error(constraintViolations[0]);
  }

  // Step 4: If all pass, create connection
  return this.graph.createConnection(sourceUrn, targetUrn, config);
}
```

---

## 7. MVP Connection Rules (Phase 1)

**Simplified for MVP - focus on architectural sense, not dogma:**

```json
{
  "rules": [
    {
      "id": "hard-01",
      "from": ["Database"],
      "to": ["Database"],
      "severity": "error",
      "message": "Database-to-Database not allowed; use a service"
    },
    {
      "id": "hard-02",
      "from": ["Queue"],
      "to": ["Firewall"],
      "severity": "error",
      "message": "Queue cannot feed Firewall"
    },
    {
      "id": "hard-03",
      "from": ["Service"],
      "to": ["Service"],
      "severity": "warning",
      "message": "Service-to-Service is valid but consider using message queue for decoupling"
    },
    {
      "id": "hard-04",
      "from": ["CircuitBreaker"],
      "to": ["Cache"],
      "severity": "error",
      "message": "Circuit Breaker should wrap external calls, not local Cache"
    }
  ]
}
```

---

## 8. Rule Override Mechanism (Future)

```javascript
// Allow project-level overrides for specific use cases

const PROJECT_OVERRIDES = {
  "my-project": {
    allowedExceptions: [
      {
        from: "Database",
        to: "Database",
        reason: "Federated database replication"
      }
    ]
  }
};

// Check overrides before applying rules
if (this.projectOverrides?.[projectId]?.allowedExceptions) {
  for (const exception of this.projectOverrides[projectId].allowedExceptions) {
    if (exception.from === sourceType && exception.to === targetType) {
      return { canConnect: true, errors: [], warnings: [] };
    }
  }
}
```

---

## 9. User-Facing Validation Feedback

**Error (Blocks Connection):**
```
❌ Cannot Connect: Queue → Firewall
   Queues should not feed directly into firewalls.
   Try: Queue → Service → Firewall
```

**Warning (Allows, but alerts):**
```
⚠️  Unusual Pattern: Cache → RateLimiter
   This is allowed, but might indicate a design issue.
   Did you mean: RateLimiter → Cache?
```

**Info (Suggestion):**
```
ℹ️  Best Practice: Consider adding CircuitBreaker
   Wrap remote calls: Service → CircuitBreaker → Database
```

---

## 10. Validation Configuration (`config.js`)

```javascript
const VALIDATION_CONFIG = {
  // Strict validation mode
  MODE: 'strict', // 'strict' | 'lenient' | 'warning-only'

  // What to do on validation failure
  ON_ERROR: 'block', // 'block' | 'warn'
  ON_WARNING: 'warn', // 'warn' | 'ignore'

  // Component limits
  MAX_COMPONENTS: 500,
  MAX_CONNECTIONS_PER_COMPONENT: 20,
  MAX_NESTING_DEPTH: 3,

  // Features
  ALLOW_COMPONENT_OVERRIDES: false,
  ALLOW_RULE_EXCEPTIONS: false,

  // Rule files
  CONNECTION_RULES_FILE: 'library/connectionRules.json',
  CONSTRAINT_RULES_FILE: 'library/constraintRules.json'
};
```

---

## 11. Extension Points

### Add Custom Rules Programmatically

```javascript
const validator = new Validator();

validator.addRule({
  id: 'custom-01',
  from: ['MyComponent'],
  to: ['AnotherComponent'],
  severity: 'warning',
  message: 'Custom rule message'
});
```

### Override Rules Per-Project

```javascript
const projectValidator = validator.createProjectValidator(projectId);
projectValidator.disableRule('rule-005'); // Temporarily disable
```

---

**Next:** MVP Features & Workflows (doc/architecture/07-mvp-features.md)

# StateCraft - Storage Driver Architecture

**Version: 1.0**  
**Status: Driver Interface & Implementations**

---

## 1. Overview

The **StorageManager** provides an abstraction layer for persisting:
1. **Architectures** (diagrams with components and connections)
2. **Annotations** (titles, descriptions, metadata) - separate storage
3. **Event Logs** (append-only simulation event history)
4. **Simulation Results** (metrics snapshots)

**MVP Strategy:** LocalStorage only, but designed to be extensible via drivers.

---

## 2. StorageManager Interface

```javascript
class StorageManager {
  /**
   * Initialize storage with a driver
   * @param {String} driverType - 'localStorage' | 'indexdb' | 'sessionStorage' | 'remote'
   * @param {Object} options - Driver-specific options
   */
  async init(driverType, options = {})
  
  /**
   * Switch to a different storage driver at runtime
   * @param {String} driverType
   * @param {Object} options
   */
  async switchDriver(driverType, options)
  
  /**
   * ==================== ARCHITECTURES ====================
   */
  
  /**
   * Save architecture diagram
   * @param {String} id - Unique architecture ID
   * @param {Object} architecture - Diagram object with components, connections
   * @returns {Promise<void>}
   */
  async saveArchitecture(id, architecture)
  
  /**
   * Load architecture diagram
   * @param {String} id
   * @returns {Promise<Object|null>} Null if not found
   */
  async loadArchitecture(id)
  
  /**
   * Delete architecture diagram
   * @param {String} id
   * @returns {Promise<void>}
   */
  async deleteArchitecture(id)
  
  /**
   * List all saved architectures
   * @returns {Promise<Array<{id, name, timestamp, size}>>}
   */
  async listArchitectures()
  
  /**
   * Get metadata of architecture without full content
   * @param {String} id
   * @returns {Promise<{id, name, timestamp, componentCount, connectionCount}>}
   */
  async getArchitectureMetadata(id)

  /**
   * ==================== ANNOTATIONS ====================
   */
  
  /**
   * Save component annotations
   * @param {String} architectureId
   * @param {String} componentUrn
   * @param {Object} annotation - {title, description, metadata}
   * @returns {Promise<void>}
   */
  async saveAnnotation(architectureId, componentUrn, annotation)
  
  /**
   * Load component annotation
   * @param {String} architectureId
   * @param {String} componentUrn
   * @returns {Promise<Object|null>}
   */
  async loadAnnotation(architectureId, componentUrn)
  
  /**
   * Load all annotations for an architecture
   * @param {String} architectureId
   * @returns {Promise<Object>} Map of componentUrn → annotation
   */
  async loadAllAnnotations(architectureId)
  
  /**
   * Delete annotation
   * @param {String} architectureId
   * @param {String} componentUrn
   * @returns {Promise<void>}
   */
  async deleteAnnotation(architectureId, componentUrn)

  /**
   * ==================== EVENT LOGS ====================
   */
  
  /**
   * Append events to log (append-only)
   * @param {String} simulationId
   * @param {Array<Event>} events
   * @returns {Promise<void>}
   */
  async appendEventLog(simulationId, events)
  
  /**
   * Get event log range
   * @param {String} simulationId
   * @param {Object} options
   *   - {Number} startIndex: Start from Nth event
   *   - {Number} count: Fetch N events
   *   - {Number} startTime: From this simulation time
   *   - {Number} endTime: To this simulation time
   * @returns {Promise<Array<Event>>}
   */
  async getEventLog(simulationId, options = {})
  
  /**
   * Get full event log
   * @param {String} simulationId
   * @returns {Promise<Array<Event>>}
   */
  async getFullEventLog(simulationId)
  
  /**
   * Delete event log
   * @param {String} simulationId
   * @returns {Promise<void>}
   */
  async deleteEventLog(simulationId)
  
  /**
   * Get event log statistics
   * @param {String} simulationId
   * @returns {Promise<{eventCount, timeRange, sizeBytes}>}
   */
  async getEventLogStats(simulationId)

  /**
   * ==================== SIMULATION RESULTS ====================
   */
  
  /**
   * Save simulation results (metrics snapshots)
   * @param {String} simulationId
   * @param {Object} results - {eventLog, metrics, config}
   * @returns {Promise<void>}
   */
  async saveSimulationResults(simulationId, results)
  
  /**
   * Load simulation results
   * @param {String} simulationId
   * @returns {Promise<Object|null>}
   */
  async loadSimulationResults(simulationId)
  
  /**
   * Delete simulation results
   * @param {String} simulationId
   * @returns {Promise<void>}
   */
  async deleteSimulationResults(simulationId)

  /**
   * ==================== STORAGE OPERATIONS ====================
   */
  
  /**
   * Check available storage space
   * @returns {Promise<{used, limit, available}>} In bytes
   */
  async getStorageInfo()
  
  /**
   * Clear all data from storage
   * @returns {Promise<void>}
   */
  async clear()
  
  /**
   * Export all data as JSON string
   * @returns {Promise<String>}
   */
  async exportAllData()
  
  /**
   * Import data from JSON string
   * @param {String} jsonString
   * @param {Object} options
   *   - {Boolean} merge: Merge with existing or replace
   * @returns {Promise<void>}
   */
  async importAllData(jsonString, options = {})
}
```

---

## 3. Driver Base Interface

```javascript
class IStorageDriver {
  /**
   * Initialize driver
   * @param {Object} options - Driver-specific config
   */
  async init(options)
  
  /**
   * Cleanup
   */
  async destroy()
  
  // ===== Architecture Operations =====
  
  async saveArchitecture(id, data) // throws on error
  async loadArchitecture(id)
  async deleteArchitecture(id)
  async listArchitectures()
  async getArchitectureMetadata(id)
  
  // ===== Annotation Operations =====
  
  async saveAnnotation(architectureId, componentUrn, annotation)
  async loadAnnotation(architectureId, componentUrn)
  async loadAllAnnotations(architectureId)
  async deleteAnnotation(architectureId, componentUrn)
  
  // ===== Event Log Operations =====
  
  async appendEventLog(simulationId, events)
  async getEventLog(simulationId, options)
  async getFullEventLog(simulationId)
  async deleteEventLog(simulationId)
  
  // ===== Simulation Results =====
  
  async saveSimulationResults(simulationId, results)
  async loadSimulationResults(simulationId)
  async deleteSimulationResults(simulationId)
  
  // ===== Utility =====
  
  async getStorageInfo()
  async clear()
}
```

---

## 4. Driver Implementations

### 4.1 LocalStorageDriver (MVP)

**Characteristics:**
- Browser's built-in `localStorage` API
- **Limit:** ~5-10MB per domain (varies by browser)
- **Synchronous** (wrapped in async for consistency)
- **Per-domain** storage
- Survives page reloads
- No persistence across browsers

```javascript
// core/storage/drivers/LocalStorageDriver.js

class LocalStorageDriver extends IStorageDriver {
  constructor() {
    this.PREFIX = 'statecraft_';
    this.ARCHITECTURE_KEY = `${this.PREFIX}arch_`;
    this.ANNOTATION_KEY = `${this.PREFIX}anno_`;
    this.EVENT_LOG_KEY = `${this.PREFIX}events_`;
    this.RESULTS_KEY = `${this.PREFIX}results_`;
  }

  async init(options = {}) {
    // Check localStorage availability
    try {
      const test = '__storage_test__';
      localStorage.setItem(test, test);
      localStorage.removeItem(test);
    } catch (e) {
      throw new Error('localStorage not available');
    }
  }

  async destroy() {
    // No cleanup needed
  }

  // ===== Architecture Operations =====

  async saveArchitecture(id, data) {
    try {
      const key = `${this.ARCHITECTURE_KEY}${id}`;
      const payload = {
        id,
        data,
        timestamp: Date.now(),
        version: '1.0'
      };
      localStorage.setItem(key, JSON.stringify(payload));
    } catch (e) {
      if (e.name === 'QuotaExceededError') {
        throw new Error('Storage quota exceeded');
      }
      throw e;
    }
  }

  async loadArchitecture(id) {
    const key = `${this.ARCHITECTURE_KEY}${id}`;
    const item = localStorage.getItem(key);
    if (!item) return null;
    
    const payload = JSON.parse(item);
    return payload.data;
  }

  async deleteArchitecture(id) {
    const key = `${this.ARCHITECTURE_KEY}${id}`;
    localStorage.removeItem(key);
  }

  async listArchitectures() {
    const items = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key.startsWith(this.ARCHITECTURE_KEY)) {
        const item = JSON.parse(localStorage.getItem(key));
        items.push({
          id: item.id,
          timestamp: item.timestamp,
          size: new Blob([JSON.stringify(item.data)]).size,
          componentCount: item.data.components?.length || 0,
          connectionCount: item.data.connections?.length || 0
        });
      }
    }
    return items;
  }

  async getArchitectureMetadata(id) {
    const key = `${this.ARCHITECTURE_KEY}${id}`;
    const item = localStorage.getItem(key);
    if (!item) return null;
    
    const payload = JSON.parse(item);
    return {
      id: payload.id,
      timestamp: payload.timestamp,
      componentCount: payload.data.components?.length || 0,
      connectionCount: payload.data.connections?.length || 0
    };
  }

  // ===== Annotation Operations =====

  async saveAnnotation(architectureId, componentUrn, annotation) {
    const key = `${this.ANNOTATION_KEY}${architectureId}_${componentUrn}`;
    const payload = {
      architectureId,
      componentUrn,
      annotation,
      timestamp: Date.now()
    };
    localStorage.setItem(key, JSON.stringify(payload));
  }

  async loadAnnotation(architectureId, componentUrn) {
    const key = `${this.ANNOTATION_KEY}${architectureId}_${componentUrn}`;
    const item = localStorage.getItem(key);
    if (!item) return null;
    
    const payload = JSON.parse(item);
    return payload.annotation;
  }

  async loadAllAnnotations(architectureId) {
    const annotations = {};
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key.startsWith(`${this.ANNOTATION_KEY}${architectureId}_`)) {
        const item = JSON.parse(localStorage.getItem(key));
        annotations[item.componentUrn] = item.annotation;
      }
    }
    return annotations;
  }

  async deleteAnnotation(architectureId, componentUrn) {
    const key = `${this.ANNOTATION_KEY}${architectureId}_${componentUrn}`;
    localStorage.removeItem(key);
  }

  // ===== Event Log Operations =====

  /**
   * Event logs are stored as compressed chunks to fit in localStorage
   * Each chunk stores up to 100 events
   */

  async appendEventLog(simulationId, events) {
    const logKey = `${this.EVENT_LOG_KEY}${simulationId}`;
    const metaKey = `${logKey}_meta`;
    
    let meta = this._getEventLogMeta(simulationId);
    let currentChunkIndex = meta.chunks - 1;
    let currentChunk = this._getEventLogChunk(simulationId, currentChunkIndex) || [];

    for (const event of events) {
      currentChunk.push(event);
      
      if (currentChunk.length >= 100) {
        // Save chunk
        localStorage.setItem(
          `${logKey}_chunk_${currentChunkIndex}`,
          JSON.stringify(currentChunk)
        );
        currentChunkIndex++;
        currentChunk = [];
        meta.chunks++;
      }
    }

    // Save final chunk
    if (currentChunk.length > 0) {
      localStorage.setItem(
        `${logKey}_chunk_${currentChunkIndex}`,
        JSON.stringify(currentChunk)
      );
    }

    meta.eventCount += events.length;
    meta.lastModified = Date.now();
    localStorage.setItem(metaKey, JSON.stringify(meta));
  }

  async getEventLog(simulationId, options = {}) {
    const { startIndex = 0, count = -1, startTime, endTime } = options;
    
    const allEvents = [];
    const meta = this._getEventLogMeta(simulationId);
    
    for (let i = 0; i < meta.chunks; i++) {
      const chunk = this._getEventLogChunk(simulationId, i);
      if (chunk) {
        allEvents.push(...chunk);
      }
    }

    // Filter by time range if specified
    let filtered = allEvents;
    if (startTime !== undefined || endTime !== undefined) {
      filtered = allEvents.filter(e => {
        if (startTime !== undefined && e.simulationTime < startTime) return false;
        if (endTime !== undefined && e.simulationTime > endTime) return false;
        return true;
      });
    }

    // Apply pagination
    if (count > 0) {
      return filtered.slice(startIndex, startIndex + count);
    }
    return filtered;
  }

  async getFullEventLog(simulationId) {
    return this.getEventLog(simulationId, { count: -1 });
  }

  async deleteEventLog(simulationId) {
    const logKey = `${this.EVENT_LOG_KEY}${simulationId}`;
    const metaKey = `${logKey}_meta`;
    
    const meta = this._getEventLogMeta(simulationId);
    for (let i = 0; i < meta.chunks; i++) {
      localStorage.removeItem(`${logKey}_chunk_${i}`);
    }
    localStorage.removeItem(metaKey);
  }

  // ===== Simulation Results =====

  async saveSimulationResults(simulationId, results) {
    const key = `${this.RESULTS_KEY}${simulationId}`;
    const payload = {
      simulationId,
      results,
      timestamp: Date.now()
    };
    localStorage.setItem(key, JSON.stringify(payload));
  }

  async loadSimulationResults(simulationId) {
    const key = `${this.RESULTS_KEY}${simulationId}`;
    const item = localStorage.getItem(key);
    if (!item) return null;
    
    const payload = JSON.parse(item);
    return payload.results;
  }

  async deleteSimulationResults(simulationId) {
    const key = `${this.RESULTS_KEY}${simulationId}`;
    localStorage.removeItem(key);
  }

  // ===== Utility =====

  async getStorageInfo() {
    // Rough estimate for localStorage
    let used = 0;
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key.startsWith(this.PREFIX)) {
        used += key.length + localStorage.getItem(key).length;
      }
    }
    
    const limit = 5 * 1024 * 1024; // 5MB typical
    return {
      used,
      limit,
      available: limit - used
    };
  }

  async clear() {
    const keysToDelete = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key.startsWith(this.PREFIX)) {
        keysToDelete.push(key);
      }
    }
    keysToDelete.forEach(key => localStorage.removeItem(key));
  }

  // ===== Helper Methods =====

  _getEventLogMeta(simulationId) {
    const metaKey = `${this.EVENT_LOG_KEY}${simulationId}_meta`;
    const item = localStorage.getItem(metaKey);
    if (!item) {
      return { chunks: 0, eventCount: 0 };
    }
    return JSON.parse(item);
  }

  _getEventLogChunk(simulationId, chunkIndex) {
    const key = `${this.EVENT_LOG_KEY}${simulationId}_chunk_${chunkIndex}`;
    const item = localStorage.getItem(key);
    if (!item) return null;
    return JSON.parse(item);
  }
}
```

---

### 4.2 IndexDBDriver (Future)

**Characteristics:**
- Browser's IndexedDB API
- **Limit:** Varies (50MB+ typical, can request more)
- **Asynchronous** by nature
- Better for large datasets (event logs)
- Object-oriented database (not key-value)

**Stub:**

```javascript
class IndexDBDriver extends IStorageDriver {
  async init(options = {}) {
    this.dbName = options.dbName || 'statecraft-db';
    this.version = 1;
    
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(this.dbName, this.version);
      
      request.onerror = () => reject(request.error);
      request.onsuccess = () => {
        this.db = request.result;
        resolve();
      };
      
      request.onupgradeneeded = (event) => {
        const db = event.target.result;
        
        // Create object stores
        if (!db.objectStoreNames.contains('architectures')) {
          db.createObjectStore('architectures', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('annotations')) {
          db.createObjectStore('annotations', { keyPath: ['architectureId', 'componentUrn'] });
        }
        if (!db.objectStoreNames.contains('eventLogs')) {
          db.createObjectStore('eventLogs', { keyPath: ['simulationId', 'index'] });
        }
        // ... etc
      };
    });
  }
  
  // Implement IStorageDriver interface...
  // Much more efficient for event logs
}
```

---

### 4.3 RemoteDriver (Future)

**Characteristics:**
- HTTP/WebSocket to backend server
- Unlimited storage (server-side)
- Collaborative editing possible
- Requires network connection

**Stub:**

```javascript
class RemoteDriver extends IStorageDriver {
  async init(options = {}) {
    this.serverUrl = options.serverUrl;
    this.authToken = options.authToken;
  }

  async saveArchitecture(id, data) {
    const response = await fetch(`${this.serverUrl}/architectures/${id}`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${this.authToken}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(data)
    });
    
    if (!response.ok) {
      throw new Error(`Failed to save architecture: ${response.statusText}`);
    }
  }
  
  // Implement IStorageDriver interface...
}
```

---

## 5. StorageManager Implementation

```javascript
// core/storage/StorageManager.js

class StorageManager {
  constructor() {
    this.currentDriver = null;
    this.drivers = {};
  }

  async init(driverType, options = {}) {
    if (!this.drivers[driverType]) {
      // Lazy load driver
      const driverClass = this._getDriverClass(driverType);
      this.drivers[driverType] = new driverClass();
    }

    const driver = this.drivers[driverType];
    await driver.init(options);
    this.currentDriver = driver;
  }

  async switchDriver(driverType, options = {}) {
    await this.init(driverType, options);
  }

  // Delegate all operations to current driver
  async saveArchitecture(id, data) {
    return this.currentDriver.saveArchitecture(id, data);
  }

  async loadArchitecture(id) {
    return this.currentDriver.loadArchitecture(id);
  }

  // ... delegate all other methods ...

  _getDriverClass(type) {
    switch (type) {
      case 'localStorage':
        return LocalStorageDriver;
      case 'indexdb':
        return IndexDBDriver;
      case 'sessionStorage':
        return SessionStorageDriver;
      case 'remote':
        return RemoteDriver;
      default:
        throw new Error(`Unknown storage driver: ${type}`);
    }
  }
}
```

---

## 6. Usage Example

```javascript
// Initialize and use storage

const storage = new StorageManager();

// Initialize with LocalStorage (MVP)
await storage.init('localStorage');

// Save an architecture
const diagram = {
  components: [...],
  connections: [...]
};
await storage.saveArchitecture('my-system-v1', diagram);

// Save annotations separately
await storage.saveAnnotation('my-system-v1', 'urn:component:root:queue-1', {
  title: 'MyQueue',
  description: 'Processes events',
  metadata: { owner: 'team-a' }
});

// Run simulation and save event log
const events = [...]; // From simulation
await storage.appendEventLog('simulation-run-1', events);

// Retrieve event log
const eventLog = await storage.getEventLog('simulation-run-1', {
  startTime: 1000,
  endTime: 5000
});

// Later: switch to IndexDB
await storage.switchDriver('indexdb');
```

---

## 7. Data Schema (What's Stored)

### 7.1 Architecture Schema

```json
{
  "id": "my-system-v1",
  "timestamp": 1700000000000,
  "version": "1.0",
  "data": {
    "components": [
      {
        "urn": "urn:component:root:queue-1",
        "type": "Queue",
        "config": {...}
      }
    ],
    "connections": [
      {
        "urn": "urn:databus:root:bus-1",
        "from": "urn:component:root:queue-1",
        "to": "urn:component:root:service-1",
        "config": {...}
      }
    ]
  }
}
```

### 7.2 Annotation Schema

```json
{
  "architectureId": "my-system-v1",
  "componentUrn": "urn:component:root:queue-1",
  "annotation": {
    "title": "Input Queue",
    "description": "Receives requests from API Gateway",
    "metadata": {
      "owner": "backend-team",
      "criticality": "high"
    }
  },
  "timestamp": 1700000000000
}
```

### 7.3 Event Log Chunk Schema

```json
[
  {
    "eventId": "evt-abc123",
    "type": "MESSAGE_RECEIVED",
    "simulationTime": 1000,
    "timestamp": 1700000000000,
    "source": "urn:component:root:api-gateway-1",
    "target": "urn:component:root:queue-1",
    "payload": {...}
  }
]
```

---

**Next:** Validation Rules (doc/architecture/06-validation-rules.md)

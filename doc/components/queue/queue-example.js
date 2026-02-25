/**
 * Queue.js Example Usage
 * 
 * Demonstrates the Enterprise Message Queue simulator in action
 */

const Queue = require('./Queue.js');

// Create queue instance with default configuration from queue.json
const queue = new Queue({
  capacity: 10000000,
  maxIngressRate: 5000,
  maxEgressRate: 4000,
  leaseTimeoutSeconds: 30,
  maxSojournSeconds: 300,
  maxRetries: 5
});

console.log('=== Enterprise Message Queue Simulator ===\n');

// Example 1: Processing normal messages
console.log('--- Scenario 1: Normal Message Processing ---');

// Producer sends messages
const msg1 = queue.receiveMessage({
  idempotencyToken: 'req-001',
  payload: { orderId: 'order-123', amount: 99.99 }
});
console.log(`Message received: ${msg1}`);

const msg2 = queue.receiveMessage({
  idempotencyToken: 'req-002',
  payload: { orderId: 'order-124', amount: 49.99 }
});
console.log(`Message received: ${msg2}`);

console.log(`Queue depth: ${queue.getState().queueDepth}`);

// Consumer leases messages
const lease1 = queue.leaseMessage();
if (lease1) {
  console.log(`Consumer processing: ${lease1.id}`);
  console.log(`Message data: ${JSON.stringify(lease1.data)}`);
  
  // Simulate processing
  setTimeout(() => {
    queue.acknowledgeMessage(lease1.id);
    console.log(`Message acknowledged: ${lease1.id}`);
  }, 100);
}

// Example 2: Demonstrate idempotency
console.log('\n--- Scenario 2: Idempotency (Duplicate Detection) ---');

const dup = queue.receiveMessage({
  idempotencyToken: 'req-001', // Same token as msg1
  payload: { orderId: 'order-999', amount: 9.99 }
});

console.log(`Duplicate message result: ${dup}`);
console.log(`Duplicate count: ${queue.getState().metrics.duplicateCount}`);

// Example 3: Retry on NACK
console.log('\n--- Scenario 3: Message Retry on NACK ---');

const msg3 = queue.receiveMessage({
  idempotencyToken: 'req-003',
  payload: { orderId: 'order-125', amount: 199.99 }
});

const lease3 = queue.leaseMessage();
if (lease3) {
  console.log(`Initial attempt: ${lease3.id}`);
  console.log(`Retry count before NACK: ${lease3.retryCount}`);
  
  // Consumer NACKs the message
  queue.nackMessage(lease3.id);
  console.log(`Message NACKed, will retry...`);
  console.log(`Queue depth after retry: ${queue.getState().queueDepth}`);
}

// Example 4: Check system state
console.log('\n--- System State Snapshot ---');
const state = queue.getState();
console.log(JSON.stringify(state, null, 2));

// Example 5: Simulate queue under load
console.log('\n--- Scenario 4: Queue Under Load ---');

const loadQueue = new Queue();

// Rapidly ingest messages
const messageIds = [];
for (let i = 0; i < 100; i++) {
  const msgId = loadQueue.receiveMessage({
    idempotencyToken: `load-${i}`,
    payload: { index: i }
  });
  messageIds.push(msgId);
}

console.log(`Ingested 100 messages`);
console.log(`Queue depth: ${loadQueue.getState().queueDepth}`);
console.log(`Ingress rate: ${loadQueue.getState().metrics.ingressRate} MPS`);
console.log(`Egress rate: ${loadQueue.getState().metrics.egressRate} MPS`);

// Process some messages
let processed = 0;
for (let i = 0; i < 50; i++) {
  const lease = loadQueue.leaseMessage();
  if (lease) {
    loadQueue.acknowledgeMessage(lease.id);
    processed++;
  }
}

console.log(`\nProcessed ${processed} messages`);
console.log(`Queue depth: ${loadQueue.getState().queueDepth}`);
const loadState = loadQueue.getState();
console.log(`Sojourn time (P50): ${loadState.metrics.avgSojournMs.toFixed(2)}ms`);

// Example 6: Backpressure detection
console.log('\n--- Scenario 5: Backpressure Detection ---');

const bpQueue = new Queue({
  maxIngressRate: 5000,
  maxEgressRate: 4000,
  backpressureThresholdRatio: 1.5,
  capacity: 1000
});

console.log(`Current state: ${bpQueue.currentState}`);
console.log(`Ingress rate: ${bpQueue.getState().metrics.ingressRate} MPS`);
console.log(`Egress rate: ${bpQueue.getState().metrics.egressRate} MPS`);

// Update backpressure mechanism
bpQueue.metrics.ingressRate = 4000;
bpQueue.metrics.egressRate = 2000; // Slow egress
const backpressureActive = bpQueue.updateBackpressure();
console.log(`Backpressure active: ${backpressureActive}`);
console.log(`State after backpressure: ${bpQueue.currentState}`);

// Example 7: Metrics summary
console.log('\n--- Metrics Summary ---');
console.log(`Total ingested: ${queue.getState().metrics.ingressCount}`);
console.log(`Total egressed: ${queue.getState().metrics.egressCount}`);
console.log(`Duplicates detected: ${queue.getState().metrics.duplicateCount}`);
console.log(`Dead letter count: ${queue.getState().metrics.deadLetterCount}`);
console.log(`Retry count: ${queue.getState().metrics.retryCount}`);
console.log(`Error count: ${queue.getState().metrics.errorCount}`);

console.log('\n=== End of Examples ===');

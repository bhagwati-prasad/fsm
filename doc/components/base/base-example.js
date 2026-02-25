const BaseComponent = require('./Base.js');

const component = new BaseComponent({
  maxConcurrency: 2,
  failureProbability: 0.0
});

console.log('Initial:', component.getState());

component.receiveWork({ taskId: 'task-001' });
console.log('After receive:', component.getState());

component.completeWork();
console.log('After complete:', component.getState());

component.fail('Injected failure');
console.log('After fail:', component.getState());

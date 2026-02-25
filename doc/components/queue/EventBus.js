/**
 * Simple namespaced EventBus with bubbling support.
 */
class EventBus {
  constructor() {
    this.subscribers = [];
  }

  subscribe(namespacePrefix, componentUrn, handler) {
    if (!namespacePrefix || !componentUrn || typeof handler !== 'function') {
      return false;
    }

    this.subscribers.push({ namespacePrefix, componentUrn, handler });
    return true;
  }

  publish(event) {
    if (!event || !event.namespace) return 0;

    const matches = this.subscribers.filter((subscriber) => {
      const prefix = subscriber.namespacePrefix;
      return event.namespace === prefix || event.namespace.startsWith(prefix + '.');
    });

    matches.forEach((subscriber) => {
      const baseRoute = Array.isArray(event.route) && event.route.length > 0
        ? [...event.route]
        : [event.emitter];
      const nextHop = baseRoute.length;
      const bubbledEvent = {
        ...event,
        route: [...baseRoute, subscriber.componentUrn],
        hop: nextHop,
        source: subscriber.componentUrn
      };
      subscriber.handler(bubbledEvent);
    });

    return matches.length;
  }
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = EventBus;
}

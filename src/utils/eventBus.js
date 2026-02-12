/**
 * Simple pub/sub event bus for cross-component communication.
 */
const listeners = new Map();

export const bus = {
  on(event, fn) {
    if (!listeners.has(event)) listeners.set(event, new Set());
    listeners.get(event).add(fn);
    return () => listeners.get(event)?.delete(fn);
  },

  emit(event, data) {
    listeners.get(event)?.forEach(fn => {
      try { fn(data); } catch (e) { console.error(`Bus error [${event}]:`, e); }
    });
  },

  off(event, fn) {
    listeners.get(event)?.delete(fn);
  },
};

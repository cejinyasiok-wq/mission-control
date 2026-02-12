/**
 * Gateway event stream listener.
 * Filters server-pushed events (agent, chat, health, cron, etc.)
 * and dispatches to subscribers.
 */
import { gateway } from './client.js';

/** @type {Map<string, Set<Function>>} */
const subscribers = new Map();

// Listen for all messages and route events
gateway.onMessage((data) => {
  // Events have an `event` field (vs responses which have `id`)
  if (data.event && data.payload !== undefined) {
    const handlers = subscribers.get(data.event);
    if (handlers) {
      handlers.forEach(fn => {
        try { fn(data.payload); } catch (e) { console.error(`Event handler error [${data.event}]:`, e); }
      });
    }
    // Also notify wildcard listeners
    const wildcardHandlers = subscribers.get('*');
    if (wildcardHandlers) {
      wildcardHandlers.forEach(fn => {
        try { fn(data.event, data.payload); } catch (e) { console.error('Wildcard handler error:', e); }
      });
    }
  }
});

/**
 * Subscribe to a Gateway event.
 * @param {string} event - Event name or '*' for all events
 * @param {Function} handler
 * @returns {() => void} unsubscribe function
 */
export function onEvent(event, handler) {
  if (!subscribers.has(event)) {
    subscribers.set(event, new Set());
  }
  subscribers.get(event).add(handler);
  return () => subscribers.get(event)?.delete(handler);
}

/**
 * Subscribe to agent lifecycle events.
 * @param {Function} handler - Receives agent event payload
 * @returns {() => void}
 */
export function onAgentEvent(handler) {
  return onEvent('agent', handler);
}

/**
 * Subscribe to chat events (deltas, finals).
 * @param {Function} handler
 * @returns {() => void}
 */
export function onChatEvent(handler) {
  return onEvent('chat', handler);
}

/**
 * Subscribe to health updates.
 * @param {Function} handler
 * @returns {() => void}
 */
export function onHealthEvent(handler) {
  return onEvent('health', handler);
}

/**
 * Subscribe to cron execution events.
 * @param {Function} handler
 * @returns {() => void}
 */
export function onCronEvent(handler) {
  return onEvent('cron', handler);
}

/**
 * Subscribe to tick (periodic state) events.
 * @param {Function} handler
 * @returns {() => void}
 */
export function onTickEvent(handler) {
  return onEvent('tick', handler);
}

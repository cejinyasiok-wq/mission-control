/**
 * Reactive pub/sub store.
 * Manages all application state, notifies subscribers on changes.
 */
import { loadState, saveState } from '../utils/storage.js';
import { getInitialState } from './initialState.js';

class Store {
  constructor() {
    this.state = getInitialState();
    /** @type {Map<string, Set<Function>>} */
    this.listeners = new Map();
    /** @type {Set<Function>} */
    this.globalListeners = new Set();
  }

  /**
   * Get current value at a state path.
   * @param {string} path - Dot-separated path like 'agents' or 'gateway.status'
   */
  get(path) {
    return path.split('.').reduce((obj, key) => obj?.[key], this.state);
  }

  /**
   * Update state at a path and notify listeners.
   * @param {string} path
   * @param {any} value
   */
  set(path, value) {
    const keys = path.split('.');
    const last = keys.pop();
    const target = keys.reduce((obj, key) => {
      if (obj[key] === undefined) obj[key] = {};
      return obj[key];
    }, this.state);
    target[last] = value;

    // Notify path-specific listeners
    this._notify(path, value);

    // Also notify parent path listeners
    let parentPath = '';
    for (const key of path.split('.')) {
      parentPath = parentPath ? `${parentPath}.${key}` : key;
      if (parentPath !== path) {
        this._notify(parentPath, this.get(parentPath));
      }
    }

    // Persist certain paths to localStorage
    if (path.startsWith('tasks') || path.startsWith('focus') || path.startsWith('ui') || path.startsWith('customAgents')) {
      this._persist();
    }
  }

  /**
   * Merge an object into state at a path.
   * @param {string} path
   * @param {object} partial
   */
  merge(path, partial) {
    const current = this.get(path) || {};
    this.set(path, { ...current, ...partial });
  }

  /**
   * Subscribe to changes on a specific state path.
   * @param {string} path
   * @param {Function} fn - Called with (newValue, path)
   * @returns {() => void} unsubscribe
   */
  on(path, fn) {
    if (!this.listeners.has(path)) {
      this.listeners.set(path, new Set());
    }
    this.listeners.get(path).add(fn);
    return () => this.listeners.get(path)?.delete(fn);
  }

  /**
   * Subscribe to all state changes.
   * @param {Function} fn - Called with (path, newValue)
   * @returns {() => void}
   */
  onAny(fn) {
    this.globalListeners.add(fn);
    return () => this.globalListeners.delete(fn);
  }

  _notify(path, value) {
    this.listeners.get(path)?.forEach(fn => {
      try { fn(value, path); } catch (e) { console.error(`Store listener error [${path}]:`, e); }
    });
    this.globalListeners.forEach(fn => {
      try { fn(path, value); } catch (e) { console.error('Store global listener error:', e); }
    });
  }

  _persist() {
    saveState({
      tasks: this.state.tasks,
      focus: this.state.focus,
      ui: this.state.ui,
      customAgents: this.state.customAgents,
    });
  }
}

export const store = new Store();

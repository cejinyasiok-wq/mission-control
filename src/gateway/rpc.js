/**
 * JSON-RPC caller for Gateway methods.
 * Tracks request IDs, handles timeouts, returns promises.
 */
import { gateway } from './client.js';

let nextId = 1;
const DEFAULT_TIMEOUT = 10000;

/** @type {Map<string|number, {resolve: Function, reject: Function, timer: number}>} */
const pending = new Map();

// Listen for responses
gateway.onMessage((data) => {
  // Match response to pending request by ID
  if (data.id && pending.has(data.id)) {
    const { resolve, reject, timer } = pending.get(data.id);
    clearTimeout(timer);
    pending.delete(data.id);

    if (data.error) {
      reject(new RpcError(data.error.code, data.error.message));
    } else {
      resolve(data.result);
    }
  }
});

export class RpcError extends Error {
  constructor(code, message) {
    super(message);
    this.name = 'RpcError';
    this.code = code;
  }
}

/**
 * Call a Gateway RPC method.
 * @param {string} method
 * @param {object} params
 * @param {{ timeout?: number }} options
 * @returns {Promise<any>}
 */
export function rpc(method, params = {}, { timeout = DEFAULT_TIMEOUT } = {}) {
  return new Promise((resolve, reject) => {
    if (!gateway.isConnected()) {
      reject(new RpcError(-32000, 'Gateway not connected'));
      return;
    }

    const id = `mc_${nextId++}`;
    const timer = setTimeout(() => {
      pending.delete(id);
      reject(new RpcError(-32000, `RPC timeout: ${method}`));
    }, timeout);

    pending.set(id, { resolve, reject, timer });
    const sent = gateway.send({ method, params, id });

    if (!sent) {
      clearTimeout(timer);
      pending.delete(id);
      reject(new RpcError(-32000, 'Failed to send'));
    }
  });
}

/** Convenience wrappers for common methods */
export const api = {
  health: (probe = false) => rpc('health', { probe }),
  status: () => rpc('status'),
  channelsStatus: (probe = false) => rpc('channels.status', { probe }),
  sessionsList: (params = {}) => rpc('sessions.list', params),
  sessionsPreview: (keys, limit = 12) => rpc('sessions.preview', { keys, limit }),
  sessionsReset: (key) => rpc('sessions.reset', { key }),
  agentsList: () => rpc('agents.list'),
  agentFiles: (agentId, name) => rpc('agents.files.get', { agentId, name }),
  skillsStatus: (agentId) => rpc('skills.status', { agentId }),
  cronList: (includeDisabled = false) => rpc('cron.list', { includeDisabled }),
  cronStatus: () => rpc('cron.status'),
  cronRuns: (id, limit = 20) => rpc('cron.runs', { id, limit }),
  chatSend: (sessionKey, message, idempotencyKey) =>
    rpc('chat.send', { sessionKey, message, idempotencyKey }, { timeout: 60000 }),
  chatHistory: (sessionKey, limit = 100) => rpc('chat.history', { sessionKey, limit }),
  chatAbort: (sessionKey, runId) => rpc('chat.abort', { sessionKey, runId }),
  logsTail: (cursor, limit = 200) => rpc('logs.tail', { cursor, limit }),
  usageStatus: () => rpc('usage.status'),
  usageCost: (days = 30) => rpc('usage.cost', { days }),
};

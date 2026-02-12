/**
 * WebSocket client for OpenClaw Gateway
 * Auto-reconnects, dispatches events, handles connection lifecycle.
 */

const GATEWAY_URL = 'ws://127.0.0.1:18789';
const RECONNECT_DELAYS = [1000, 2000, 4000, 8000, 15000];
const MAX_RECONNECT_ATTEMPTS = 10;
const HEARTBEAT_INTERVAL = 30000;

/** @type {'disconnected'|'connecting'|'connected'|'reconnecting'|'failed'} */
let connectionState = 'disconnected';
/** @type {WebSocket|null} */
let ws = null;
let reconnectAttempt = 0;
let reconnectTimer = null;
let heartbeatTimer = null;
let manualReconnect = false; // Flag to bypass max retry limit on manual connect

/** @type {Set<(state: string) => void>} */
const stateListeners = new Set();
/** @type {Set<(event: object) => void>} */
const messageListeners = new Set();

function setState(state) {
  connectionState = state;
  stateListeners.forEach(fn => fn(state));
}

function scheduleHeartbeat() {
  clearInterval(heartbeatTimer);
  heartbeatTimer = setInterval(() => {
    if (ws?.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({ method: 'health', params: {}, id: '__heartbeat__' }));
    }
  }, HEARTBEAT_INTERVAL);
}

function connect() {
  // Already connected or connecting
  if (ws && (ws.readyState === WebSocket.OPEN || ws.readyState === WebSocket.CONNECTING)) return;
  
  // Check max retry limit (unless manually triggered)
  if (!manualReconnect && reconnectAttempt >= MAX_RECONNECT_ATTEMPTS) {
    setState('failed');
    return;
  }

  setState(reconnectAttempt > 0 ? 'reconnecting' : 'connecting');

  try {
    ws = new WebSocket(GATEWAY_URL);
  } catch {
    scheduleReconnect();
    return;
  }

  ws.onopen = () => {
    reconnectAttempt = 0;
    manualReconnect = false;
    setState('connected');
    scheduleHeartbeat();
  };

  ws.onmessage = (evt) => {
    try {
      const data = JSON.parse(evt.data);
      messageListeners.forEach(fn => fn(data));
    } catch { /* ignore malformed */ }
  };

  ws.onclose = () => {
    setState('disconnected');
    clearInterval(heartbeatTimer);
    scheduleReconnect();
  };

  ws.onerror = () => {
    // onclose will fire after this
  };
}

function scheduleReconnect() {
  clearTimeout(reconnectTimer);
  const delay = RECONNECT_DELAYS[Math.min(reconnectAttempt, RECONNECT_DELAYS.length - 1)];
  reconnectAttempt++;
  reconnectTimer = setTimeout(connect, delay);
}

function disconnect() {
  clearTimeout(reconnectTimer);
  clearInterval(heartbeatTimer);
  reconnectAttempt = 0;
  manualReconnect = false;
  if (ws) {
    ws.onclose = null;
    ws.close();
    ws = null;
  }
  setState('disconnected');
}

function reconnect() {
  manualReconnect = true;
  reconnectAttempt = 0;
  disconnect();
  connect();
}

function send(data) {
  if (ws?.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(data));
    return true;
  }
  return false;
}

function onStateChange(fn) {
  stateListeners.add(fn);
  fn(connectionState); // immediate call with current state
  return () => stateListeners.delete(fn);
}

function onMessage(fn) {
  messageListeners.add(fn);
  return () => messageListeners.delete(fn);
}

function getState() {
  return connectionState;
}

function isConnected() {
  return connectionState === 'connected';
}

export const gateway = {
  connect,
  disconnect,
  reconnect,
  send,
  onStateChange,
  onMessage,
  getState,
  isConnected,
};

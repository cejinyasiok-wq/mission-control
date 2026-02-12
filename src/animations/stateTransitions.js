/**
 * Orchestrate agent state transitions and delivery animations.
 */
import { getWalkPath, applyWalkVars } from './walkPath.js';
import { store } from '../store/Store.js';
import { bus } from '../utils/eventBus.js';

const DELIVERY_DURATION = 8000; // 8 seconds total

/**
 * Trigger a delivery animation for an agent.
 * Agent walks to CEO → hands over → CEO reviews → agent returns.
 * @param {string} agentId
 * @param {string} taskTitle
 */
export function triggerDelivery(agentId, taskTitle) {
  const officeEl = document.querySelector('.office-container');
  const agents = store.get('agents');
  const agent = agents.find(a => a.id === agentId);
  if (!agent || agent.isCEO) return;

  // Update agent state
  updateAgentStatus(agentId, 'delivering');

  const charEl = document.querySelector(`[data-character="${agentId}"]`);
  if (!charEl || !officeEl) {
    // No DOM elements — just update state after timeout
    setTimeout(() => {
      updateAgentStatus(agentId, 'idle');
      bus.emit('delivery:complete', { agentId, taskTitle });
    }, DELIVERY_DURATION);
    return;
  }

  const path = getWalkPath(agent.deskPosition, officeEl);
  applyWalkVars(charEl, path);

  // Phase 1: Walk to CEO (0-3.5s)
  charEl.style.animation = `walk-to-ceo ${DELIVERY_DURATION * 0.44}ms ease-in-out forwards`;

  // Phase 2: CEO reviews (3.5s-6s)
  setTimeout(() => {
    const ceoChar = document.querySelector('[data-character="smudgy"]');
    if (ceoChar) {
      ceoChar.style.animation = `ceo-review ${DELIVERY_DURATION * 0.25}ms ease-in-out`;
    }
    // Update CEO inbox
    const inbox = document.querySelector('.inbox-tray');
    if (inbox) inbox.classList.add('has-items');
  }, DELIVERY_DURATION * 0.44);

  // Phase 3: Walk back (6s-8s)
  setTimeout(() => {
    charEl.style.animation = `walk-return ${DELIVERY_DURATION * 0.25}ms ease-in-out forwards`;
  }, DELIVERY_DURATION * 0.75);

  // Complete
  setTimeout(() => {
    charEl.style.animation = '';
    updateAgentStatus(agentId, 'idle');
    bus.emit('delivery:complete', { agentId, taskTitle });

    // Clear CEO inbox after a moment
    setTimeout(() => {
      const inbox = document.querySelector('.inbox-tray');
      if (inbox) inbox.classList.remove('has-items');
    }, 2000);
  }, DELIVERY_DURATION);
}

/**
 * Update an agent's status in the store.
 */
export function updateAgentStatus(agentId, status) {
  const agents = [...store.get('agents')];
  const idx = agents.findIndex(a => a.id === agentId);
  if (idx === -1) return;
  agents[idx] = { ...agents[idx], status };
  store.set('agents', agents);
}

/**
 * Derive agent visual state from Gateway data.
 * @param {object} agent - Agent object
 * @param {Array} sessions - Active sessions
 * @returns {'working'|'idle'|'sleeping'}
 */
export function deriveAgentState(agent, sessions = []) {
  if (!agent.online) return 'sleeping';
  const hasActiveSession = sessions.some(s =>
    s.agentId === agent.gatewayId && (Date.now() - s.updatedAt) < 300000 // 5 min
  );
  return hasActiveSession ? 'working' : 'idle';
}

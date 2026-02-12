import { h } from '../utils/dom.js';

/**
 * Render a CSS character for an agent.
 * @param {object} agent - { id, emoji, status, name }
 * @returns {HTMLElement}
 */
export function AgentCharacter(agent) {
  const stateClass = agent.status || 'sleeping';

  const el = h('div', {
    class: `character ${stateClass}`,
    dataset: { character: agent.id },
  });

  el.innerHTML = `
    <div class="character-emoji">${agent.emoji || '🤖'}</div>
    <div class="zzz"><span>z</span><span>Z</span><span>Z</span></div>
    <div class="document-icon">📄</div>
  `;

  return el;
}

/**
 * Update an existing character element's state.
 */
export function updateCharacterState(el, status) {
  el.className = `character ${status}`;
}

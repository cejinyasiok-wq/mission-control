import { h } from '../utils/dom.js';
import { AgentCharacter } from './AgentCharacter.js';

/**
 * Render a workstation desk for an agent.
 * @param {object} agent
 * @returns {HTMLElement}
 */
export function AgentWorkstation(agent) {
  const isActive = agent.status === 'working';
  const isDelivering = agent.status === 'delivering';
  const monitorClass = isActive ? 'on' : (agent.status === 'idle' ? 'screensaver' : '');

  const el = h('div', {
    class: `desk ${isActive ? 'active' : ''} ${isDelivering ? 'delivering' : ''} flex flex-col items-center gap-2 min-w-[100px] flex-shrink-0 cursor-pointer`,
    dataset: { desk: String(agent.deskPosition), agentId: agent.id },
    title: `${agent.name} — ${agent.role}\nStatus: ${agent.status}`,
  });

  el.innerHTML = `
    <div class="flex items-center gap-2">
      <div class="monitor ${monitorClass}">
        <div class="code-lines">
          <div class="code-line"></div>
          <div class="code-line"></div>
          <div class="code-line"></div>
          <div class="code-line"></div>
        </div>
        ${agent.status === 'idle' ? '<div class="screensaver-dot"></div>' : ''}
      </div>
    </div>
    <div class="flex items-center gap-2">
      <div class="chair"></div>
    </div>
  `;

  // Insert character between monitor and chair
  const chairRow = el.querySelector('.chair').parentElement;
  const character = AgentCharacter(agent);
  chairRow.insertBefore(character, chairRow.firstChild);

  // Name and status labels
  const labelEl = h('div', { class: 'flex flex-col items-center' });
  labelEl.innerHTML = `
    <div class="flex items-center gap-1">
      <span class="status-dot ${agent.online ? 'online' : 'offline'}" style="width:6px;height:6px;"></span>
      <span class="character-name" style="color: ${agent.color || 'inherit'}">${agent.name}</span>
    </div>
    <span class="character-status">${agent.currentTask || agent.status}</span>
  `;
  el.appendChild(labelEl);

  return el;
}

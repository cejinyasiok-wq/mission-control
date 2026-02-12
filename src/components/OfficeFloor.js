import { h } from '../utils/dom.js';
import { AgentWorkstation } from './AgentWorkstation.js';
import { store } from '../store/Store.js';
import { bus } from '../utils/eventBus.js';

/**
 * Open office floor (Floor 1) - workstations for non-CEO agents.
 */
export function OfficeFloor() {
  const el = h('div', { class: 'office-floor' });

  function render() {
    const agents = store.get('agents') || [];
    const floorAgents = agents.filter(a => !a.isCEO);

    el.replaceChildren();

    floorAgents.forEach(agent => {
      el.appendChild(AgentWorkstation(agent));
    });

    // Add agent button
    const addBtn = h('div', {
      class: 'add-workstation',
      onClick: () => bus.emit('modal:addAgent'),
      title: 'Add custom agent',
    });
    addBtn.innerHTML = `
      <div class="flex flex-col items-center gap-1">
        <span class="text-xl">+</span>
        <span class="text-[0.65rem]">Add Agent</span>
      </div>
    `;
    el.appendChild(addBtn);
  }

  render();
  store.on('agents', render);

  return el;
}

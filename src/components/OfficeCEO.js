import { h } from '../utils/dom.js';
import { AgentCharacter } from './AgentCharacter.js';
import { store } from '../store/Store.js';

/**
 * CEO Suite - Smudgy's corner office (Floor 2).
 */
export function OfficeCEO() {
  const el = h('div', { class: 'ceo-suite' });

  function render() {
    const agents = store.get('agents') || [];
    const ceo = agents.find(a => a.isCEO);
    if (!ceo) return;

    const isActive = ceo.status === 'working';
    const monitorClass = isActive ? 'on' : (ceo.status === 'idle' ? 'screensaver' : '');

    el.innerHTML = `
      <div class="ceo-window"></div>
      <div class="flex items-center gap-4 ml-[76px]" data-desk="ceo">
        <div class="flex items-center gap-3">
          <div class="monitor ${monitorClass}" style="width:42px;height:28px;">
            <div class="code-lines">
              <div class="code-line"></div>
              <div class="code-line"></div>
              <div class="code-line"></div>
              <div class="code-line"></div>
            </div>
          </div>
          <div class="monitor ${monitorClass}" style="width:42px;height:28px;">
            <div class="code-lines">
              <div class="code-line"></div>
              <div class="code-line"></div>
              <div class="code-line"></div>
            </div>
          </div>
        </div>
        <div class="inbox-tray"></div>
      </div>
      <div class="flex items-center gap-3 ml-[76px] mt-2">
        <div id="ceo-character-slot"></div>
        <div class="chair" style="width:24px;height:24px;"></div>
        <div class="flex flex-col">
          <div class="flex items-center gap-1">
            <span class="status-dot ${ceo.online ? 'online' : 'offline'}" style="width:6px;height:6px;"></span>
            <span class="font-semibold text-xs" style="color:${ceo.color}">${ceo.name}</span>
            <span class="text-[0.6rem] text-text-muted ml-1">CEO</span>
          </div>
          <span class="text-[0.6rem] text-text-muted">${ceo.currentTask || ceo.status}</span>
        </div>
      </div>
    `;

    const slot = el.querySelector('#ceo-character-slot');
    if (slot) slot.replaceWith(AgentCharacter(ceo));
  }

  render();
  store.on('agents', render);

  return el;
}

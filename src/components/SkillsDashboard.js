import { h } from '../utils/dom.js';
import { store } from '../store/Store.js';

export function SkillsDashboard() {
  const el = h('div', { class: 'panel flex flex-col' });

  function render() {
    const skills = store.get('skills') || [];
    const connected = store.get('gateway.status') === 'connected';

    el.innerHTML = `
      <div class="panel-header">
        <span>Skills</span>
        <span class="text-xs font-normal">${skills.length} installed</span>
      </div>
      <div class="overflow-y-auto max-h-[240px]">
        ${!connected ? `
          <div class="p-3 text-xs text-text-muted text-center">Connect to Gateway for skills data</div>
        ` : skills.length === 0 ? `
          <div class="p-3 text-xs text-text-muted text-center">No skills loaded</div>
        ` : skills.map(skill => `
          <div class="flex items-center gap-2 px-3 py-2 border-b border-border/50 hover:bg-elevated/30">
            <span class="text-sm">⚡</span>
            <div class="flex-1 min-w-0">
              <div class="text-xs font-medium truncate">${escapeHtml(skill.name || skill.path || 'Unknown')}</div>
              ${skill.handler ? `<div class="text-[0.6rem] text-text-muted truncate">${escapeHtml(skill.handler)}</div>` : ''}
            </div>
            ${skill.visible === false ? `<span class="badge bg-elevated text-text-muted text-[0.6rem]">hidden</span>` : ''}
          </div>
        `).join('')}
      </div>
    `;
  }

  render();
  store.on('skills', render);
  store.on('gateway.status', render);

  return el;
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

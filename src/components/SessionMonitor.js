import { h } from '../utils/dom.js';
import { store } from '../store/Store.js';
import { relativeTime } from '../utils/time.js';

export function SessionMonitor() {
  const el = h('div', { class: 'panel flex flex-col' });

  function render() {
    const sessions = store.get('sessions') || [];
    const connected = store.get('gateway.status') === 'connected';

    el.innerHTML = `
      <div class="panel-header">
        <span>Sessions</span>
        <span class="text-xs font-normal">${sessions.length} active</span>
      </div>
      <div class="overflow-y-auto max-h-[240px]">
        ${!connected ? `
          <div class="p-3 text-xs text-text-muted text-center">Connect to Gateway for sessions</div>
        ` : sessions.length === 0 ? `
          <div class="p-3 text-xs text-text-muted text-center">No active sessions</div>
        ` : sessions.map(s => `
          <div class="flex items-center gap-2 px-3 py-2 border-b border-border/50 hover:bg-elevated/30 cursor-pointer" data-session-key="${escapeAttr(s.key)}">
            <div class="flex-1 min-w-0">
              <div class="text-xs font-medium truncate">${escapeHtml(s.label || s.key)}</div>
              <div class="flex items-center gap-2 text-[0.6rem] text-text-muted mt-0.5">
                <span>${escapeHtml(s.agentId || '?')}</span>
                ${s.channel ? `<span>via ${escapeHtml(s.channel)}</span>` : ''}
                <span>${relativeTime(s.updatedAt)}</span>
              </div>
            </div>
            ${s.origin?.surface ? `<span class="badge bg-elevated text-text-muted text-[0.6rem]">${escapeHtml(s.origin.surface)}</span>` : ''}
          </div>
        `).join('')}
      </div>
    `;
  }

  render();
  store.on('sessions', render);
  store.on('gateway.status', render);

  return el;
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

function escapeAttr(str) {
  return str.replace(/"/g, '&quot;').replace(/</g, '&lt;');
}

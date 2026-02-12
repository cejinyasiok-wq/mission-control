import { h } from '../utils/dom.js';
import { store } from '../store/Store.js';
import { relativeTime } from '../utils/time.js';

const channelIcons = {
  whatsapp: '📱',
  telegram: '✈️',
  slack: '💼',
  discord: '🎮',
  email: '📧',
  sms: '📝',
  web: '🌐',
  voice: '🎙️',
  matrix: '🔷',
  signal: '🔒',
};

export function ChannelStatus() {
  const el = h('div', { class: 'panel flex flex-col' });

  function render() {
    const channels = store.get('channels') || [];
    const connected = store.get('gateway.status') === 'connected';

    el.innerHTML = `
      <div class="panel-header">
        <span>Channels</span>
        <span class="text-xs font-normal">${channels.filter(c => c.connected).length}/${channels.length} connected</span>
      </div>
      <div class="overflow-y-auto max-h-[200px]">
        ${!connected ? `
          <div class="p-3 text-xs text-text-muted text-center">Connect to Gateway for channel status</div>
        ` : channels.length === 0 ? `
          <div class="p-3 text-xs text-text-muted text-center">No channels configured</div>
        ` : channels.map(ch => `
          <div class="flex items-center gap-2 px-3 py-2 border-b border-border/50 hover:bg-elevated/30">
            <span class="text-sm">${channelIcons[ch.id] || '📡'}</span>
            <div class="flex-1 min-w-0">
              <div class="text-xs font-medium">${escapeHtml(ch.name || ch.id)}</div>
              ${ch.accountId ? `<div class="text-[0.6rem] text-text-muted truncate">${escapeHtml(ch.accountId)}</div>` : ''}
            </div>
            <div class="flex items-center gap-1.5">
              <span class="status-dot ${ch.connected ? 'online' : 'offline'}"></span>
              <span class="text-[0.6rem] text-text-muted">${ch.connected ? 'OK' : 'Off'}</span>
            </div>
          </div>
        `).join('')}
      </div>
    `;
  }

  render();
  store.on('channels', render);
  store.on('gateway.status', render);

  return el;
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

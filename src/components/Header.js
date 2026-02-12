import { h } from '../utils/dom.js';
import { store } from '../store/Store.js';
import { gateway } from '../gateway/client.js';
import { dublinTime, dublinDate } from '../utils/time.js';

export function Header() {
  const el = h('header', {
    class: 'sticky top-0 z-40 bg-bg/90 backdrop-blur-sm border-b border-border h-14 flex items-center justify-between px-4 gap-4',
  });

  function render() {
    const gw = store.get('gateway') || {};
    const agents = store.get('agents') || [];
    const sessions = store.get('sessions') || [];
    const onlineCount = agents.filter(a => a.online).length;

    const statusColors = {
      connected: 'online',
      connecting: 'connecting',
      reconnecting: 'connecting',
      disconnected: 'offline',
      failed: 'failed',
    };
    const statusLabels = {
      connected: 'Online',
      connecting: 'Connecting...',
      reconnecting: 'Reconnecting...',
      disconnected: 'Offline',
      failed: 'Connection Failed',
    };

    const showReconnect = gw.status === 'failed';

    el.innerHTML = `
      <div class="flex items-center gap-3">
        <div class="flex items-center gap-2">
          <span class="text-lg">🎯</span>
          <span class="font-bold text-sm tracking-wide">MISSION CONTROL</span>
          <span class="text-[0.6rem] text-text-muted font-mono">v2</span>
        </div>
        <div class="flex items-center gap-1.5 ml-2">
          <span class="status-dot ${statusColors[gw.status] || 'offline'}"></span>
          <span class="text-xs ${gw.status === 'connected' ? 'text-success' : 'text-text-muted'}">${statusLabels[gw.status] || 'Offline'}</span>
          ${showReconnect ? `<button id="gw-reconnect-btn" class="btn btn-sm btn-primary ml-2">Reconnect</button>` : ''}
        </div>
      </div>
      <div class="flex items-center gap-4 text-xs text-text-muted">
        <div class="hidden sm:flex items-center gap-4">
          <span title="Online agents">
            <span class="text-text font-semibold">${onlineCount}</span>/${agents.length} agents
          </span>
          <span title="Active sessions">
            <span class="text-text font-semibold">${sessions.length}</span> sessions
          </span>
        </div>
        <div class="flex items-center gap-1.5 font-mono text-xs">
          <span class="text-text-muted">${dublinDate()}</span>
          <span id="header-clock" class="text-text font-semibold tabular-nums">${dublinTime()}</span>
          <span class="text-[0.6rem] text-text-muted">Dublin</span>
        </div>
      </div>
    `;

    // Attach reconnect handler
    const reconnectBtn = el.querySelector('#gw-reconnect-btn');
    if (reconnectBtn) {
      reconnectBtn.addEventListener('click', () => {
        gateway.reconnect();
      });
    }
  }

  render();

  // Update clock every second
  setInterval(() => {
    const clockEl = el.querySelector('#header-clock');
    if (clockEl) clockEl.textContent = dublinTime();
  }, 1000);

  // Re-render on state changes
  store.on('gateway', render);
  store.on('agents', render);
  store.on('sessions', render);

  return el;
}

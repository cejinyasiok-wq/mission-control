import { h } from '../utils/dom.js';
import { store } from '../store/Store.js';
import { relativeTime } from '../utils/time.js';
import { bus } from '../utils/eventBus.js';
import { onAgentEvent, onChatEvent } from '../gateway/events.js';

const MAX_ITEMS = 100;

const typeIcons = {
  agent_start: '🚀',
  agent_end: '✅',
  agent_error: '❌',
  chat: '💬',
  dispatch: '📤',
  complete: '🎯',
  tool: '🔧',
  delivery: '📦',
  system: '⚙️',
};

export function ActivityFeed() {
  const el = h('div', { class: 'panel flex flex-col h-full' });

  function render() {
    const items = store.get('activity') || [];

    el.innerHTML = `
      <div class="panel-header">
        <span>Activity</span>
        <span class="text-xs font-normal font-mono">${items.length} events</span>
      </div>
      <div class="flex-1 overflow-y-auto" id="activity-list">
        ${items.length === 0 ? `
          <div class="flex items-center justify-center h-full text-text-muted text-xs p-4">
            ${store.get('gateway.status') === 'connected'
              ? 'Listening for events...'
              : 'Connect to Gateway for live activity'}
          </div>
        ` : items.slice(0, 50).map(item => `
          <div class="flex items-start gap-2 px-3 py-2 border-b border-border/50 text-xs hover:bg-elevated/30">
            <span class="flex-shrink-0 mt-0.5">${typeIcons[item.type] || '📋'}</span>
            <div class="flex-1 min-w-0">
              <div class="text-text/90 leading-relaxed">${escapeHtml(item.message)}</div>
              <div class="text-text-muted text-[0.6rem] mt-0.5">${relativeTime(item.ts)}</div>
            </div>
          </div>
        `).join('')}
      </div>
    `;
  }

  function addActivity(item) {
    const items = [item, ...(store.get('activity') || [])].slice(0, MAX_ITEMS);
    store.set('activity', items);
  }

  // Listen for local events
  bus.on('activity:add', addActivity);

  // Listen for Gateway agent events
  onAgentEvent((payload) => {
    const { stream, data, sessionKey } = payload;

    if (stream === 'lifecycle') {
      if (data.phase === 'start') {
        addActivity({
          type: 'agent_start',
          message: `Agent run started${sessionKey ? ` [${sessionKey}]` : ''}`,
          ts: payload.ts || Date.now(),
        });
      } else if (data.phase === 'end') {
        addActivity({
          type: 'agent_end',
          message: `Agent run completed${sessionKey ? ` [${sessionKey}]` : ''}`,
          ts: payload.ts || Date.now(),
        });
      } else if (data.phase === 'error') {
        addActivity({
          type: 'agent_error',
          message: `Agent error: ${data.error || 'unknown'}`,
          ts: payload.ts || Date.now(),
        });
      }
    } else if (stream === 'tool') {
      if (data.status === 'success' || data.status === 'error') {
        addActivity({
          type: 'tool',
          message: `Tool ${data.toolName}: ${data.status}`,
          ts: payload.ts || Date.now(),
        });
      }
    }
  });

  // Listen for chat events
  onChatEvent((payload) => {
    if (payload.state === 'final') {
      const preview = payload.message?.content?.[0]?.text?.slice(0, 80) || '';
      addActivity({
        type: 'chat',
        message: `Response${payload.sessionKey ? ` [${payload.sessionKey}]` : ''}: ${preview}...`,
        ts: Date.now(),
      });
    }
  });

  render();
  store.on('activity', render);
  store.on('gateway.status', render);

  return el;
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

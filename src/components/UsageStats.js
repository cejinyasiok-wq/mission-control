import { h } from '../utils/dom.js';
import { store } from '../store/Store.js';

export function UsageStats() {
  const el = h('div', { class: 'panel flex flex-col' });

  function render() {
    const usage = store.get('usage');
    const connected = store.get('gateway.status') === 'connected';

    el.innerHTML = `
      <div class="panel-header">
        <span>Usage</span>
      </div>
      <div class="p-3">
        ${!connected ? `
          <div class="text-xs text-text-muted text-center">Connect to Gateway for usage data</div>
        ` : !usage ? `
          <div class="text-xs text-text-muted text-center">Loading usage data...</div>
        ` : `
          <div class="grid grid-cols-2 gap-3">
            ${usage.totals ? `
              <div>
                <div class="text-[0.6rem] text-text-muted uppercase tracking-wider">Total Tokens</div>
                <div class="text-sm font-semibold font-mono">${formatNumber(usage.totals.totalTokens)}</div>
              </div>
              <div>
                <div class="text-[0.6rem] text-text-muted uppercase tracking-wider">Cost (30d)</div>
                <div class="text-sm font-semibold font-mono text-warning">$${(usage.totals.totalCost || 0).toFixed(2)}</div>
              </div>
              <div>
                <div class="text-[0.6rem] text-text-muted uppercase tracking-wider">Input</div>
                <div class="text-xs font-mono">${formatNumber(usage.totals.input)}</div>
              </div>
              <div>
                <div class="text-[0.6rem] text-text-muted uppercase tracking-wider">Output</div>
                <div class="text-xs font-mono">${formatNumber(usage.totals.output)}</div>
              </div>
            ` : `
              <div class="col-span-2 text-xs text-text-muted">No usage data available</div>
            `}
          </div>
          ${usage.byProvider?.length ? `
            <div class="mt-3 pt-3 border-t border-border">
              <div class="text-[0.6rem] text-text-muted uppercase tracking-wider mb-2">By Provider</div>
              ${usage.byProvider.map(p => `
                <div class="flex items-center justify-between text-xs mb-1">
                  <span>${escapeHtml(p.provider)}</span>
                  <span class="font-mono text-text-muted">$${(p.totals?.totalCost || 0).toFixed(2)}</span>
                </div>
              `).join('')}
            </div>
          ` : ''}
        `}
      </div>
    `;
  }

  render();
  store.on('usage', render);
  store.on('gateway.status', render);

  return el;
}

function formatNumber(n) {
  if (!n) return '0';
  if (n >= 1000000) return `${(n / 1000000).toFixed(1)}M`;
  if (n >= 1000) return `${(n / 1000).toFixed(1)}K`;
  return String(n);
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

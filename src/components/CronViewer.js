import { h } from '../utils/dom.js';
import { store } from '../store/Store.js';
import { relativeTime } from '../utils/time.js';

export function CronViewer() {
  const el = h('div', { class: 'panel flex flex-col' });

  function render() {
    const jobs = store.get('cronJobs') || [];
    const cronStatus = store.get('cronStatus');
    const connected = store.get('gateway.status') === 'connected';

    el.innerHTML = `
      <div class="panel-header">
        <span>Cron Jobs</span>
        <div class="flex items-center gap-2">
          ${cronStatus ? `
            <span class="status-dot ${cronStatus.enabled ? 'online' : 'offline'}"></span>
            <span class="text-xs font-normal">${jobs.length} jobs</span>
          ` : ''}
        </div>
      </div>
      <div class="overflow-y-auto max-h-[200px]">
        ${!connected ? `
          <div class="p-3 text-xs text-text-muted text-center">Connect to Gateway for cron data</div>
        ` : jobs.length === 0 ? `
          <div class="p-3 text-xs text-text-muted text-center">No cron jobs scheduled</div>
        ` : jobs.map(job => `
          <div class="flex items-center gap-2 px-3 py-2 border-b border-border/50 hover:bg-elevated/30">
            <span class="text-sm ${job.enabled ? '' : 'opacity-40'}">⏰</span>
            <div class="flex-1 min-w-0">
              <div class="text-xs font-medium truncate ${job.enabled ? '' : 'text-text-muted'}">${escapeHtml(job.label || job.id)}</div>
              <div class="flex items-center gap-2 text-[0.6rem] text-text-muted mt-0.5">
                <span class="font-mono">${escapeHtml(job.schedule)}</span>
                ${job.lastRunAt ? `<span>Last: ${relativeTime(job.lastRunAt)}</span>` : ''}
                ${job.runs != null ? `<span>${job.runs} runs</span>` : ''}
              </div>
            </div>
            <span class="badge text-[0.6rem] ${job.enabled ? 'bg-success/20 text-success' : 'bg-elevated text-text-muted'}">${job.enabled ? 'On' : 'Off'}</span>
          </div>
        `).join('')}
      </div>
    `;
  }

  render();
  store.on('cronJobs', render);
  store.on('cronStatus', render);
  store.on('gateway.status', render);

  return el;
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

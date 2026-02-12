import { h } from '../utils/dom.js';
import { store } from '../store/Store.js';
import { formatTimer } from '../utils/time.js';

export function FocusTimer() {
  const el = h('div', { class: 'panel' });
  let timerInterval = null;

  function render() {
    const focus = store.get('focus') || {};
    const projects = store.get('projects') || [];
    const isActive = focus.active;
    const activeProject = projects.find(p => p.id === focus.project);

    el.innerHTML = `
      <div class="panel-header">
        <span>Focus Timer</span>
        ${isActive ? `<span class="badge bg-success/20 text-success">Active</span>` : ''}
      </div>
      <div class="p-4 flex flex-col items-center gap-3">
        <div class="font-mono text-3xl font-bold tabular-nums ${isActive ? 'text-accent' : 'text-text-muted'}" id="focus-display">
          ${formatTimer(isActive ? Math.floor((Date.now() - focus.startedAt) / 1000) + (focus.elapsed || 0) : (focus.elapsed || 0))}
        </div>
        ${isActive && activeProject ? `
          <div class="text-xs text-text-muted">${activeProject.emoji} ${activeProject.name}</div>
        ` : ''}
        <div class="flex gap-2">
          ${!isActive ? `
            <select class="input text-xs py-1" id="focus-project" style="max-width:120px;">
              ${projects.map(p => `<option value="${p.id}" ${focus.project === p.id ? 'selected' : ''}>${p.emoji} ${p.name}</option>`).join('')}
            </select>
            <button class="btn btn-primary btn-sm" id="focus-start">Start</button>
          ` : `
            <button class="btn btn-ghost btn-sm" id="focus-stop">Stop</button>
          `}
        </div>
        <div class="flex gap-4 text-xs text-text-muted">
          <span>Today: ${Math.floor((focus.dailyMinutes || 0))}m</span>
          <span>Week: ${Math.floor((focus.weeklyMinutes || 0))}m</span>
        </div>
      </div>
    `;

    // Bind events
    const startBtn = el.querySelector('#focus-start');
    const stopBtn = el.querySelector('#focus-stop');

    startBtn?.addEventListener('click', () => {
      const project = el.querySelector('#focus-project')?.value;
      store.merge('focus', {
        active: true,
        project,
        startedAt: Date.now(),
      });
      startTicking();
    });

    stopBtn?.addEventListener('click', () => {
      const focus = store.get('focus');
      const elapsed = (focus.elapsed || 0) + Math.floor((Date.now() - focus.startedAt) / 1000);
      const addedMinutes = Math.floor((Date.now() - focus.startedAt) / 60000);

      // Check if we need to reset daily/weekly
      const today = new Date().toDateString();
      let dailyMinutes = focus.dailyMinutes || 0;
      let weeklyMinutes = focus.weeklyMinutes || 0;

      if (focus.lastDate !== today) {
        dailyMinutes = 0;
      }

      store.merge('focus', {
        active: false,
        startedAt: null,
        elapsed,
        dailyMinutes: dailyMinutes + addedMinutes,
        weeklyMinutes: weeklyMinutes + addedMinutes,
        lastDate: today,
      });
      clearInterval(timerInterval);
      render();
    });

    if (isActive) startTicking();
  }

  function startTicking() {
    clearInterval(timerInterval);
    timerInterval = setInterval(() => {
      const display = el.querySelector('#focus-display');
      const focus = store.get('focus');
      if (display && focus?.active) {
        const secs = Math.floor((Date.now() - focus.startedAt) / 1000) + (focus.elapsed || 0);
        display.textContent = formatTimer(secs);
      }
    }, 1000);
  }

  render();
  store.on('focus', render);

  return el;
}

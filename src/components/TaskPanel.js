import { h, uid, toast } from '../utils/dom.js';
import { store } from '../store/Store.js';
import { relativeTime } from '../utils/time.js';
import { api } from '../gateway/rpc.js';
import { triggerDelivery } from '../animations/stateTransitions.js';
import { bus } from '../utils/eventBus.js';

export function TaskPanel() {
  const el = h('div', { class: 'panel flex flex-col h-full' });

  function render() {
    const tasks = store.get('tasks') || [];
    const filter = store.get('ui.taskFilter') || 'all';
    const agents = store.get('agents') || [];
    const projects = store.get('projects') || [];

    const filtered = filter === 'all' ? tasks : tasks.filter(t => t.status === filter);
    const pending = tasks.filter(t => t.status === 'pending').length;
    const active = tasks.filter(t => t.status === 'dispatched' || t.status === 'in_progress').length;

    el.innerHTML = `
      <div class="panel-header">
        <span>Tasks</span>
        <span class="text-xs font-normal">${pending} pending · ${active} active</span>
      </div>

      <!-- Add task form -->
      <form id="task-form" class="p-3 border-b border-border flex gap-2">
        <input class="input flex-1" id="task-input" placeholder="New task..." autocomplete="off" />
        <select class="input w-auto" id="task-project" style="max-width:100px;">
          ${projects.map(p => `<option value="${p.id}">${p.emoji} ${p.name}</option>`).join('')}
        </select>
        <select class="input w-auto" id="task-priority" style="max-width:60px;">
          <option value="0">P0</option>
          <option value="1">P1</option>
          <option value="2" selected>P2</option>
          <option value="3">P3</option>
        </select>
        <button type="submit" class="btn btn-primary btn-sm">Add</button>
      </form>

      <!-- Filters -->
      <div class="flex gap-1 p-2 border-b border-border overflow-x-auto">
        ${['all', 'pending', 'dispatched', 'in_progress', 'completed'].map(f => `
          <button class="tab-btn ${filter === f ? 'active' : ''}" data-filter="${f}">
            ${f === 'all' ? 'All' : f === 'in_progress' ? 'Active' : f.charAt(0).toUpperCase() + f.slice(1)}
          </button>
        `).join('')}
      </div>

      <!-- Task list -->
      <div class="flex-1 overflow-y-auto p-2 flex flex-col gap-1" id="task-list">
        ${filtered.length === 0 ? `
          <div class="flex items-center justify-center h-full text-text-muted text-sm">
            ${filter === 'all' ? 'No tasks yet. Create one above.' : `No ${filter} tasks.`}
          </div>
        ` : filtered.map(t => taskItem(t, agents)).join('')}
      </div>
    `;

    // Bind form
    el.querySelector('#task-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const input = el.querySelector('#task-input');
      const title = input.value.trim();
      if (!title) return;

      const project = el.querySelector('#task-project').value;
      const priority = parseInt(el.querySelector('#task-priority').value);
      const priorityHours = [6, 24, 72, 168];

      const task = {
        id: uid(),
        title,
        project,
        priority,
        status: 'pending',
        assignedTo: null,
        created: Date.now(),
        due: Date.now() + priorityHours[priority] * 3600000,
        completed: null,
        dispatchedAt: null,
        gatewaySessionKey: null,
      };

      store.set('tasks', [...(store.get('tasks') || []), task]);
      input.value = '';
      toast('Task created', 'success');
    });

    // Bind filters
    el.querySelectorAll('[data-filter]').forEach(btn => {
      btn.addEventListener('click', () => {
        store.set('ui.taskFilter', btn.dataset.filter);
      });
    });

    // Bind task actions
    el.querySelectorAll('[data-action]').forEach(btn => {
      const action = btn.dataset.action;
      const taskId = btn.dataset.taskId;
      btn.addEventListener('click', () => handleTaskAction(action, taskId));
    });
  }

  function taskItem(task, agents) {
    const project = (store.get('projects') || []).find(p => p.id === task.project);
    const assignedAgent = agents.find(a => a.id === task.assignedTo);
    const overdue = task.due && task.due < Date.now() && task.status !== 'completed';

    return `
      <div class="flex items-stretch gap-2 p-2 rounded-lg hover:bg-elevated/50 group transition-colors ${task.status === 'completed' ? 'opacity-50' : ''}">
        <div class="priority-bar p${task.priority}"></div>
        <div class="flex-1 min-w-0">
          <div class="flex items-center gap-2">
            <span class="text-sm ${task.status === 'completed' ? 'line-through text-text-muted' : ''}">${escapeHtml(task.title)}</span>
          </div>
          <div class="flex items-center gap-2 mt-0.5 text-[0.65rem] text-text-muted">
            ${project ? `<span>${project.emoji} ${project.name}</span>` : ''}
            <span class="${overdue ? 'text-danger font-semibold' : ''}">${task.due ? relativeTime(task.due) : ''}</span>
            ${assignedAgent ? `<span class="text-accent">${assignedAgent.emoji} ${assignedAgent.name}</span>` : ''}
            ${task.status === 'dispatched' ? '<span class="text-warning">dispatched</span>' : ''}
            ${task.status === 'in_progress' ? '<span class="text-success">running</span>' : ''}
          </div>
        </div>
        <div class="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          ${task.status === 'pending' ? `
            <select class="input text-xs py-0.5 px-1" style="max-width:80px;" data-action="assign" data-task-id="${task.id}" title="Assign to agent">
              <option value="">Assign...</option>
              ${agents.filter(a => !a.isCEO).map(a => `<option value="${a.id}" ${task.assignedTo === a.id ? 'selected' : ''}>${a.emoji} ${a.name}</option>`).join('')}
            </select>
            <button class="btn btn-sm btn-primary" data-action="dispatch" data-task-id="${task.id}" title="Dispatch to agent">▶</button>
          ` : ''}
          ${task.status === 'in_progress' || task.status === 'dispatched' ? `
            <button class="btn btn-sm btn-ghost" data-action="complete" data-task-id="${task.id}" title="Mark complete">✓</button>
          ` : ''}
          ${task.status !== 'completed' ? `
            <button class="btn btn-sm btn-danger" data-action="delete" data-task-id="${task.id}" title="Delete">×</button>
          ` : ''}
        </div>
      </div>
    `;
  }

  async function handleTaskAction(action, taskId) {
    const tasks = [...(store.get('tasks') || [])];
    const idx = tasks.findIndex(t => t.id === taskId);
    if (idx === -1) return;
    const task = { ...tasks[idx] };

    if (action === 'assign') {
      const select = el.querySelector(`[data-action="assign"][data-task-id="${taskId}"]`);
      task.assignedTo = select?.value || null;
      tasks[idx] = task;
      store.set('tasks', tasks);
      return;
    }

    if (action === 'dispatch') {
      if (!task.assignedTo) {
        toast('Assign an agent first', 'warning');
        return;
      }
      const agent = (store.get('agents') || []).find(a => a.id === task.assignedTo);
      if (!agent) return;

      const sessionKey = `agent:${agent.gatewayId || agent.id}:main`;
      const idempotencyKey = `mc_${task.id}_${Date.now()}`;

      task.status = 'dispatched';
      task.dispatchedAt = Date.now();
      task.gatewaySessionKey = sessionKey;
      tasks[idx] = task;
      store.set('tasks', tasks);

      try {
        await api.chatSend(sessionKey, task.title, idempotencyKey);
        task.status = 'in_progress';
        tasks[idx] = task;
        store.set('tasks', tasks);
        toast(`Dispatched to ${agent.name}`, 'success');
        bus.emit('activity:add', {
          type: 'dispatch',
          message: `Task "${task.title}" dispatched to ${agent.name}`,
          ts: Date.now(),
        });
      } catch (e) {
        toast(`Dispatch failed: ${e.message}`, 'error');
        task.status = 'pending';
        task.dispatchedAt = null;
        tasks[idx] = task;
        store.set('tasks', tasks);
      }
      return;
    }

    if (action === 'complete') {
      task.status = 'completed';
      task.completed = Date.now();
      tasks[idx] = task;
      store.set('tasks', tasks);
      toast('Task completed', 'success');

      if (task.assignedTo) {
        triggerDelivery(task.assignedTo, task.title);
        bus.emit('activity:add', {
          type: 'complete',
          message: `${task.assignedTo} completed "${task.title}"`,
          ts: Date.now(),
        });
      }
      return;
    }

    if (action === 'delete') {
      tasks.splice(idx, 1);
      store.set('tasks', tasks);
      return;
    }
  }

  render();
  store.on('tasks', render);
  store.on('ui.taskFilter', render);
  store.on('agents', render);

  return el;
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

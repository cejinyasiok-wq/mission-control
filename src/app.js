/**
 * Root application controller.
 * Manages layout, data polling, and Gateway integration.
 */
import { h, render, toast } from './utils/dom.js';
import { store } from './store/Store.js';
import { gateway } from './gateway/client.js';
import { api } from './gateway/rpc.js';
import { onAgentEvent, onTickEvent } from './gateway/events.js';
import { deriveAgentState } from './animations/stateTransitions.js';
import { bus } from './utils/eventBus.js';

import { Header } from './components/Header.js';
import { OfficeView } from './components/OfficeView.js';
import { TaskPanel } from './components/TaskPanel.js';
import { FocusTimer } from './components/FocusTimer.js';
import { ActivityFeed } from './components/ActivityFeed.js';
import { ChannelStatus } from './components/ChannelStatus.js';
import { SkillsDashboard } from './components/SkillsDashboard.js';
import { SessionMonitor } from './components/SessionMonitor.js';
import { CronViewer } from './components/CronViewer.js';
import { UsageStats } from './components/UsageStats.js';

// Register modal listener (side-effect import)
import './components/AddAgentModal.js';

let pollTimer = null;
const POLL_INTERVAL = 15000; // 15s

export function initApp() {
  const app = document.getElementById('app');
  if (!app) return;

  // --- Layout ---
  const header = Header();

  // Mobile tab nav
  const mobileNav = h('div', {
    class: 'md:hidden flex gap-1 p-2 bg-panel border-b border-border overflow-x-auto',
  });
  updateMobileNav(mobileNav);

  // Main grid
  const mainGrid = h('div', {
    class: 'flex-1 grid grid-cols-1 md:grid-cols-12 gap-3 p-3 overflow-hidden',
    style: { minHeight: '0' },
  });

  // Left column: Office + Tasks
  const leftCol = h('div', { class: 'md:col-span-5 flex flex-col gap-3 overflow-y-auto min-h-0' });
  leftCol.appendChild(OfficeView());
  leftCol.appendChild(TaskPanel());

  // Middle column: Focus + Channels + Skills + Sessions
  const midCol = h('div', { class: 'md:col-span-3 flex flex-col gap-3 overflow-y-auto min-h-0' });
  midCol.appendChild(FocusTimer());
  midCol.appendChild(ChannelStatus());
  midCol.appendChild(SkillsDashboard());
  midCol.appendChild(SessionMonitor());
  midCol.appendChild(CronViewer());
  midCol.appendChild(UsageStats());

  // Right column: Activity feed
  const rightCol = h('div', { class: 'md:col-span-4 flex flex-col gap-3 min-h-0' });
  rightCol.appendChild(ActivityFeed());

  mainGrid.appendChild(leftCol);
  mainGrid.appendChild(midCol);
  mainGrid.appendChild(rightCol);

  // Assemble
  const layout = h('div', { class: 'flex flex-col h-screen' });
  layout.appendChild(header);
  layout.appendChild(mobileNav);
  layout.appendChild(mainGrid);

  render(app, layout);

  // --- Gateway Connection ---
  gateway.onStateChange((state) => {
    store.set('gateway.status', state);

    if (state === 'connected') {
      toast('Gateway connected', 'success', 2000);
      fetchAllData();
      startPolling();
    } else if (state === 'disconnected') {
      stopPolling();
    }
  });

  gateway.connect();

  // --- Keyboard Shortcuts ---
  document.addEventListener('keydown', (e) => {
    // Don't trigger in inputs
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'SELECT') return;

    if (e.key === 'n' || e.key === 'N') {
      const input = document.querySelector('#task-input');
      if (input) { input.focus(); e.preventDefault(); }
    }
    if (e.key === 'f' || e.key === 'F') {
      const focus = store.get('focus');
      if (focus?.active) {
        document.querySelector('#focus-stop')?.click();
      } else {
        document.querySelector('#focus-start')?.click();
      }
      e.preventDefault();
    }
    if (e.key === 'Escape') {
      document.getElementById('modal-root')?.replaceChildren();
    }
  });

  // --- Agent Events → State Updates ---
  onAgentEvent((payload) => {
    if (payload.stream === 'lifecycle') {
      refreshAgentStates();
    }
  });

  onTickEvent(() => {
    refreshAgentStates();
  });

  // Delivery completion → refresh
  bus.on('delivery:complete', () => {
    refreshAgentStates();
  });
}

// --- Data Fetching ---

async function fetchAllData() {
  await Promise.allSettled([
    fetchAgents(),
    fetchSessions(),
    fetchChannels(),
    fetchSkills(),
    fetchCron(),
    fetchUsage(),
  ]);
}

async function fetchAgents() {
  try {
    const data = await api.agentsList();
    if (data?.agents) {
      mergeGatewayAgents(data.agents);
    }
  } catch { /* offline fallback */ }
}

async function fetchSessions() {
  try {
    const data = await api.sessionsList({ limit: 50, activeMinutes: 60, includeLastMessage: true });
    if (data?.sessions) {
      store.set('sessions', data.sessions);
      refreshAgentStates();
    }
  } catch { /* offline */ }
}

async function fetchChannels() {
  try {
    const data = await api.channelsStatus();
    if (data) {
      const channels = [];
      // Flatten channelAccounts into a simple list
      if (data.channelAccounts) {
        for (const [channelId, accounts] of Object.entries(data.channelAccounts)) {
          for (const account of accounts) {
            channels.push({
              id: channelId,
              name: data.channelLabels?.[channelId] || channelId,
              accountId: account.accountId !== 'default' ? account.accountId : null,
              connected: account.connected ?? false,
              configured: account.configured ?? false,
              enabled: account.enabled ?? false,
              lastInboundAt: account.lastInboundAt,
              lastOutboundAt: account.lastOutboundAt,
            });
          }
        }
      }
      store.set('channels', channels);
    }
  } catch { /* offline */ }
}

async function fetchSkills() {
  try {
    const data = await api.skillsStatus();
    if (data?.report?.installed) {
      store.set('skills', data.report.installed);
    }
  } catch { /* offline */ }
}

async function fetchCron() {
  try {
    const [jobs, status] = await Promise.allSettled([
      api.cronList(true),
      api.cronStatus(),
    ]);
    if (jobs.status === 'fulfilled' && jobs.value?.jobs) {
      store.set('cronJobs', jobs.value.jobs);
    }
    if (status.status === 'fulfilled') {
      store.set('cronStatus', status.value);
    }
  } catch { /* offline */ }
}

async function fetchUsage() {
  try {
    const data = await api.usageCost(30);
    if (data) {
      store.set('usage', data);
    }
  } catch { /* offline */ }
}

/**
 * Merge Gateway agent configs with local agent definitions.
 */
function mergeGatewayAgents(gatewayAgents) {
  const agents = [...store.get('agents')];
  const sessions = store.get('sessions') || [];

  for (const agent of agents) {
    const gwAgent = gatewayAgents.find(g => g.id === agent.gatewayId);
    if (gwAgent) {
      agent.online = true;
      agent.status = deriveAgentState(agent, sessions);
    }
  }

  // Add any Gateway agents not in our list
  for (const gw of gatewayAgents) {
    if (!agents.find(a => a.gatewayId === gw.id)) {
      agents.push({
        id: `gw_${gw.id}`,
        name: gw.name || gw.id,
        role: 'Gateway Agent',
        emoji: '🤖',
        color: '#6b7280',
        isCEO: false,
        isCustom: false,
        deskPosition: agents.filter(a => !a.isCEO).length,
        gatewayId: gw.id,
        status: deriveAgentState({ gatewayId: gw.id, online: true }, sessions),
        online: true,
        currentTask: null,
        sessions: [],
        skills: [],
      });
    }
  }

  store.set('agents', agents);
}

function refreshAgentStates() {
  const agents = [...store.get('agents')];
  const sessions = store.get('sessions') || [];

  for (const agent of agents) {
    if (agent.status !== 'delivering') { // Don't interrupt delivery animation
      agent.status = deriveAgentState(agent, sessions);
    }
  }

  store.set('agents', agents);
}

function startPolling() {
  stopPolling();
  pollTimer = setInterval(() => {
    if (gateway.isConnected()) {
      fetchSessions();
      fetchChannels();
    }
  }, POLL_INTERVAL);
}

function stopPolling() {
  clearInterval(pollTimer);
}

function updateMobileNav(nav) {
  const tabs = [
    { id: 'office', label: 'Office', icon: '🏢' },
    { id: 'tasks', label: 'Tasks', icon: '📋' },
    { id: 'channels', label: 'Channels', icon: '📡' },
    { id: 'activity', label: 'Activity', icon: '📊' },
  ];

  nav.innerHTML = tabs.map(t => `
    <button class="tab-btn ${store.get('ui.mobilePanel') === t.id ? 'active' : ''}" data-mobile-tab="${t.id}">
      ${t.icon} ${t.label}
    </button>
  `).join('');

  nav.querySelectorAll('[data-mobile-tab]').forEach(btn => {
    btn.addEventListener('click', () => {
      store.set('ui.mobilePanel', btn.dataset.mobileTab);
      updateMobileNav(nav);
    });
  });
}

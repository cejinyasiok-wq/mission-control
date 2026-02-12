import { loadState } from '../utils/storage.js';
import { defaultAgents } from '../data/defaultAgents.js';
import { defaultProjects } from '../data/defaultProjects.js';

export function getInitialState() {
  const saved = loadState();

  return {
    // Gateway connection
    gateway: {
      status: 'disconnected', // connected | connecting | reconnecting | disconnected
      lastHealthAt: null,
      version: null,
      uptime: null,
    },

    // Agents (merged from Gateway + defaults)
    agents: defaultAgents.map(a => ({
      ...a,
      status: 'sleeping',
      online: false,
      currentTask: null,
      sessions: [],
      skills: [],
    })),
    customAgents: saved.customAgents || [],

    // Tasks (local + dispatchable)
    tasks: saved.tasks || [],

    // Projects
    projects: defaultProjects,

    // Focus timer
    focus: saved.focus || {
      active: false,
      project: null,
      startedAt: null,
      elapsed: 0,
      dailyMinutes: 0,
      weeklyMinutes: 0,
      lastDate: null,
    },

    // Gateway live data
    channels: [],
    sessions: [],
    skills: [],
    cronJobs: [],
    cronStatus: null,
    usage: null,
    logs: [],
    logCursor: null,

    // Activity feed (real events from Gateway)
    activity: [],

    // UI state
    ui: saved.ui || {
      activeTab: 'office', // office | tasks | channels | skills | sessions | cron
      taskFilter: 'all',   // all | pending | dispatched | in_progress | completed
      mobilePanel: 'office',
    },
  };
}

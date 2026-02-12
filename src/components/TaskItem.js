// TaskItem rendering is inlined in TaskPanel.js for performance
// This module provides shared task utilities

/**
 * Get priority label and color.
 */
export function priorityInfo(priority) {
  const map = {
    0: { label: 'P0 Critical', color: 'var(--color-p0)', hours: 6 },
    1: { label: 'P1 High', color: 'var(--color-p1)', hours: 24 },
    2: { label: 'P2 Medium', color: 'var(--color-p2)', hours: 72 },
    3: { label: 'P3 Low', color: 'var(--color-p3)', hours: 168 },
  };
  return map[priority] || map[2];
}

/**
 * Get task status display info.
 */
export function statusInfo(status) {
  const map = {
    pending: { label: 'Pending', color: 'var(--color-text-muted)' },
    dispatched: { label: 'Dispatched', color: 'var(--color-warning)' },
    in_progress: { label: 'In Progress', color: 'var(--color-accent)' },
    completed: { label: 'Completed', color: 'var(--color-success)' },
  };
  return map[status] || map.pending;
}

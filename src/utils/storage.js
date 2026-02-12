const STORAGE_KEY = 'mc_state_v2';

export function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export function saveState(partial) {
  try {
    const existing = loadState();
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...existing, ...partial }));
  } catch { /* quota exceeded */ }
}

export function clearState() {
  localStorage.removeItem(STORAGE_KEY);
}

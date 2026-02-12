/**
 * Minimal DOM helpers for component rendering.
 */

/**
 * Create an element with attributes and children.
 * @param {string} tag
 * @param {object} attrs - { class, id, onclick, innerHTML, dataset, style, ... }
 * @param {...(HTMLElement|string)} children
 * @returns {HTMLElement}
 */
export function h(tag, attrs = {}, ...children) {
  const el = document.createElement(tag);

  for (const [key, val] of Object.entries(attrs)) {
    if (key === 'class' || key === 'className') {
      if (val) el.className = val;
    } else if (key === 'dataset') {
      Object.assign(el.dataset, val);
    } else if (key === 'style' && typeof val === 'object') {
      Object.assign(el.style, val);
    } else if (key === 'innerHTML') {
      el.innerHTML = val;
    } else if (key.startsWith('on')) {
      el.addEventListener(key.slice(2).toLowerCase(), val);
    } else {
      el.setAttribute(key, val);
    }
  }

  for (const child of children) {
    if (child == null || child === false) continue;
    if (typeof child === 'string' || typeof child === 'number') {
      el.appendChild(document.createTextNode(String(child)));
    } else if (child instanceof HTMLElement) {
      el.appendChild(child);
    }
  }

  return el;
}

/**
 * Replace contents of a container with new elements.
 * @param {HTMLElement} container
 * @param {...HTMLElement} children
 */
export function render(container, ...children) {
  container.replaceChildren(...children.filter(Boolean));
}

/**
 * Query shorthand.
 */
export function $(selector, parent = document) {
  return parent.querySelector(selector);
}

export function $$(selector, parent = document) {
  return [...parent.querySelectorAll(selector)];
}

/**
 * Show toast notification.
 */
export function toast(message, type = 'info', duration = 3000) {
  const container = document.getElementById('toast-container');
  if (!container) return;

  const colors = {
    info: 'border-accent bg-accent/10 text-accent',
    success: 'border-success bg-success/10 text-success',
    error: 'border-danger bg-danger/10 text-danger',
    warning: 'border-warning bg-warning/10 text-warning',
  };

  const el = h('div', {
    class: `toast-enter panel border-l-4 ${colors[type] || colors.info} px-4 py-3 text-sm max-w-sm`,
  }, message);

  container.appendChild(el);

  setTimeout(() => {
    el.classList.remove('toast-enter');
    el.classList.add('toast-exit');
    el.addEventListener('animationend', () => el.remove());
  }, duration);
}

/**
 * Generate a unique ID.
 */
export function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
}

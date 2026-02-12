import { h } from '../utils/dom.js';
import { OfficeCEO } from './OfficeCEO.js';
import { OfficeFloor } from './OfficeFloor.js';

/**
 * Two-floor office container.
 */
export function OfficeView() {
  const el = h('div', { class: 'office-container' });

  // Floor 2: CEO Suite
  const ceoLabel = h('div', {
    class: 'px-3 py-1.5 text-[0.6rem] font-semibold uppercase tracking-widest text-text-muted border-b border-border',
  }, 'Floor 2 — CEO Suite');
  el.appendChild(ceoLabel);
  el.appendChild(OfficeCEO());

  // Stairs divider
  el.appendChild(h('div', { class: 'floor-divider' }));

  // Floor 1: Open Office
  const floorLabel = h('div', {
    class: 'px-3 py-1.5 text-[0.6rem] font-semibold uppercase tracking-widest text-text-muted border-b border-border',
  }, 'Floor 1 — Open Office');
  el.appendChild(floorLabel);
  el.appendChild(OfficeFloor());

  return el;
}

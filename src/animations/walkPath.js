/**
 * Calculate CSS walk paths for delivery animations.
 * Each agent walks from their desk to the CEO suite and back.
 */

export function getWalkPath(deskPosition, officeEl) {
  // Get positions from the DOM
  const ceoDesk = officeEl?.querySelector('[data-desk="ceo"]');
  const agentDesk = officeEl?.querySelector(`[data-desk="${deskPosition}"]`);

  if (!ceoDesk || !agentDesk) {
    // Fallback: estimate based on desk index
    const startX = 0;
    const startY = 0;
    return {
      start: `translate(${startX}px, ${startY}px)`,
      midX: `${startX}px`,
      midY: '-80px',
      end: 'translate(0px, -160px)',
    };
  }

  const agentRect = agentDesk.getBoundingClientRect();
  const ceoRect = ceoDesk.getBoundingClientRect();
  const officeRect = officeEl.getBoundingClientRect();

  const dx = ceoRect.left - agentRect.left;
  const dy = ceoRect.top - agentRect.top;

  return {
    start: 'translate(0px, 0px)',
    midX: `${dx / 2}px`,
    midY: `${dy / 2}px`,
    end: `translate(${dx}px, ${dy}px)`,
  };
}

/**
 * Apply walk CSS custom properties to an element.
 */
export function applyWalkVars(el, path) {
  el.style.setProperty('--walk-start', path.start);
  el.style.setProperty('--walk-mid-x', path.midX);
  el.style.setProperty('--walk-mid-y', path.midY);
  el.style.setProperty('--walk-end', path.end);
}

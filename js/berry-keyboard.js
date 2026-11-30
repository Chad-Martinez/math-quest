// Keep the active answer visible without changing the mathematical attempt.
export function keepBerryAnswerVisible(field, form, signal) {
  const viewport = window.visualViewport;
  let savedY = null;
  let adjustedY = null;
  let adjustedForResize = false;
  let focusHeight = 0;
  let smallestHeight = 0;
  let timer;
  let spacer;

  function restore() {
    clearTimeout(timer);
    if (savedY !== null && adjustedY !== null && Math.abs(window.scrollY - adjustedY) < 4) {
      window.scrollTo({ top: savedY, behavior: 'instant' });
    }
    spacer?.remove();
    spacer = null;
    savedY = adjustedY = null;
  }
  function reveal() {
    if (signal.aborted || document.activeElement !== field) return;
    const top = viewport?.offsetTop ?? 0;
    const bottom = top + (viewport?.height ?? document.documentElement.clientHeight);
    const input = field.getBoundingClientRect();
    const controls = form.getBoundingClientRect();
    const wantedBottom = controls.height <= bottom - top - 16 ? controls.bottom : input.bottom;
    const delta = wantedBottom > bottom - 12 ? wantedBottom - bottom + 12
      : input.top < top + 8 ? input.top - top - 8 : 0;
    if (!delta) return;
    if (savedY === null) savedY = window.scrollY;
    window.scrollBy({ top: delta, behavior: 'instant' });
    adjustedY = window.scrollY;
  }
  function handleResize() {
    if (!viewport || document.activeElement !== field) return;
    if (viewport.height < focusHeight - 80) {
      if (!spacer) {
        spacer = document.createElement('div');
        spacer.setAttribute('aria-hidden', 'true');
        field.closest('.grove-stage')?.append(spacer);
      }
      spacer.style.height = `${focusHeight - viewport.height}px`;
      // Keyboard animations can shrink the viewport in several steps. Recheck
      // only when it gets smaller, not for every scroll while the learner types.
      if (viewport.height < smallestHeight - 1) {
        smallestHeight = viewport.height;
        adjustedForResize = true;
        clearTimeout(timer);
        timer = setTimeout(reveal, 120);
      }
    } else if (adjustedForResize && viewport.height >= focusHeight - 40) {
      restore();
      adjustedForResize = false;
      smallestHeight = focusHeight;
    }
  }
  field.addEventListener('focus', () => {
    focusHeight = Math.max(viewport?.height ?? 0, document.documentElement.clientHeight);
    smallestHeight = focusHeight;
    adjustedForResize = false;
    clearTimeout(timer);
    if (viewport && viewport.height < focusHeight - 80) handleResize();
    else timer = setTimeout(reveal, 120);
  }, { signal });
  field.addEventListener('blur', () => { clearTimeout(timer); timer = setTimeout(restore, 150); }, { signal });
  viewport?.addEventListener('resize', handleResize, { signal });
  signal.addEventListener('abort', restore, { once: true });
}

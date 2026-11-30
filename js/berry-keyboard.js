// Keep the active answer visible without changing the mathematical attempt.
export function keepBerryAnswerVisible(field, form, signal) {
  const viewport = window.visualViewport;
  let savedY = null;
  let adjustedY = null;
  let adjustedForResize = false;
  let focusHeight = 0;
  let smallestHeight = 0;
  let timer;
  let followupTimer;
  let userNavigated = false;
  let spacer;
  const touchDevice = navigator.maxTouchPoints > 0;

  function ensureSpace(height) {
    if (!spacer) {
      spacer = document.createElement('div');
      spacer.setAttribute('aria-hidden', 'true');
      field.closest('.grove-stage')?.append(spacer);
    }
    spacer.style.height = `${height}px`;
  }

  function restore() {
    clearTimeout(timer);
    clearTimeout(followupTimer);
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
    // Touch keyboards can overlay content without reporting their bounds.
    // Place the input near the top once, leaving room for the keyboard below.
    const safeTop = top + Math.min(80, (bottom - top) * .2);
    const delta = touchDevice ? Math.max(0, input.top - safeTop)
      : wantedBottom > bottom - 12 ? wantedBottom - bottom + 12
        : input.top < top + 8 ? input.top - top - 8 : 0;
    if (!delta) return;
    if (savedY === null) savedY = window.scrollY;
    window.scrollBy({ top: delta, behavior: 'instant' });
    adjustedY = window.scrollY;
  }
  function handleResize() {
    if (!viewport || document.activeElement !== field) return;
    if (viewport.height < focusHeight - 80) {
      ensureSpace(touchDevice ? focusHeight : focusHeight - viewport.height);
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
    userNavigated = false;
    focusHeight = Math.max(viewport?.height ?? 0, document.documentElement.clientHeight);
    smallestHeight = focusHeight;
    adjustedForResize = false;
    clearTimeout(timer);
    if (touchDevice) ensureSpace(focusHeight);
    if (viewport && viewport.height < focusHeight - 80) handleResize();
    else timer = setTimeout(reveal, touchDevice ? 350 : 120);
    // iPadOS may finish its own keyboard pan after the initial adjustment.
    // Recheck once after that animation unless the learner navigated manually.
    clearTimeout(followupTimer);
    if (touchDevice) followupTimer = setTimeout(() => { if (!userNavigated) reveal(); }, 1000);
  }, { signal });
  field.addEventListener('blur', () => { clearTimeout(timer); clearTimeout(followupTimer); timer = setTimeout(restore, 150); }, { signal });
  for (const event of ['touchmove', 'wheel']) {
    window.addEventListener(event, () => { if (document.activeElement === field) userNavigated = true; }, { passive: true, signal });
  }
  viewport?.addEventListener('resize', handleResize, { signal });
  signal.addEventListener('abort', restore, { once: true });
}

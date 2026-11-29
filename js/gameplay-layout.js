// Shared presentation slots: scene-specific content and learning behavior stay with the caller.
export function gameplayLayout(el, characters) {
  const task = el('div', { className: 'grove-task gameplay-question' });
  const work = el('div', { className: 'grove-work-board gameplay-workspace' });
  const section = el('div', { className: 'grove-learning gameplay-v2' }, characters, task, work);
  return { section, task, work };
}

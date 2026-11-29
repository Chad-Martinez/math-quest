import { dragTo } from './drag.js';

export const groveArt = './assets/scene-04/';
export const welcomeArt = './assets/scene-01/';

export function berryImage(picture, color) {
  return picture(groveArt + `berry-${color}.png`, 'grove-berry-art');
}

export function berryUnits({ el, picture }, count, color, className = '') {
  return Array.from({ length: count }, () => el('span', {
    className: `grove-unit ${className}`, 'data-color': color, 'aria-hidden': 'true',
  }, berryImage(picture, color)));
}

export function createBerryModel({ question, step, current, change, el, button, picture, animate, moveDuration, signal }) {
  const { red, blue, total, target, missing } = question.values;
  const combine = step === 0;
  const model = el('div', { className: 'grove-model' });
  function group(label, key) {
    const grid = el('div', { className: 'grove-grid' });
    const section = el('section', { className: 'grove-group', 'aria-label': label, 'data-group': key },
      el('h3', {}, label), grid);
    model.append(section);
    return { section, grid };
  }
  const sources = combine ? [group('Red berries', 'red'), group('Blue berries', 'blue')]
    : [group('Extra berries', 'extras')];
  const basket = group(combine ? 'Together in the basket' : 'Fill the basket', 'basket');
  if (!combine) {
    const known = berryUnits({ el, picture }, red, 'red').concat(berryUnits({ el, picture }, blue, 'blue'));
    basket.grid.append(...known);
  }
  basket.section.classList.add('grove-illustrated-basket');
  basket.section.prepend(picture(groveArt + 'basket-empty.png', 'grove-model-basket-art', ''));
  const status = el('p', { className: 'grove-model-status', role: 'status' });
  const undo = button('Undo', () => move(current().at(-1)), 'chapter-secondary');
  const reset = button('Reset model', () => {
    change([]);
    place();
    model.querySelector('.grove-piece')?.focus();
  }, 'chapter-secondary');
  model.append(status, el('div', { className: 'chapter-actions grove-tool-actions' }, undo, reset));

  const buttons = Array.from({ length: combine ? total : 6 }, (_, index) => {
    const color = combine && index < red ? 'red' : 'blue';
    const control = button('', () => move(index), 'grove-piece');
    control.dataset.color = color;
    control.append(berryImage(picture, color));
    const source = sources[combine && index >= red ? 1 : 0];
    dragTo(control, () => current().includes(index) ? source.section : basket.section, () => move(index),
      () => !signal.aborted && model.isConnected, { signal });
    return control;
  });

  function place() {
    const moved = current();
    const fragments = sources.map(() => document.createDocumentFragment());
    const joined = document.createDocumentFragment();
    for (const [index, piece] of buttons.entries()) {
      const position = moved.indexOf(index);
      piece.setAttribute('aria-label', `${position >= 0 ? 'Put back' : 'Move'} ${combine ? piece.dataset.color + ' ' : 'extra '}berry ${combine && index >= red ? index - red + 1 : index + 1}`);
      if (position < 0) fragments[combine && index >= red ? 1 : 0].append(piece);
    }
    for (const index of moved) joined.append(buttons[index]);
    sources.forEach(({ grid }, index) => grid.replaceChildren(fragments[index]));
    if (combine) basket.grid.replaceChildren(joined);
    else {
      const known = berryUnits({ el, picture }, red, 'red').concat(berryUnits({ el, picture }, blue, 'blue'));
      basket.grid.replaceChildren(...known, joined);
    }
    undo.disabled = reset.disabled = moved.length === 0;
    status.textContent = combine ? (moved.length === 0 ? 'Tap or drag berries into the basket.'
      : 'Count the berries in the basket.')
      : moved.length > missing ? 'There are more berries than the target. Try taking one back.'
        : 'Move extra berries into the basket. Count how many you added.';
  }

  function move(index) {
    if (index === undefined || signal.aborted) return;
    const moved = current();
    const piece = buttons[index];
    const from = piece.getBoundingClientRect();
    const focused = document.activeElement === piece || document.activeElement === undo;
    change(moved.includes(index) ? moved.filter(id => id !== index) : [...moved, index]);
    place();
    if (focused) piece.focus({ preventScroll: true });
    const to = piece.getBoundingClientRect();
    animate(piece, [{ transform: `translate(${from.x - to.x}px,${from.y - to.y}px)` },
      { transform: 'translate(0,0)' }], { duration: moveDuration, easing: 'ease-out' });
  }

  place();
  return model;
}

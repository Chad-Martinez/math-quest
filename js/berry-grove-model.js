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

export function createBerryModel({ question, step, current, change, el, button, picture, animate, moveDuration, signal, readOnly = false }) {
  const { red, blue, total, target, missing } = question.values;
  const combine = step === 0;
  const model = el('div', { className: 'grove-model' });
  model.addEventListener('dragstart', event => event.preventDefault(), { signal });
  function group(label, key) {
    const grid = el('div', { className: 'grove-grid' });
    const section = el('section', { className: 'grove-group', 'aria-label': label, 'data-group': key },
      el('h3', {}, label), grid);
    model.append(section);
    return { section, grid };
  }
  const sources = combine ? [group('Red berries', 'red'), group('Blue berries', 'blue')]
    : [group('Extra berries', 'extras')];
  const basket = group('Altogether', 'basket');
  if (!combine) basket.section.append(el('div', { className: 'grove-added-key' },
    el('span', { className: 'grove-added-key-symbol', 'aria-hidden': 'true' }),
    el('span', {}, 'Berries we added')));
  const status = el('p', { className: 'grove-model-status', role: 'status' });
  const undo = button('Undo', () => move(current().at(-1)), 'chapter-secondary');
  const reset = button('Reset', () => {
    change([]);
    place();
    model.querySelector('.grove-piece')?.focus();
  }, 'chapter-secondary');
  function addIcon(control, path) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('aria-hidden', 'true');
    const shape = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    shape.setAttribute('d', path);
    shape.setAttribute('fill', 'none');
    shape.setAttribute('stroke', 'currentColor');
    shape.setAttribute('stroke-width', '2');
    shape.setAttribute('stroke-linecap', 'round');
    shape.setAttribute('stroke-linejoin', 'round');
    svg.append(shape);
    control.prepend(svg);
  }
  addIcon(undo, 'M9 14 4 9l5-5 M4 9h9a7 7 0 0 1 0 14');
  addIcon(reset, 'M4 4v6h6 M4.5 10A8 8 0 1 1 4 15');
  model.append(el('div', { className: 'grove-model-footer' }, status,
    el('div', { className: 'chapter-actions grove-tool-actions' }, undo, reset)));

  const buttons = Array.from({ length: combine ? total : 6 }, (_, index) => {
    const color = combine && index < red ? 'red' : 'blue';
    const control = button('', () => move(index), 'grove-piece');
    control.dataset.color = color;
    control.append(berryImage(picture, color));
    const source = sources[combine && index >= red ? 1 : 0];
    dragTo(control, () => current().includes(index) ? source.section : basket.section, () => move(index),
      () => !readOnly && !signal.aborted && model.isConnected, { signal });
    return control;
  });

  function place() {
    const moved = current();
    const sourcePieces = sources.map(() => []);
    const joined = [];
    for (const [index, piece] of buttons.entries()) {
      const position = moved.indexOf(index);
      piece.classList.toggle('grove-piece-added', !combine && position >= 0);
      piece.setAttribute('aria-label', `${position >= 0 ? 'Put back' : 'Move'} ${combine ? piece.dataset.color + ' ' : 'extra '}berry ${combine && index >= red ? index - red + 1 : index + 1}`);
      if (position < 0) sourcePieces[combine && index >= red ? 1 : 0].push(piece);
    }
    for (const index of moved) joined.push(buttons[index]);
    // Invisible spaces keep source rows stable without presenting empty counting slots.
    for (const index of moved) {
      const sourceIndex = combine && index >= red ? 1 : 0;
      sourcePieces[sourceIndex].push(el('span', { className: 'grove-piece-space', 'aria-hidden': 'true' }));
    }
    function grouped(grid, pieces) {
      const rows = [];
      for (let i = 0; i < pieces.length; i += 10) {
        rows.push(el('div', { className: 'grove-ten-group' }, ...pieces.slice(i, i + 10)));
      }
      grid.replaceChildren(...rows);
    }
    sources.forEach(({ grid }, index) => grouped(grid, sourcePieces[index]));
    const known = combine ? [] : berryUnits({ el, picture }, red, 'red').concat(berryUnits({ el, picture }, blue, 'blue'));
    grouped(basket.grid, [...known, ...joined]);
    undo.disabled = reset.disabled = moved.length === 0;
    status.textContent = combine ? (moved.length === total ? 'Now count all your berries!'
      : 'Tap or drag to move the berries together.')
      : moved.length > missing ? 'There are more berries than the target. Try taking one back.'
        : 'Add more berries. Count the ones with gold rings!';
  }

  function move(index) {
    if (readOnly || index === undefined || signal.aborted) return;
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

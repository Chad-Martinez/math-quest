import { berryAnimations, berryChallenge, berryDialogue, berryScene } from './berry-grove-content.js';
import { berryHelp, berryQuestion, fillBerryCopy, newBerryBeat } from './berry-grove-state.js';
import { berryImage, berryUnits, createBerryModel, groveArt, welcomeArt } from './berry-grove-model.js';
import { validateAnswer } from './engine.js';
import { buildModel } from './manipulatives.js';
import { sceneLifecycle } from './scene-lifecycle.js';
import { chapterSceneDialogue, chapterSceneHeader } from './chapter-scene-ui.js';
import { gameplayLayout } from './gameplay-layout.js';
import { keepBerryAnswerVisible } from './berry-keyboard.js';

const timing = Object.fromEntries(berryAnimations.sequences.map(({ trigger, durationMs }) => [trigger, durationMs]));
const beatById = Object.fromEntries(berryScene.beats.map(beat => [beat.id, beat]));
const numbers = /^\d{1,2}$/;
const collectionStagger = 150;

export function createBerryGrove(options) {
  const { question, attempt, readAttempt, update, onChangeBeat, onAnswer, onExit, onRestart,
    playCollection, stopCount, practice, home, grownUps, openMap, leavePractice, movementBreak,
    drawing, answerField, dialog, listen, stopSpeech, el, button, picture } = options;
  const { values } = question;
  const { phase, line } = attempt.berry;
  const beat = beatById[phase];
  const learning = phase === 'combine' || phase === 'missing';
  const verified = learning && line === 1;
  const copy = (template, data = values) => fillBerryCopy(template, data);
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const stage = el('section', { className: 'grove-stage', 'data-beat': phase, 'data-line': line, 'aria-labelledby': 'grove-title' });
  for (const [orientation, layout] of Object.entries(berryScene.layout)) {
    for (const actor of ['trex', 'brachio']) {
      const { footAnchor: [x, y], widthFraction } = layout[actor];
      stage.style.setProperty(`--${orientation}-${actor}-x`, `${x * 100}%`);
      stage.style.setProperty(`--${orientation}-${actor}-y`, `${y * 100}%`);
      stage.style.setProperty(`--${orientation}-${actor}-width`, `${widthFraction * 100}vw`);
    }
  }
  const lifecycle = sceneLifecycle(stage, stopSpeech, () => {
    for (const animation of stage.getAnimations({ subtree: true })) animation.cancel();
  });
  const { signal } = lifecycle;
  motion.addEventListener('change', () => {
    if (motion.matches) for (const animation of stage.getAnimations({ subtree: true })) animation.finish();
  }, { signal });
  function animate(node, keyframes, settings) {
    if (!motion.matches && !signal.aborted) return node.animate(keyframes, settings);
    return null;
  }
  function action(label, handler, style = '') {
    const control = el('button', { type: 'button', className: style }, label);
    control.addEventListener('click', handler, { signal });
    return control;
  }
  const primary = (label, handler) => action(label, handler, `welcome-primary grove-primary${label === 'Continue' ? ' dialogue-continue' : ''}`);
  function markSupport(type) {
    if (readAttempt().solved) return;
    const current = readAttempt().berry;
    update({ assisted: true, berry: { ...current, help: berryHelp([...current.help, type]) } });
  }
  function changeBeat(next, nextLine = 0, collect = false) {
    if (signal.aborted) return;
    const current = readAttempt().berry;
    const nextBeat = next === phase ? current : { ...newBerryBeat(next), help: current.help };
    stopSpeech();
    onChangeBeat({ ...nextBeat, phase: next, line: nextLine }, collect);
  }

  stage.append(chapterSceneHeader({ el, picture, action, title: berryScene.title, titleId: 'grove-title', art: welcomeArt,
    progress: `${practice ? 'Practice · ' : ''}Stop 1 of ${stopCount}`, practice, home, grownUps, openMap, leavePractice }));

  const dialogueId = verified ? berryChallenge.steps[phase === 'combine' ? 0 : 1].correctDialogue
    : phase === 'success' ? beat.dialogueIds[line + 1] : beat.dialogueIds[line];
  const speech = berryDialogue.lines[dialogueId];
  const text = copy(speech.text, { ...values, berryWord: values.total === 1 ? 'berry' : 'berries' });
  function bubble() {
    const isQuestion = phase === 'missing' && !verified;
    return chapterSceneDialogue({ el, listen, speaker: speech.speaker, text, isQuestion, focus: !learning || isQuestion });
  }

  if (learning) {
    renderLearning();
    return lifecycle;
  }

  const landscape = picture(groveArt + 'grove-landscape.webp', 'grove-landscape');
  stage.prepend(el('picture', { className: 'grove-background' },
    el('source', { media: '(orientation: portrait)', srcset: groveArt + 'grove-portrait.webp' }), landscape));
  const trex = picture(welcomeArt + `trex-${phase === 'success' ? 'celebrate' : 'greeting'}.png`, 'grove-trex', 'T-Rex');
  const reaching = phase === 'success' && line === 0 && playCollection;
  const greeting = phase === 'arrival' && line === 0;
  const brachioPose = reaching ? beat.brachioPose : phase === 'success' ? 'brachio-happy'
    : greeting && !motion.matches ? 'brachio-neutral' : beat.brachioPose;
  const brachio = picture(groveArt + brachioPose + '.png', 'grove-brachio', 'Brachiosaurus');
  brachio.dataset.pose = brachioPose;
  const actors = el('div', { className: 'grove-actors' }, trex, brachio);
  stage.append(actors, bubble());
  if (phase === 'clue') stage.append(picture(groveArt + 'trail-sign.png', 'grove-trail-sign', 'Footprints point down the trail'));

  if (phase === 'success') renderSuccess(trex, brachio, reaching);

  const last = phase === 'success' ? beat.dialogueIds.length - 2 : beat.dialogueIds.length - 1;
  const label = phase === 'arrival' && line === last ? beat.primaryAction
    : phase === 'clue' && line === last ? beat.primaryAction : 'Continue';
  let leaving = false;
  stage.append(el('div', { className: 'grove-narrative-action' }, stage.querySelector('.grove-bubble-zone .chapter-listen'), primary(label, () => {
    if (leaving || signal.aborted) return;
    if (line < last) return changeBeat(phase, line + 1);
    if (phase === 'arrival') return changeBeat('intro');
    if (phase === 'intro') return changeBeat('combine');
    if (phase === 'success') return changeBeat('clue');
    leaving = true;
    stopSpeech();
    onExit(motion.matches ? 0 : timing['follow trail']);
  })));
  if (greeting) {
    const walk = Array.from({ length: 4 }, (_, index) =>
      picture(welcomeArt + `trex-walk-${index + 1}.png`, 'grove-trex grove-walk'));
    // Preload approved frames before the short one-shot entry. Opacity selects one frame at a time.
    actors.prepend(...walk);
    if (!motion.matches) {
      const duration = timing.arrival;
      animate(trex, [{ opacity: 0 }, { opacity: 0 }], { duration });
      walk.forEach((frame, index) => {
        const keys = Array.from({ length: 12 }, (_, step) =>
          ({ opacity: step % 4 === index ? 1 : 0, offset: step / 12, easing: 'step-end' }));
        animate(frame, [{ translate: '-170% 0' }, { translate: '0 0' }], { duration });
        animate(frame, keys.concat({ opacity: 0, offset: 1 }), { duration });
      });
      const greet = animate(brachio, [{ opacity: 1 }, { opacity: 1 }], { duration: timing['arrival greeting'] });
      greet?.addEventListener('finish', () => {
        brachio.src = groveArt + beat.brachioPose + '.png';
        brachio.dataset.pose = beat.brachioPose;
      }, { signal });
    }
  }
  if (phase === 'clue') animate(brachio, [{ translate: '-1% 0' }, { translate: '0 0' }], { duration: timing.clue, easing: 'ease-out' });
  return lifecycle;

  function renderLearning() {
    const step = phase === 'combine' ? 0 : 1;
    const trex = picture(welcomeArt + (verified ? 'trex-celebrate.png' : 'trex-walk-1.png'), 'gameplay-trex', 'T-Rex');
    if (verified) animate(trex, [{ translate: '0 0' }, { translate: '0 -3%' }, { translate: '0 0' }], { duration: 550, easing: 'ease-out' });
    const characters = el('aside', { className: 'gameplay-characters', 'aria-label': 'Dinosaur friends' },
      picture(groveArt + 'brachio-neutral.png', 'gameplay-brachio', 'Brachiosaurus'), trex);
    const narrationControls = [];
    function gameplayListen(content, settings) {
      const control = listen(content, settings);
      const button = control.querySelector('button');
      narrationControls.push(button);
      const observer = new MutationObserver(() => {
        const speaking = narrationControls.some(item => item.getAttribute('aria-label') === 'Stop');
        trex.src = welcomeArt + (verified ? 'trex-celebrate.png' : speaking ? 'trex-greeting.png' : 'trex-walk-1.png');
      });
      observer.observe(button, { attributes: true, attributeFilter: ['aria-label'] });
      signal.addEventListener('abort', () => observer.disconnect(), { once: true });
      return control;
    }
    const { section, task, work } = gameplayLayout(el, characters);
    task.classList.add('berry-question-panel');
    stage.append(section);
    const prompt = el('h2', { id: 'chapter-question', tabindex: '-1', ...(!verified ? { 'data-focus-beat': '' } : {}) }, question.prompts[step]);
    const equationText = verified ? question.equations[step] : question.blanks[step];
    const equation = el('p', { className: 'grove-equation', 'aria-label': `${verified ? 'Verified equation' : 'Equation with a blank'}: ${equationText.replace('□', 'blank')}` }, equationText);
    const context = step === 0 ? `We have ${values.red} red berries and ${values.blue} blue berries.`
      : `We have ${values.total} berries. We need ${values.target}.`;
    const equations = step === 1 ? el('div', { className: 'grove-equation-stack' }, equation,
      el('p', { className: 'grove-previous-equation' }, question.equations[0])) : equation;
    task.append(el('p', { className: 'chapter-kicker' }, `Step ${step + 1} of 2`), prompt, equations);
    const wholeStory = action('Whole story', () => {
      const content = el('div', {}, el('p', {}, question.story), gameplayListen(question.story, { label: 'Listen to the story' }));
      dialog('Whole story', content, wholeStory);
    }, 'chapter-secondary');
    if (verified) wholeStory.classList.add('grove-success-story');

    work.append(el('h3', { className: 'grove-workspace-heading' }, verified ? 'Great counting!' : step ? "Let's Add More!" : "Let's Count!"));

    if (verified) {
      prompt.setAttribute('data-focus-beat', '');
      equation.classList.add('grove-equation-success');
      equation.append(el('span', { className: 'grove-success-check', 'aria-hidden': 'true' }, '✓'));
      const [headline, reinforcement] = text.split('! ');
      work.append(el('div', { className: 'grove-intermediate-feedback', role: 'status' },
        el('p', { className: 'grove-success-headline' }, `${headline}!`), el('p', {}, reinforcement)));
      const duration = step ? timing['step2 correct'] : timing['step1 correct'];
      animate(equation, [{ transform: 'scale(1)' }, { transform: 'scale(1.06)' }, { transform: 'scale(1)' }], { duration });
      work.classList.add('grove-verified');
      const count = step ? values.missing : values.total;
      const complete = attempt.berry.moved.slice(0, count);
      const supply = step ? 6 : values.total;
      for (let id = 0; id < supply && complete.length < count; id++) {
        if (!complete.includes(id)) complete.push(id);
      }
      const model = createBerryModel({ ...options, step, signal, animate, readOnly: true, moveDuration: 0, current: () => complete, change() {} });
      model.querySelectorAll('button').forEach(control => { control.disabled = true; });
      model.querySelector('.grove-tool-actions').remove();
      model.querySelector('.grove-model-status').remove();
      work.append(model);
      section.append(el('div', { className: 'grove-response' }, el('div', { className: 'gameplay-actions grove-answer-actions' },
        el('div', { className: 'grove-assistance' }, gameplayListen(text, { label: 'Listen' }), wholeStory),
        primary(step ? 'Continue' : 'Let’s Find More!', () => step ? changeBeat('success', 0, true) : changeBeat('missing')))));
      return;
    }

    const panel = createBerryModel({ ...options, step, signal, animate, moveDuration: timing['combine tool'],
      current: () => readAttempt().berry.moved,
      change(moved) {
        markSupport('tools');
        update({ berry: { ...readAttempt().berry, moved } });
        showCorrective();
      },
    });
    const sketch = drawing({ initial: attempt.berry.sketch, onChange(data) {
      update({ berry: { ...readAttempt().berry, sketch: data } });
    } });
    const hint = el('p', { id: 'grove-hint', className: 'chapter-hint', role: 'status' });
    const feedbackTitle = el('p', { className: 'grove-corrective-title' });
    const feedbackDetail = el('p', { className: 'grove-corrective-detail' });
    const feedback = el('div', { id: 'chapter-feedback', className: 'grove-corrective', role: 'status', 'aria-atomic': 'true', hidden: true }, feedbackTitle, feedbackDetail);
    let validationMessage = '';
    function showCorrective() {
      const current = readAttempt();
      const moved = current.berry.moved.length;
      const overshot = step === 1 && moved > values.missing;
      let title = '', detail = '';
      if (overshot) {
        title = 'Oops! That’s too many berries.';
        detail = 'Try putting one back.';
      } else if (validationMessage) {
        detail = validationMessage;
      } else if (current.error) {
        title = berryDialogue.lines.tryAgain.text;
        if (panel.hidden) detail = 'You can use Math tools if you’d like.';
        else if (!step && moved === values.total || step && moved === values.missing) detail = 'Check the number you typed.';
        else if (step && moved) detail = 'Count the berries with gold rings.';
        else if (!moved) detail = 'You can use the berries to help.';
        else detail = 'Count the berries one more time.';
        if (current.berry.mistakes >= 2) detail = `Need a little hint? ${detail}`;
      }
      if (feedbackTitle.textContent !== title) feedbackTitle.textContent = title;
      if (feedbackDetail.textContent !== detail) feedbackDetail.textContent = detail;
      feedback.hidden = !title && !detail;
    }
    let selected = attempt.berry.view ?? (attempt.berry.numberLine ? 'line' : 'model');
    const numberLine = step ? buildModel({ kind: 'line', start: values.total, target: values.target, showJumps: true,
      initialPosition: values.total + (attempt.berry.jumps ?? 0) }, {
      onChange(position) {
        markSupport('tools');
        update({ berry: { ...readAttempt().berry, jumps: position - values.total } });
      },
    }) : null;
    const chooseLine = step ? action('Number line', () => select(numberLine.hidden ? 'line' : 'closed'), 'chapter-secondary') : null;
    // Preserve the current release choice to hide number-line entry points.
    if (chooseLine) chooseLine.hidden = true;
    function select(view) {
      selected = view;
      update({ berry: { ...readAttempt().berry, view, tools: view === 'model', numberLine: view === 'line' } });
      toolView(view);
    }
    function toolView(view) {
      panel.hidden = view !== 'model';
      sketch.hidden = view !== 'draw';
      if (numberLine) numberLine.hidden = view !== 'line';
      toggle.setAttribute('aria-expanded', String(view === 'model'));
      chooseLine?.setAttribute('aria-expanded', String(view === 'line'));
      draw.setAttribute('aria-pressed', String(view === 'draw'));
      showCorrective();
    }
    const toggle = action('Math tools', () => select(panel.hidden ? 'model' : 'closed'), 'chapter-secondary');
    const draw = action('Draw', () => select(sketch.hidden ? 'draw' : 'closed'), 'chapter-secondary');
    const hints = question.hints[step];
    const hintAction = action('', () => {
      const level = readAttempt().hints;
      if (level >= hints.length) return guided(hintAction);
      markSupport('hints');
      update({ hints: level + 1 });
      validationMessage = '';
      update({ error: '' });
      showCorrective();
      showHint();
    }, 'chapter-secondary');
    const hintIcon = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    hintIcon.setAttribute('viewBox', '0 0 24 24');
    hintIcon.setAttribute('aria-hidden', 'true');
    const bulb = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    bulb.setAttribute('d', 'M9 18h6M10 21h4M8.5 14.5C7 13.4 6 11.7 6 9.8a6 6 0 1 1 12 0c0 1.9-1 3.6-2.5 4.7-.7.5-.9 1.2-1 1.5h-5c-.1-.3-.3-1-1-1.5Z');
    bulb.setAttribute('fill', 'none');
    bulb.setAttribute('stroke', 'currentColor');
    bulb.setAttribute('stroke-width', '2');
    bulb.setAttribute('stroke-linecap', 'round');
    bulb.setAttribute('stroke-linejoin', 'round');
    hintIcon.append(bulb);
    const hintLabel = el('span', {}, 'Hint');
    hintAction.classList.add('grove-hint-action');
    hintAction.append(hintIcon, hintLabel);
    const breakButton = action('Take a break', () => movementBreak(breakButton), 'chapter-secondary');
    const help = action('Try with help', () => guided(help), 'chapter-secondary');
    function showHint() {
      const level = readAttempt().hints;
      hint.hidden = !level;
      if (level) hint.textContent = hints[level - 1];
      hintLabel.textContent = level === hints.length ? 'Example' : 'Hint';
      hintAction.setAttribute('aria-label', level === hints.length ? 'See a worked example' : level ? 'Another hint' : 'Hint');
    }
    help.hidden = attempt.berry.mistakes < 2;
    const restart = action('Restart stop', () => {
      const content = el('div', {}, el('p', {}, 'Start this stop again? Your current work on this stop will be reset.'));
      const modal = dialog('Restart stop?', content, restart);
      content.append(action('Restart stop', () => { modal.close(); onRestart(); }, 'chapter-secondary'));
    }, 'chapter-secondary');
    const secondary = el('details', { className: 'gameplay-more' }, el('summary', { title: 'Tools and story' }, el('span', { className: 'grove-visually-hidden' }, 'Tools and story')),
      el('div', { className: 'chapter-actions grove-tools' }, wholeStory, toggle, ...(chooseLine ? [chooseLine] : []), draw, breakButton, restart));
    work.append(secondary, feedback, panel, ...(numberLine ? [numberLine] : []), sketch);
    const { field } = answerField('Your answer');
    field.setAttribute('aria-label', 'Your answer');
    field.placeholder = 'Your answer';
    field.value = attempt.draft;
    field.addEventListener('input', () => {
      validationMessage = '';
      update({ draft: field.value, error: '' });
      showCorrective();
    }, { signal });
    const form = el('form', { className: 'chapter-answer-form grove-form' }, field,
      el('button', { className: 'welcome-primary grove-primary', type: 'submit' }, beat.primaryAction));
    form.addEventListener('submit', event => {
      event.preventDefault();
      field.blur();
      const value = field.value.trim();
      if (!numbers.test(value) || Number(value) > 20) {
        validationMessage = value ? 'Type a number to show your answer.' : 'How many do you think? Type your answer.';
        showCorrective();
        return;
      }
      validationMessage = '';
      if (onAnswer(question, value)) return;
      showCorrective();
      help.hidden = readAttempt().berry.mistakes < 2;
    }, { signal });
    const response = el('div', { className: 'grove-response' },
      el('div', { className: 'gameplay-actions grove-answer-actions' },
        el('div', { className: 'grove-assistance' }, gameplayListen(() => !feedback.hidden ? `${feedbackTitle.textContent} ${feedbackDetail.textContent}`.trim() : `${context} ${question.prompts[step]}${step && !panel.hidden ? ` ${panel.querySelector('.grove-model-status').textContent}` : ''}`, { label: 'Listen' }), hintAction), form), help, hint);
    section.append(response);
    keepBerryAnswerVisible(field, form, signal);
    toolView(selected);
    showHint();
    if (step === 0) animate(section, [{ opacity: .78 }, { opacity: 1 }], { duration: timing['intro complete'] });
  }

  function guided(trigger) {
    stopSpeech();
    const pane = el('div', { className: 'grove-guided' });
    const example = berryQuestion(berryChallenge.workedExample);
    const transfer = berryQuestion(berryChallenge.transfer);
    const modal = dialog('See a different example', pane, trigger);
    let step = 0;
    function exampleScreen(shown = false) {
      const final = step === 1;
      pane.replaceChildren(el('p', { className: 'chapter-kicker' }, 'Worked example'),
        el('p', {}, example.story), el('h3', {}, example.prompts[step]));
      if (!shown) {
        pane.append(action('Show how', () => {
          markSupport('worked-example');
          exampleScreen(true);
        }, 'chapter-secondary'));
      } else {
        const { red, blue, missing } = example.values;
        const units = berryUnits({ el, picture }, red, 'red').concat(berryUnits({ el, picture }, blue, 'blue'));
        if (final) units.push(...berryUnits({ el, picture }, missing, 'blue', 'grove-added'));
        pane.append(el('div', { className: 'grove-grid grove-example-pieces', role: 'img',
          'aria-label': final ? `${example.values.total} berries, then ${missing} added` : `${red} red and ${blue} blue berries together` }, ...units),
        el('p', { className: 'grove-equation' }, example.equations[step]),
        action(final ? 'Try a similar problem' : 'See the next step', () => {
          if (final) {
            markSupport('guided');
            step = 0;
            transferScreen();
          } else {
            step++;
            exampleScreen();
          }
        }, 'chapter-secondary'));
      }
      pane.querySelector('button').focus({ preventScroll: true });
    }
    function transferScreen() {
      const prompt = el('h3', { tabindex: '-1' }, transfer.prompts[step]);
      pane.replaceChildren(el('p', { className: 'chapter-kicker' }, `Try with help · Step ${step + 1} of 2`),
        el('p', {}, transfer.story));
      if (step === 1) pane.append(el('p', { className: 'chapter-known' }, transfer.equations[0]));
      const { field, label } = answerField('Transfer answer');
      const result = el('p', { role: 'status' });
      let moved = [];
      let hintIndex = 0;
      const hint = el('p', { className: 'chapter-hint', role: 'status' });
      const hintControl = action('Hint', () => {
        hint.textContent = transfer.hints[step][hintIndex++];
        hintControl.disabled = hintIndex === transfer.hints[step].length;
      }, 'chapter-secondary');
      const form = el('form', { className: 'chapter-answer-form' }, label, el('button', { type: 'submit' }, 'Check'));
      form.addEventListener('submit', event => {
        event.preventDefault();
        if (!validateAnswer({ answerType: 'number', answer: transfer.answers[step] }, field.value)) {
          result.textContent = transfer.mistakes[step][Number(field.value)] ?? transfer.defaultFeedback[step];
          return;
        }
        form.hidden = true;
        hintControl.disabled = true;
        result.textContent = transfer.equations[step];
        const advance = action(step ? 'Back to my problem' : 'Continue', () => {
          if (step) modal.close();
          else { step++; transferScreen(); }
        }, 'chapter-secondary');
        pane.append(advance);
        advance.focus({ preventScroll: true });
      }, { signal });
      const model = createBerryModel({ ...options, question: transfer, step, signal, animate,
        moveDuration: timing['combine tool'], current: () => moved, change: next => { moved = next; } });
      const tool = action('Math tools', () => {
        model.hidden = !model.hidden;
        tool.setAttribute('aria-expanded', String(!model.hidden));
      }, 'chapter-secondary');
      model.hidden = true;
      tool.setAttribute('aria-expanded', 'false');
      pane.append(prompt, el('p', { className: 'grove-equation' }, transfer.blanks[step]),
        el('div', { className: 'chapter-actions' }, hintControl, tool), hint, model, form, result);
      prompt.focus({ preventScroll: true });
    }
    exampleScreen();
  }

  function renderSuccess(trex, brachio, animateCollection) {
    const { red, blue, total, missing, target } = values;
    const berries = berryUnits({ el, picture }, red, 'red').concat(berryUnits({ el, picture }, blue, 'blue'));
    const additions = berryUnits({ el, picture }, missing, 'blue', 'grove-added');
    const label = el('p', { className: 'grove-count-label', role: 'status' },
      `${animateCollection && !motion.matches ? total : target} berries in the basket`);
    const basket = el('div', { className: 'grove-packed' }, picture(groveArt + 'basket-empty.png', 'grove-basket-art'),
      label, el('div', { className: 'grove-grid grove-collection-grid' }, ...berries, ...additions));
    const sign = el('figure', { className: 'grove-sign' }, picture(groveArt + 'equation-sign.png', 'grove-sign-art'),
      el('figcaption', {}, ...question.equations.map(equation => el('p', {}, equation))));
    stage.append(el('div', { className: 'grove-success-model' }, basket, sign));
    if (!animateCollection || motion.matches) return;

    trex.src = welcomeArt + 'trex-greeting.png';
    additions.forEach(berry => { berry.style.opacity = '0'; });
    let collected = 0;
    const frame = requestAnimationFrame(() => {
      if (!stage.isConnected || signal.aborted) return;
      if (motion.matches) {
        additions.forEach(berry => { berry.style.opacity = ''; });
        label.textContent = `${target} berries in the basket`;
        brachio.src = groveArt + 'brachio-happy.png';
        brachio.dataset.pose = 'brachio-happy';
        trex.src = welcomeArt + 'trex-celebrate.png';
        return;
      }
      animate(brachio, [{ translate: '0 0' }, { translate: '0 -2%' }, { translate: '0 0' }],
        { duration: timing['step2 correct'], easing: 'ease-out' });
      const mouth = brachio.getBoundingClientRect();
      for (const [index, berry] of additions.entries()) {
        berry.dataset.collecting = '';
        const slot = berry.getBoundingClientRect();
        const targetBox = basket.querySelector('.grove-basket-art').getBoundingClientRect();
        const basketX = targetBox.left + targetBox.width / 2 - (slot.left + slot.width / 2);
        const basketY = targetBox.top + targetBox.height * .4 - (slot.top + slot.height / 2);
        const x = mouth.left + mouth.width * .21 - (slot.left + slot.width / 2);
        const y = mouth.top + mouth.height * .14 - (slot.top + slot.height / 2);
        const move = animate(berry, [{ opacity: 1, transform: `translate(${x}px,${y}px) scale(.72)` },
          { opacity: 1, transform: `translate(${basketX}px,${basketY}px) scale(.55)` }],
        { duration: timing.collection, delay: timing['step2 correct'] + index * collectionStagger, easing: 'ease-in-out' });
        move?.addEventListener('finish', () => {
          berry.style.opacity = '';
          delete berry.dataset.collecting;
          collected++;
          label.textContent = `${total + collected} berries in the basket`;
          if (collected !== missing) return;
          brachio.src = groveArt + 'brachio-happy.png';
          brachio.dataset.pose = 'brachio-happy';
          trex.src = welcomeArt + 'trex-celebrate.png';
          animate(trex, [{ translate: '0 0' }, { translate: '0 -9%' }, { translate: '0 0' }],
            { duration: timing['collection complete'], easing: 'ease-out' });
        }, { signal });
      }
    });
    signal.addEventListener('abort', () => cancelAnimationFrame(frame), { once: true });
  }
}

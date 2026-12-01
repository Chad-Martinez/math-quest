import assert from 'node:assert/strict';
import { existsSync, mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { chapterKey, emptyAttempt } from '../js/chapter.js';
import { berryChallenge, berryDialogue, berryGuide } from '../js/berry-grove-content.js';

const { chromium, webkit } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'playwright');
const engine = process.env.CHAPTER_BROWSER === 'webkit' ? webkit : chromium;
const browser = await engine.launch({ executablePath: process.env.CHAPTER_BROWSER_PATH ||
  (engine === chromium && !existsSync(engine.executablePath()) && existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined) });
const base = process.env.CHAPTER_URL || 'http://127.0.0.1:8428/math-quest/';
const images = process.env.CHAPTER_SCREENSHOTS;
const ipad = { width: 1180, height: 820 };
const phone = { width: 390, height: 844 };
const errors = [];
const grove = page => page.locator('.grove-stage');
const button = (page, label) => page.getByRole('button', { name: label, exact: true });
const press = (page, label) => button(page, label).click();
const saved = page => page.evaluate(key => JSON.parse(localStorage.getItem(key)), chapterKey);
const digits = page => page.getByLabel('Your answer', { exact: true });
const question = (page, step) => page.getByRole('heading', { name: berryChallenge.steps[step].question, exact: true });

async function at(page, phase, line = 0) {
  await grove(page).and(page.locator(`[data-beat="${phase}"][data-line="${line}"]`)).waitFor();
  if (!['combine', 'missing'].includes(phase)) assert.equal(await page.locator('.grove-line').count(), 1);
}
async function check(page, answer) {
  await digits(page).fill(String(answer));
  await press(page, 'Check Answer');
}

async function setup(viewport = ipad, { motion = 'reduce', scene = 'map', variant = 0, seed = 2026, support, resume, touch = true, outcomes = [null, null, null, null, null] } = {}) {
  const context = await browser.newContext({ viewport, reducedMotion: motion, hasTouch: touch });
  await context.addInitScript(({ key, fixture }) => {
    if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(fixture));
    window.groveAudio = { read: [], cancellations: 0 };
    Object.defineProperty(window, 'SpeechSynthesisUtterance', { value: class {
      constructor(line) { this.text = line; }
    } });
    Object.defineProperty(window, 'speechSynthesis', { value: {
      getVoices: () => [], speak: say => { window.groveAudio.current = say; window.groveAudio.read.push(say.text); say.onstart?.(); },
      cancel: () => window.groveAudio.cancellations++,
    } });
  }, { key: chapterKey, fixture: { version: 1, autoBreak: true, runs: 0, badge: false, run: {
    scene, seed, berryVariant: variant, outcomes,
    attempt: { ...emptyAttempt(), ...support, ...(resume ? { berry: { phase: resume, line: 0 } } : {}) },
  } } });
  const page = await context.newPage();
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', event => { if (event.type() === 'error') errors.push(event.text()); });
  page.on('response', response => { if (response.status() >= 400) errors.push(response.url()); });
  await page.goto(base);
  await press(page, 'Continue Adventure');
  if (scene === 'map') {
    await press(page, "Let's Go!");
    await press(page, 'Visit Berry Grove');
  }
  return { page, context };
}

async function capture(page, name, animations = 'disabled') {
  await page.locator('#chapter img').evaluateAll(imgs => Promise.all(imgs.map(img => img.decode())));
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), name + ' has horizontal overflow');
  if (!images) return;
  mkdirSync(images, { recursive: true });
  await page.screenshot({ path: join(images, name + '.png'), fullPage: true, animations });
}

async function checkQuestionPanel(page, step) {
  const panel = page.locator('.berry-question-panel');
  assert.equal(await panel.locator('.chapter-kicker').textContent(), `Step ${step + 1} of 2`);
  assert.equal(await panel.locator('.berry-step-progress').count(), 0);
  const heading = await panel.locator('h2').boundingBox();
  const equation = await panel.locator('.grove-equation').boundingBox();
  assert.ok(heading.x + heading.width <= equation.x, 'landscape question and equation occupy separate columns');
  assert.ok(heading.y < equation.y + equation.height && equation.y < heading.y + heading.height,
    'landscape question and equation align vertically');
}

async function checkEquationAlignment(page) {
  const boxes = await page.locator('.grove-equation-stack > p').evaluateAll(items => items.map(item => {
    const r = item.getBoundingClientRect(); return { center: (r.left + r.right) / 2, top: r.top, bottom: r.bottom };
  }));
  assert.equal(boxes.length, 2);
  assert.ok(Math.abs(boxes[0].center - boxes[1].center) < 1);
  assert.ok(boxes[1].top > boxes[0].bottom);
}

async function checkControlBar(page) {
  const panels = await page.locator('.berry-question-panel, .grove-work-board, .grove-response').evaluateAll(items =>
    items.map(item => { const r = item.getBoundingClientRect(); return { left: r.left, right: r.right }; }));
  assert.equal(panels.length, 3);
  for (const panel of panels.slice(1)) {
    assert.ok(Math.abs(panel.left - panels[0].left) < 1 && Math.abs(panel.right - panels[0].right) < 1);
  }
  const listen = page.locator('.grove-response .chapter-listen button');
  const hint = page.locator('.grove-hint-action');
  const input = digits(page);
  const submit = button(page, 'Check Answer');
  const rects = await Promise.all([listen, hint, input, submit].map(item => item.boundingBox()));
  assert.equal(rects[0].width, rects[1].width);
  assert.equal(rects[0].height, 48);
  assert.equal(rects[1].height, 48);
  assert.equal(rects[2].height, 48);
  assert.equal(rects[3].height, 44); // The illustrated shadow adds four visible pixels.
  assert.ok(rects.every(rect => Math.abs(rect.y + rect.height / 2 - (rects[0].y + rects[0].height / 2)) <= 2));
  assert.equal(await input.getAttribute('placeholder'), 'Your answer');
  assert.equal(await page.locator('.grove-form label').count(), 0);
  assert.deepEqual(await listen.evaluate(node => [getComputedStyle(node).backgroundColor, getComputedStyle(node).borderColor]),
    await hint.evaluate(node => [getComputedStyle(node).backgroundColor, getComputedStyle(node).borderColor]));
}

async function greet(page, suffix, checkNarration = false) {
  await at(page, 'arrival');
  assert.equal(await page.locator('.grove-line').textContent(), berryDialogue.lines.arrival1.text);
  assert.equal(await page.locator('.grove-trex').evaluateAll(actors =>
    actors.filter(actor => Number(getComputedStyle(actor).opacity) > 0).length), 1);
  await capture(page, `01-arrival-${suffix}`);
  if (checkNarration) {
    await press(page, 'Listen');
    assert.deepEqual(await page.evaluate(() => window.groveAudio.read), [berryDialogue.lines.arrival1.text]);
  }
  await press(page, 'Continue');
  await at(page, 'arrival', 1);
  await press(page, 'Let’s Collect Berries!');
  await at(page, 'intro');
  assert.match(await page.locator('.grove-line').textContent(), /16 berries.*5 red berries and 7 blue berries/);
  await capture(page, `02-introduction-${suffix}`);
  await press(page, 'Continue');
  await at(page, 'intro', 1);
  await press(page, 'Continue');
  await at(page, 'combine');
}

async function trail(page, suffix) {
  await at(page, 'success');
  assert.equal(await page.locator('.grove-added').count(), 4);
  assert.equal(await page.locator('.grove-collection-grid .grove-unit').count(), 16);
  assert.deepEqual(await page.locator('.grove-sign figcaption p').allTextContents(), ['5 + 7 = 12', '12 + 4 = 16']);
  await capture(page, `05-success-${suffix}`);
  await press(page, 'Continue');
  await at(page, 'success', 1);
  await press(page, 'Continue');
  await at(page, 'clue');
  assert.match(await page.locator('.grove-line').textContent(), /Velociraptor/);
  assert.ok(await page.locator('.grove-bubble').evaluate(bubble => {
    const { left, right } = bubble.getBoundingClientRect();
    return left >= 0 && right <= innerWidth;
  }));
  await capture(page, `06-clue-${suffix}`);
  await press(page, 'Continue');
  await at(page, 'clue', 1);
  await button(page, 'Follow the Trail').evaluate(control => { control.click(); control.click(); });
  await page.getByRole('heading', { name: 'Dinosaur Island Adventure', exact: true }).waitFor();
  assert.ok(await button(page, 'Visit Raptor Trail').isEnabled());
  assert.equal(await page.locator('.map-numbered[data-status=completed]').count(), 1);
  const checkpoint = await saved(page);
  assert.equal(checkpoint.run.scene, 'footprints');
  assert.equal(checkpoint.runs, 0);
  assert.equal(checkpoint.badge, false);
}

try {
  const primary = await setup();
  const page = primary.page;
  await greet(page, 'ipad-landscape', true);
  assert.equal(await page.evaluate(() => window.groveAudio.cancellations), 1);
  await question(page, 0).waitFor();
  assert.equal(await page.locator('.grove-equation').textContent(), '5 + 7 = □');
  await checkQuestionPanel(page, 0);
  await checkControlBar(page);
  assert.equal(await page.locator('.berry-question-panel .gameplay-context').count(), 0);
  assert.equal(await page.locator('.grove-model').isVisible(), true);
  assert.match(await page.locator('.gameplay-trex').getAttribute('src'), /trex-walk-1\.png$/);
  assert.equal(await page.locator('.gameplay-brachio').evaluate(node => getComputedStyle(node).transform), 'matrix(-1, 0, 0, 1, 0, 0)');
  await press(page, 'Listen');
  await page.waitForFunction(() => document.querySelector('.gameplay-trex').getAttribute('src').endsWith('trex-greeting.png'));
  await capture(page, '03-speaking-ipad-landscape');
  await press(page, 'Stop');
  await page.waitForFunction(() => document.querySelector('.gameplay-trex').getAttribute('src').endsWith('trex-walk-1.png'));
  await press(page, 'Listen');
  await page.waitForFunction(() => document.querySelector('.gameplay-trex').getAttribute('src').endsWith('trex-greeting.png'));
  await page.evaluate(() => window.groveAudio.current.onend());
  await page.waitForFunction(() => document.querySelector('.gameplay-trex').getAttribute('src').endsWith('trex-walk-1.png'));

  await capture(page, '03-combine-collapsed-ipad-landscape');
  await check(page, '');
  assert.match(await page.locator('#chapter-feedback').textContent(), /How many do you think/);
  await check(page, '1.5');
  assert.match(await page.locator('#chapter-feedback').textContent(), /Type a number/);
  assert.equal((await saved(page)).run.attempt.berry.mistakes, 0);
  await check(page, '5');
  assert.match(await page.locator('#chapter-feedback').textContent(), /try again.*berries to help/i);
  await capture(page, 'fix08-step1-incorrect-ipad-landscape');
  await press(page, 'Listen');
  assert.match((await page.evaluate(() => window.groveAudio.read)).at(-1), /berries to help/);
  await press(page, 'Stop');
  await check(page, '7');
  assert.ok(await button(page, 'Try with help').isVisible());
  await press(page, 'Hint');
  await press(page, 'Another hint');
  await press(page, 'Another hint');
  await capture(page, '03-progressive-hints');
  const red = page.getByRole('region', { name: 'Red berries' });
  const basket = page.getByRole('region', { name: 'Altogether' });
  const selectionPolicy = await red.locator('img').first().evaluate(img => {
    const event = new DragEvent('dragstart', { bubbles: true, cancelable: true });
    img.dispatchEvent(event);
    return { prevented: event.defaultPrevented, selection: getComputedStyle(img).userSelect };
  });
  assert.equal(selectionPolicy.prevented, true, 'native image dragging is suppressed');
  assert.equal(selectionPolicy.selection, 'none');
  assert.notEqual(await digits(page).evaluate(input => getComputedStyle(input).userSelect), 'none');
  await red.getByRole('button').first().focus();
  await page.keyboard.press('Tab');
  assert.ok(await page.evaluate(() => document.activeElement.matches(':focus-visible') && getComputedStyle(document.activeElement).outlineStyle !== 'none'));
  assert.equal(await page.locator('.grove-model-basket-art').count(), 0);
  assert.equal(await page.locator('.grove-workspace-heading').textContent(), "Let's Count!");
  assert.ok(await button(page, 'Undo').isDisabled());
  assert.ok(await button(page, 'Reset').isDisabled());
  const blue = page.getByRole('region', { name: 'Blue berries' });
  for (const region of [red, blue, basket]) {
    const label = await region.locator('h3').boundingBox();
    const grid = await region.locator('.grove-grid').boundingBox();
    assert.ok(label.y + label.height <= grid.y, 'region label appears above the berries');
  }
  const sourceBorder = await red.locator('.grove-ten-group').evaluate(node => getComputedStyle(node).borderTopWidth);
  assert.equal(sourceBorder, '1px');
  const targetHeight = (await basket.boundingBox()).height;
  const rowHeight = (await red.boundingBox()).height;
  await red.getByRole('button').first().click();
  await blue.getByRole('button').first().click();
  assert.deepEqual(await basket.locator('button').evaluateAll(items => items.map(item => item.dataset.color)), ['red', 'blue']);
  await basket.getByRole('button').first().click();
  assert.equal(await red.getByRole('button').count(), 5);
  await press(page, 'Reset');
  for (const source of [red, blue]) {
    while (await source.getByRole('button').count()) await source.getByRole('button').first().click();
  }
  assert.equal(await basket.getByRole('button').count(), 12);
  assert.equal((await red.boundingBox()).height, rowHeight);
  assert.equal((await basket.boundingBox()).height, targetHeight);
  assert.equal(await page.locator('.grove-model-status').textContent(), 'Now count all your berries!');
  assert.equal((await saved(page)).run.outcomes[0], null);
  await capture(page, '03-all-combined-ipad-landscape');
  await press(page, 'Reset');
  assert.equal(await red.getByRole('button').count(), 5);
  assert.equal(await page.getByRole('region', { name: 'Blue berries' }).getByRole('button').count(), 7);
  await red.getByRole('button').first().press('Enter');
  assert.equal(await basket.getByRole('button').count(), 1);
  await press(page, 'Undo');
  assert.equal(await basket.getByRole('button').count(), 0);
  const start = await red.getByRole('button').first().boundingBox();
  const end = await basket.boundingBox();
  await page.mouse.move(start.x + start.width / 2, start.y + start.height / 2);
  await page.mouse.down();
  await page.mouse.move(end.x + end.width / 2, end.y + end.height / 2, { steps: 6 });
  await page.mouse.up();
  assert.equal(await basket.getByRole('button').count(), 1);
  await capture(page, '03-combine-tools-ipad-landscape');
  await page.locator('.gameplay-more summary').click();
  await press(page, 'Take a break');
  await press(page, 'Skip for Now');
  assert.equal(await digits(page).inputValue(), '7');
  await press(page, 'Trail map');
  await press(page, 'Continue Stop');
  assert.equal(await basket.getByRole('button').count(), 1);
  await page.reload();
  await press(page, 'Continue Adventure');
  assert.equal(await basket.getByRole('button').count(), 1);
  assert.equal(await digits(page).inputValue(), '7');
  await capture(page, '03-resumed-workspace');

  await press(page, 'Try with help');
  const guide = page.getByRole('dialog', { name: 'See a different example' });
  await press(guide, 'Show how');
  assert.ok(await guide.getByText('2 + 3 = 5', { exact: true }).isVisible());
  await capture(page, '03-worked-example');
  await press(guide, 'See the next step');
  await press(guide, 'Show how');
  assert.ok(await guide.getByText('5 + 2 = 7', { exact: true }).isVisible());
  await press(guide, 'Try a similar problem');
  await guide.getByLabel('Transfer answer').fill('9');
  await press(guide, 'Hint');
  await capture(page, '03-guided-transfer');
  await press(guide, 'Check');
  await press(guide, 'Continue');
  await guide.getByLabel('Transfer answer').fill('3');
  await press(guide, 'Check');
  await press(guide, 'Back to my problem');
  assert.equal(await digits(page).inputValue(), '7');
  assert.equal(await basket.getByRole('button').count(), 1);
  await press(page, 'Grown-ups');
  await press(page, 'Teaching tips for this problem');
  const coach = page.getByRole('dialog', { name: 'Teaching tips' });
  assert.ok(await coach.getByText(berryGuide.objective, { exact: true }).isVisible());
  await press(coach, 'Reveal worked solution');
  assert.ok(await coach.getByText('16 − 12 = 4', { exact: true }).isVisible());
  await coach.locator('summary').click();
  await coach.getByLabel('Transfer answer').fill('5');
  await press(coach, 'Check');
  assert.match(await coach.getByRole('status').last().textContent(), /15 − 10 = 5/);
  await capture(page, '03-parent-teaching-tips');
  await press(coach, 'Close');

  await check(page, 12);
  await at(page, 'combine', 1);
  assert.equal((await saved(page)).run.outcomes[0], null);
  assert.match(await page.locator('.grove-intermediate-feedback').textContent(), /12 berries altogether/);
  assert.equal(await page.locator('.grove-workspace-heading').textContent(), 'Great counting!');
  assert.equal(await button(page, 'Whole story').evaluate(el => el.getBoundingClientRect().height), 48);
  assert.equal(await button(page, 'Let’s Find More!').evaluate(el => el.getBoundingClientRect().height), 44);
  assert.equal(await page.locator('.grove-success-check').textContent(), '✓');
  assert.equal(await page.locator('[data-group=basket] .grove-piece').count(), 12);
  assert.ok(await page.locator('[data-group=basket] .grove-piece').first().evaluate(el => getComputedStyle(el).opacity === '1'));
  assert.match(await page.locator('.gameplay-trex').getAttribute('src'), /trex-celebrate/);
  await press(page, 'Listen');
  assert.match((await page.evaluate(() => window.groveAudio.read)).at(-1), /12 berries altogether/);
  await press(page, 'Stop');
  await capture(page, '03-verified-total-ipad-landscape');
  await press(page, 'Let’s Find More!');
  await at(page, 'missing');
  assert.equal(await page.locator('.grove-equation').textContent(), '12 + □ = 16');
  await checkQuestionPanel(page, 1);
  await checkControlBar(page);
  await press(page, 'Listen');
  await page.waitForFunction(() => document.querySelector('.gameplay-trex').getAttribute('src').endsWith('trex-greeting.png'));
  await capture(page, '04-speaking-ipad-landscape');
  await press(page, 'Stop');
  await page.waitForFunction(() => document.querySelector('.gameplay-trex').getAttribute('src').endsWith('trex-walk-1.png'));
  assert.equal(await page.locator('.berry-question-panel .gameplay-context').count(), 0);
  assert.equal(await page.locator('.grove-previous-equation').textContent(), '5 + 7 = 12');
  await checkEquationAlignment(page);
  await page.locator('.gameplay-more summary').click();
  await press(page, 'Whole story');
  assert.match(await page.getByRole('dialog', { name: 'Whole story' }).textContent(), /5 red berries and 7 blue berries/);
  await press(page.getByRole('dialog', { name: 'Whole story' }), 'Close');
  await check(page, 12);
  assert.match(await page.locator('#chapter-feedback').textContent(), /berries to help/);
  await check(page, 16);
  assert.match(await page.locator('#chapter-feedback').textContent(), /hint/);
  const hiddenLineControl = page.locator('.gameplay-more').getByText('Number line', { exact: true });
  assert.equal(await hiddenLineControl.isVisible(), false);
  await hiddenLineControl.evaluate(control => control.click());
  await button(page, '13').click();
  await page.reload();
  await press(page, 'Continue Adventure');
  assert.equal(await page.locator('.number-line-jumps .jumped').count(), 1);
  await page.locator('.gameplay-more summary').click();
  await press(page, 'Math tools');
  assert.equal(await page.locator('[data-group=basket] .grove-unit').count(), 12);
  assert.equal(await page.locator('[data-group=basket] .grove-piece-added').count(), 0);
  await capture(page, '04-added-none-ipad-landscape');
  for (let index = 0; index < 5; index++) {
    await page.getByRole('region', { name: 'Extra berries' }).getByRole('button').first().click();
    if (index === 0) {
      assert.equal(await page.locator('[data-group=basket] .grove-piece-added').count(), 1);
      await capture(page, '04-added-one-ipad-landscape');
    }
  }
  assert.equal(await page.locator('[data-group=basket] button').count(), 5);
  assert.equal(await page.locator('[data-group=basket] .grove-piece-added').count(), 5);
  await press(page, 'Undo');
  await capture(page, '04-missing-ipad-landscape');
  await check(page, 4);
  await at(page, 'missing', 1);
  await checkEquationAlignment(page);
  assert.equal(await page.locator('.grove-success-check').textContent(), '✓');
  assert.match(await page.locator('.grove-intermediate-feedback').textContent(), /4 more berries/);
  assert.match(await page.locator('.gameplay-trex').getAttribute('src'), /trex-celebrate/);
  assert.equal(await page.locator('.grove-tool-actions').count(), 0);
  await press(page, 'Listen');
  assert.match((await page.evaluate(() => window.groveAudio.read)).at(-1), /4 more berries/);
  await press(page, 'Stop');
  assert.equal(await page.locator('[data-group=basket] .grove-piece-added').count(), 4);
  assert.ok(await page.locator('[data-group=basket] .grove-piece-added').first().evaluate(el => getComputedStyle(el).opacity === '1'));
  await capture(page, '04-verified-added-ipad-landscape');
  const completed = await saved(page);
  assert.equal(completed.run.outcomes[0], 'assisted');
  assert.deepEqual(completed.run.berryHelp, ['tools', 'hints', 'worked-example', 'guided', 'parent']);
  await page.reload();
  await press(page, 'Continue Adventure');
  await at(page, 'missing', 1);
  assert.deepEqual(await saved(page), completed);
  await press(page, 'Continue');
  await trail(page, 'ipad-landscape');
  await primary.context.close();

  const portrait = await setup(phone);
  await greet(portrait.page, 'phone-portrait');
  assert.match(await portrait.page.locator('.grove-stage').evaluate(el => getComputedStyle(el).minHeight), /px/);
  await capture(portrait.page, '03-combine-phone-portrait');
  await check(portrait.page, 12);
  await capture(portrait.page, '03-verified-total-phone-portrait');
  await press(portrait.page, 'Let’s Find More!');
  await capture(portrait.page, '04-missing-phone-portrait');
  assert.equal(await portrait.page.locator('[data-group=basket] .grove-unit').count(), 12);
  await capture(portrait.page, '04-missing-tools-phone-portrait');
  await check(portrait.page, 4);
  assert.equal((await saved(portrait.page)).run.outcomes[0], 'independent');
  await press(portrait.page, 'Continue');
  await trail(portrait.page, 'phone-portrait');
  await portrait.context.close();

  for (const [width, height, suffix] of [[820, 1180, 'ipad-portrait'], [844, 390, 'phone-landscape'], [1440, 900, 'desktop']]) {
    const layout = await setup({ width, height });
    await at(layout.page, 'arrival');
    await layout.page.locator('.grove-landscape').evaluate(img => img.decode());
    assert.match(await layout.page.locator('.grove-landscape').evaluate(img => img.currentSrc), width > height ? /landscape\.webp$/ : /portrait\.webp$/);
    assert.ok(await button(layout.page, 'Continue').evaluate(control => control.getBoundingClientRect().bottom <= innerHeight));
    await capture(layout.page, `01-arrival-${suffix}`);
    await greet(layout.page, suffix);
    await capture(layout.page, `03-combine-${suffix}`);
    for (const actor of ['.gameplay-brachio', '.gameplay-trex']) {
      const shape = await layout.page.locator(actor).evaluate(img => {
        const box = img.getBoundingClientRect();
        return { actual: box.width / box.height, original: img.naturalWidth / img.naturalHeight };
      });
      assert.ok(Math.abs(shape.actual - shape.original) < .02, `${suffix} ${actor} preserves aspect ratio`);
    }

    if (suffix === 'desktop') {
      const bounds = await layout.page.evaluate(() => {
        const box = selector => document.querySelector(selector).getBoundingClientRect();
        return { column: box('.gameplay-v2').bottom, response: box('.grove-response').bottom,
          workspace: box('.grove-work-board').bottom, footer: box('.grove-model-footer').bottom };
      });
      assert.ok(bounds.column - bounds.response >= 0 && bounds.column - bounds.response <= 20,
        'answer bar stays at the bottom of the gameplay column');
      assert.ok(bounds.workspace - bounds.footer >= 0 && bounds.workspace - bounds.footer <= 20,
        'model footer stays at the bottom of the workspace');
      await layout.page.locator('.gameplay-more summary').click();
      await press(layout.page, 'Math tools');
      assert.equal(await layout.page.locator('.grove-model').isVisible(), false);
      await press(layout.page, 'Math tools');
      assert.equal(await layout.page.locator('.grove-model').isVisible(), true);
    }
    await check(layout.page, 12);
    await capture(layout.page, `03-verified-total-${suffix}`);
    await layout.context.close();
  }

  for (const [width, height] of [[1366, 1024], [1194, 834], [1024, 768]]) {
    const layout = await setup({ width, height }, { scene: 'supplies', resume: 'combine' });
    await check(layout.page, 12);
    const edges = await layout.page.locator('.berry-question-panel, .grove-work-board, .grove-response').evaluateAll(items =>
      items.map(item => { const r = item.getBoundingClientRect(); return [r.left, r.right]; }));
    assert.ok(edges.every(([left, right]) => Math.abs(left - edges[0][0]) < 1 && Math.abs(right - edges[0][1]) < 1));
    await capture(layout.page, `03-verified-total-${width}x${height}`);
    await layout.context.close();
  }

  const keyboard = await setup(ipad, { scene: 'supplies', resume: 'combine' });
  const keyboardPage = keyboard.page;
  const keyboardField = digits(keyboardPage);
  const beforeListen = await button(keyboardPage, 'Listen').boundingBox();
  await press(keyboardPage, 'Listen');
  assert.ok(await button(keyboardPage, 'Stop').isVisible());
  assert.deepEqual(await button(keyboardPage, 'Stop').boundingBox(), beforeListen);
  await press(keyboardPage, 'Stop');
  assert.ok(await button(keyboardPage, 'Listen').isVisible());
  assert.equal(await keyboardField.getAttribute('inputmode'), 'numeric');
  assert.ok(await keyboardField.evaluate(input => parseFloat(getComputedStyle(input).fontSize) >= 16));
  await keyboardPage.getByRole('region', { name: 'Red berries' }).getByRole('button').first().click();
  await keyboardField.fill('8');
  await keyboardPage.evaluate(() => {
    window.scrollTo(0, 0);
    document.querySelector('#chapter-answer').focus({ preventScroll: true });
    Object.defineProperty(window.visualViewport, 'height', { configurable: true, value: 450 });
    window.visualViewport.dispatchEvent(new Event('resize'));
  });
  await keyboardPage.waitForFunction(() => document.querySelector('#chapter-answer').getBoundingClientRect().bottom <= 438);
  assert.ok(await keyboardPage.locator('.grove-form').evaluate(form => form.getBoundingClientRect().bottom <= 438));
  assert.equal(await keyboardField.inputValue(), '8');
  assert.equal(await keyboardPage.getByRole('region', { name: 'Altogether' }).getByRole('button').count(), 1);
  assert.equal((await saved(keyboardPage)).run.outcomes[0], null);
  await keyboardPage.evaluate(() => {
    delete window.visualViewport.height;
    window.visualViewport.dispatchEvent(new Event('resize'));
    document.querySelector('#chapter-answer').blur();
  });
  await keyboardPage.waitForFunction(() => window.scrollY < 4);
  assert.equal(await keyboardPage.locator('.grove-stage > div[aria-hidden=true]').count(), 0);
  await keyboardPage.evaluate(() => {
    document.querySelector('#chapter-answer').focus({ preventScroll: true });
    Object.defineProperty(window.visualViewport, 'height', { configurable: true, value: 450 });
    window.visualViewport.dispatchEvent(new Event('resize'));
  });
  await keyboardPage.waitForFunction(() => document.querySelector('#chapter-answer').getBoundingClientRect().bottom <= 438);
  await keyboardPage.evaluate(() => {
    delete window.visualViewport.height;
    document.querySelector('#chapter-answer').blur();
  });
  await keyboardPage.waitForFunction(() => window.scrollY < 4);
  // iPad keyboards can resize the visual viewport in multiple animation steps.
  await keyboardPage.evaluate(() => {
    window.scrollTo(0, 0);
    document.querySelector('#chapter-answer').focus({ preventScroll: true });
    Object.defineProperty(window.visualViewport, 'height', { configurable: true, value: 700 });
    window.visualViewport.dispatchEvent(new Event('resize'));
  });
  await keyboardPage.waitForTimeout(180);
  await keyboardPage.evaluate(() => {
    Object.defineProperty(window.visualViewport, 'height', { configurable: true, value: 400 });
    window.visualViewport.dispatchEvent(new Event('resize'));
  });
  await keyboardPage.waitForFunction(() => document.querySelector('#chapter-answer').getBoundingClientRect().bottom <= 388,
    null, { timeout: 2000 });
  await keyboardPage.evaluate(() => {
    delete window.visualViewport.height;
    window.visualViewport.dispatchEvent(new Event('resize'));
    document.querySelector('#chapter-answer').blur();
  });
  await keyboardPage.waitForFunction(() => window.scrollY < 4);
  // Some browsers report the smaller visual viewport before focus is delivered.
  await keyboardPage.evaluate(() => {
    Object.defineProperty(window.visualViewport, 'height', { configurable: true, value: 400 });
    document.querySelector('#chapter-answer').focus({ preventScroll: true });
  });
  await keyboardPage.waitForFunction(() => document.querySelector('#chapter-answer').getBoundingClientRect().bottom <= 388,
    null, { timeout: 2000 });
  await keyboardPage.evaluate(() => {
    delete window.visualViewport.height;
    window.visualViewport.dispatchEvent(new Event('resize'));
    document.querySelector('#chapter-answer').blur();
  });
  await keyboardPage.waitForFunction(() => window.scrollY < 4);
  await keyboardField.focus();
  await keyboardField.press('Enter');
  assert.notEqual(await keyboardPage.evaluate(() => document.activeElement?.id), 'chapter-answer');
  assert.equal(await keyboardField.inputValue(), '8');
  assert.ok(await keyboardPage.locator('#chapter-feedback').textContent());
  await keyboard.context.close();

  // Some iPad browsers may overlay the keyboard without reporting a reduced viewport.
  const overlay = await setup(ipad, { scene: 'supplies', resume: 'combine' });
  await overlay.page.evaluate(() => {
    window.scrollTo(0, 0);
    document.querySelector('#chapter-answer').focus({ preventScroll: true });
  });
  await overlay.page.waitForFunction(() => document.querySelector('#chapter-answer').getBoundingClientRect().top <= 150,
    null, { timeout: 2000 });
  // A browser may reposition the visual page after the first focus adjustment.
  await overlay.page.evaluate(() => window.scrollTo(0, 0));
  await overlay.page.waitForFunction(() => document.querySelector('#chapter-answer').getBoundingClientRect().top <= 150,
    null, { timeout: 1500 });
  await overlay.page.evaluate(() => document.querySelector('#chapter-answer').blur());
  await overlay.page.waitForFunction(() => window.scrollY < 4);
  await overlay.context.close();

  const manualScroll = await setup(ipad, { scene: 'supplies', resume: 'combine' });
  await manualScroll.page.evaluate(() => {
    window.scrollTo(0, 0);
    document.querySelector('#chapter-answer').focus({ preventScroll: true });
  });
  await manualScroll.page.waitForFunction(() => document.querySelector('#chapter-answer').getBoundingClientRect().top <= 150);
  await manualScroll.page.evaluate(() => {
    window.dispatchEvent(new WheelEvent('wheel'));
    window.scrollTo(0, 0);
  });
  await manualScroll.page.waitForTimeout(1100);
  assert.equal(await manualScroll.page.evaluate(() => window.scrollY), 0, 'manual navigation is not overridden');
  await manualScroll.context.close();

  const desktopKeyboard = await setup(ipad, { scene: 'supplies', resume: 'combine', touch: false });
  await desktopKeyboard.page.evaluate(() => {
    window.scrollTo(0, 0);
    document.querySelector('#chapter-answer').focus({ preventScroll: true });
  });
  await desktopKeyboard.page.waitForTimeout(450);
  assert.equal(await desktopKeyboard.page.evaluate(() => window.scrollY), 0);
  assert.equal(await desktopKeyboard.page.locator('.grove-stage > div[aria-hidden=true]').count(), 0);
  await desktopKeyboard.context.close();

  const stable = await setup(phone, { scene: 'supplies', resume: 'combine' });
  const phoneBlue = stable.page.getByRole('region', { name: 'Blue berries' });
  const phoneBlueHeight = (await phoneBlue.boundingBox()).height;
  while (await phoneBlue.getByRole('button').count()) await phoneBlue.getByRole('button').first().click();
  assert.equal((await phoneBlue.boundingBox()).height, phoneBlueHeight);
  await press(stable.page, 'Reset');
  await stable.context.close();

  const grouping = await setup(ipad, { scene: 'supplies', variant: null, seed: 1474, resume: 'combine' });
  const groupedBasket = grouping.page.getByRole('region', { name: 'Altogether' });
  const groupSources = [grouping.page.getByRole('region', { name: 'Red berries' }), grouping.page.getByRole('region', { name: 'Blue berries' })];
  for (let count = 0; count <= 13; count++) {
    if ([0, 5, 9, 10, 11, 13].includes(count)) {
      assert.equal(await groupedBasket.getByRole('button').count(), count);
      assert.deepEqual(await groupedBasket.locator('.grove-ten-group').evaluateAll(groups => groups.map(group => group.children.length)),
        count === 0 ? [] : count <= 10 ? [count] : [10, count - 10]);
      await capture(grouping.page, `group-${count}-ipad-landscape`);
    }
    if (count < 13) {
      const source = count % 2 === 0 ? groupSources[0] : groupSources[1];
      await source.getByRole('button').first().click();
    }
  }
  const positions = await groupedBasket.locator('.grove-piece').evaluateAll(items => items.map(item => {
    const r = item.getBoundingClientRect(); return { x: r.x, y: r.y, right: r.right };
  }));
  assert.equal(positions[0].y, positions[9].y);
  assert.equal(positions[0].x, positions[10].x);
  assert.ok(positions[5].x - positions[4].right > positions[4].x - positions[3].right);
  assert.equal((await saved(grouping.page)).run.outcomes[0], null);
  await grouping.context.close();

  const narrowGroups = await setup(phone, { scene: 'supplies', variant: null, seed: 1474, resume: 'missing', support: { step: 1 } });
  const narrowFirst = narrowGroups.page.locator('[data-group=basket] .grove-ten-group').first();
  const narrowPositions = await narrowFirst.locator('.grove-unit').evaluateAll(items => items.map(item => {
    const r = item.getBoundingClientRect(); return { x: r.x, y: r.y };
  }));
  assert.equal(narrowPositions[0].y, narrowPositions[4].y);
  assert.ok(narrowPositions[5].y > narrowPositions[0].y);
  assert.equal(narrowPositions[0].x, narrowPositions[5].x);
  await capture(narrowGroups.page, 'group-14-phone-portrait');
  await narrowGroups.context.close();

  const corrective = await setup(ipad, { scene: 'supplies', resume: 'combine' });
  const correction = corrective.page;
  await check(correction, 5);
  assert.match(await correction.locator('#chapter-feedback').textContent(), /berries to help/);
  const redSource = correction.getByRole('region', { name: 'Red berries' });
  await redSource.getByRole('button').first().click();
  assert.match(await correction.locator('#chapter-feedback').textContent(), /Count the berries one more time/);
  for (const name of ['Red berries', 'Blue berries']) {
    const source = correction.getByRole('region', { name });
    while (await source.getByRole('button').count()) await source.getByRole('button').first().click();
  }
  assert.match(await correction.locator('#chapter-feedback').textContent(), /Check the number you typed/);
  assert.equal((await saved(correction)).run.attempt.berry.mistakes, 1);
  await check(correction, 12);
  await at(correction, 'combine', 1);
  assert.equal(await correction.locator('#chapter-feedback').count(), 0);
  await corrective.context.close();

  const correction2 = await setup(ipad, { scene: 'supplies', resume: 'missing', support: { step: 1 } });
  const second = correction2.page;
  await check(second, 2);
  assert.match(await second.locator('#chapter-feedback').textContent(), /berries to help/);
  const extra2 = second.getByRole('region', { name: 'Extra berries' });
  await extra2.getByRole('button').first().click();
  assert.match(await second.locator('#chapter-feedback').textContent(), /Count the berries with gold rings/);
  await capture(second, 'fix08-step2-incorrect-ipad-landscape');
  for (let i = 0; i < 4; i++) await extra2.getByRole('button').first().click();
  assert.match(await second.locator('#chapter-feedback').textContent(), /too many berries.*putting one back/i);
  assert.equal((await saved(second)).run.attempt.berry.mistakes, 1);
  await press(second, 'Listen');
  assert.match((await second.evaluate(() => window.groveAudio.read)).at(-1), /too many berries.*putting one back/i);
  await press(second, 'Stop');
  await press(second, 'Undo');
  assert.doesNotMatch(await second.locator('#chapter-feedback').textContent(), /too many/);
  await extra2.getByRole('button').first().click();
  await second.locator('[data-group=basket] .grove-piece-added').last().click();
  assert.doesNotMatch(await second.locator('#chapter-feedback').textContent(), /too many/);
  await press(second, 'Reset');
  assert.equal(await second.locator('[data-group=basket] .grove-piece-added').count(), 0);
  await check(second, 4);
  await at(second, 'missing', 1);
  assert.equal(await second.locator('#chapter-feedback').count(), 0);
  assert.equal((await saved(second)).run.outcomes[0], 'assisted');
  await correction2.context.close();

  for (const [width, height] of [[1366, 1024], [1194, 834], [1024, 768], [820, 1180], [390, 844], [844, 390]]) {
    const layout = await setup({ width, height }, { scene: 'supplies', resume: 'missing', support: { step: 1 } });
    await check(layout.page, 2);
    await capture(layout.page, `fix08-incorrect-${width}x${height}`);
    assert.ok(await layout.page.locator('#chapter-feedback').isVisible());
    assert.ok(await layout.page.locator('.grove-equation').isVisible());
    assert.equal(await layout.page.locator('.grove-success-check').count(), 0);
    if (width === 1024 || width === 1194 || width === 1366) {
      assert.ok(await button(layout.page, 'Check Answer').evaluate(el => el.getBoundingClientRect().bottom <= innerHeight), 'answer remains visible on landscape tablet');
    }
    await layout.context.close();
  }

  for (const fixture of [
    { variant: null, seed: 1, original: 8, answer: 4, previous: '4 + 4 = 8', equation: '8 + □ = 12' },
    { variant: 1, seed: 2026, original: 10, answer: 3, previous: '4 + 6 = 10', equation: '10 + □ = 13' },
    { variant: 0, seed: 2026, original: 12, answer: 4, previous: '5 + 7 = 12', equation: '12 + □ = 16' },
  ]) {
    const example = await setup(ipad, { scene: 'supplies', resume: 'missing', support: { step: 1 }, ...fixture });
    const { page: sample } = example;
    const key = sample.locator('.grove-added-key');
    assert.equal(await key.locator('img, button, .grove-piece, .grove-unit').count(), 0);
    assert.equal(await sample.locator('.grove-previous-equation').textContent(), fixture.previous);
    assert.equal(await sample.locator('.grove-equation').textContent(), fixture.equation);
    assert.equal(await sample.locator('[data-group=basket] .grove-unit').count(), fixture.original);
    assert.equal(await sample.locator('.grove-model-status').textContent(), 'Add more berries. Count the ones with gold rings!');
    await checkEquationAlignment(sample);
    await press(sample, 'Listen');
    assert.match((await sample.evaluate(() => window.groveAudio.read)).at(-1), /Add more berries\. Count the ones with gold rings!/);
    await press(sample, 'Stop');
    for (let i = 0; i < fixture.answer; i++) await sample.getByRole('region', { name: 'Extra berries' }).getByRole('button').first().click();
    if (fixture.original === 8) assert.deepEqual(await sample.locator('[data-group=basket] .grove-ten-group').evaluateAll(groups => groups.map(group => group.querySelectorAll('.grove-piece-added').length)), [2, 2]);
    await capture(sample, `07b-${fixture.original}-normal`);
    await check(sample, fixture.answer);
    await at(sample, 'missing', 1);
    await checkEquationAlignment(sample);
    assert.equal(await sample.locator('[data-group=basket] .grove-piece-added').count(), fixture.answer);
    assert.ok(await sample.locator('[data-group=basket] .grove-piece-added').first().evaluate(el => getComputedStyle(el).opacity === '1'));
    await capture(sample, `07b-${fixture.original}-completed`);
    await example.context.close();
  }

  const maximum = await setup({ width: 1440, height: 900 }, { scene: 'supplies', variant: null, seed: 1474, resume: 'missing', support: { step: 1 } });
  const extra = maximum.page.getByRole('region', { name: 'Extra berries' });
  for (let index = 0; index < 6; index++) {
    await extra.getByRole('button').first().click();
    if (index === 0) await capture(maximum.page, 'group-15-desktop');
    if (index === 1) await capture(maximum.page, 'group-16-desktop');
  }
  const collection = maximum.page.getByRole('region', { name: 'Altogether' });
  assert.equal(await collection.locator('.grove-unit, .grove-piece').count(), 20);
  assert.equal(await collection.locator('.grove-piece-added').count(), 6);
  assert.equal(await collection.locator('.grove-unit.grove-piece-added').count(), 0);
  assert.equal(await collection.locator('.grove-added-key').textContent(), 'Berries we added');
  assert.equal(await collection.locator('.grove-ten-group').count(), 2);
  assert.deepEqual(await collection.locator('.grove-ten-group').evaluateAll(groups => groups.map(group => getComputedStyle(group).borderTopWidth)), ['1px', '1px']);
  assert.match(await maximum.page.locator('#chapter-feedback').textContent(), /too many berries.*putting one back/i);
  assert.equal((await saved(maximum.page)).run.attempt.berry.mistakes, 0);
  await capture(maximum.page, 'fix08-overshoot-desktop');
  const geometry = await collection.locator('.grove-unit, .grove-piece').evaluateAll(items => items.map(item => {
    const r = item.getBoundingClientRect(); return { x: r.x, y: r.y, right: r.right, bottom: r.bottom };
  }));
  for (let i = 0; i < geometry.length; i++) for (let j = i + 1; j < geometry.length; j++) {
    const a = geometry[i], b = geometry[j];
    assert.ok(a.right <= b.x || b.right <= a.x || a.bottom <= b.y || b.bottom <= a.y, 'berries do not overlap');
  }
  await capture(maximum.page, '04-maximum-desktop');
  await collection.locator('.grove-piece-added').first().click();
  assert.equal(await collection.locator('.grove-piece-added').count(), 5);
  assert.equal(await extra.locator('.grove-piece-added').count(), 0);
  await press(maximum.page, 'Undo');
  assert.equal(await collection.locator('.grove-piece-added').count(), 4);
  await press(maximum.page, 'Reset');
  assert.equal(await maximum.page.locator('#chapter-feedback').isVisible(), false);
  assert.equal(await collection.locator('.grove-piece-added').count(), 0);
  assert.equal(await collection.locator('.grove-unit').count(), 14);
  assert.equal(await extra.locator('.grove-piece').count(), 6);
  await maximum.context.close();

  for (const [width, height] of [[1366, 1024], [1194, 834], [1024, 768], [1440, 900], [820, 1180], [390, 844], [844, 390]]) {
    const clue = await setup({ width, height }, { scene: 'supplies', resume: 'clue', support: { step: 1 }, outcomes: ['independent', null, null, null, null] });
    await at(clue.page, 'clue');
    const clear = await clue.page.evaluate(() => {
      const bubble = document.querySelector('.grove-bubble').getBoundingClientRect();
      return [...document.querySelectorAll('.grove-brachio, .grove-trex')].every(node => {
        const actor = node.getBoundingClientRect();
        return bubble.right <= actor.left || bubble.left >= actor.right || bubble.bottom <= actor.top || bubble.top >= actor.bottom;
      });
    });
    assert.ok(clear, `clue dialogue clears both dinosaurs at ${width}x${height}`);
    await capture(clue.page, `clue-bubble-${width}x${height}`);
    await clue.context.close();
  }

  const motion = await setup(ipad, { motion: 'no-preference', scene: 'supplies', resume: 'missing', support: { step: 1 } });
  await check(motion.page, 4);
  await motion.page.clock.install();
  await motion.page.clock.pauseAt(new Date(Date.now() + 1000));
  await button(motion.page, 'Continue').evaluate(control => control.click());
  await motion.page.clock.runFor(80);
  assert.equal(await motion.page.locator('[data-collecting]').count(), 4);
  await capture(motion.page, 'collection-01-reaching', 'allow');
  await motion.page.clock.resume();
  await motion.page.waitForFunction(() => [...document.querySelectorAll('[data-collecting]')]
    .some(berry => Number(getComputedStyle(berry).opacity) > 0));
  await capture(motion.page, 'collection-02-in-flight', 'allow');
  await motion.page.waitForFunction(() => document.querySelector('.grove-count-label')?.textContent === '16 berries in the basket');
  assert.equal(await motion.page.locator('[data-collecting]').count(), 0);
  await capture(motion.page, 'collection-03-packed', 'allow');
  await motion.context.close();

  assert.deepEqual(errors, []);
  console.log(`${engine.name()} passed Berry Grove beats, math workspace, support, save/resume, collection and layout checks.`);
} finally {
  await browser.close();
}

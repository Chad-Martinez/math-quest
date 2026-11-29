import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { chapterKey, emptyAttempt } from '../js/chapter.js';
import { berryVariants } from '../js/berry-grove-state.js';

const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'playwright');
const browser = await chromium.launch({ executablePath: process.env.CHAPTER_BROWSER_PATH });
const base = process.env.CHAPTER_URL || 'http://127.0.0.1:8480/math-quest/';
const press = (page, name) => page.getByRole('button', { name, exact: true }).click();
const state = page => page.evaluate(key => JSON.parse(localStorage.getItem(key)), chapterKey);
try {
  for (const [variant, { red, blue, target }] of berryVariants.entries()) {
    const context = await browser.newContext({ viewport: { width: 1194, height: 834 }, reducedMotion: 'reduce', hasTouch: true });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('response', r => { if (r.status() >= 400) errors.push(`${r.status()} ${r.url()}`); });
    const fixture = { version: 1, autoBreak: true, runs: 0, badge: false, run: {
      scene: 'supplies', seed: 2026, berryVariant: variant, outcomes: Array(5).fill(null),
      attempt: { ...emptyAttempt(), berry: { phase: 'combine', line: 0, moved: [], help: [] } },
    } };
    await page.addInitScript(({ key, fixture }) => { if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(fixture)); }, { key: chapterKey, fixture });
    await page.goto(base);
    await press(page, 'Continue Adventure');
    const sourceRed = page.getByRole('region', { name: 'Red berries' });
    const sourceBlue = page.getByRole('region', { name: 'Blue berries' });
    const basket = page.getByRole('region', { name: 'Together in the basket' });
    assert.equal(await sourceRed.locator('button').count(), red);
    assert.equal(await sourceBlue.locator('button').count(), blue);
    if (variant === 0) {
      await page.locator('.gameplay-more summary').click();
      await press(page, 'Draw');
      const canvas = page.getByLabel('Scratch drawing');
      const bounds = await canvas.boundingBox();
      await page.mouse.move(bounds.x + 20, bounds.y + 20);
      await page.mouse.down();
      await page.mouse.move(bounds.x + 50, bounds.y + 50);
      await page.mouse.up();
      assert.match((await state(page)).run.attempt.berry.sketch, /^data:image\/png;base64,/);
      await page.reload();
      await press(page, 'Continue Adventure');
      assert.equal(await page.getByLabel('Scratch drawing').isVisible(), true);
      assert.match((await state(page)).run.attempt.berry.sketch, /^data:image\/png;base64,/);
      await page.locator('.gameplay-more summary').click();
      await press(page, 'Math tools');
    }
    await sourceRed.locator('button').first().click();
    assert.equal(await sourceRed.locator('button').count(), red - 1);
    assert.equal(await basket.locator('button[data-color=red]').count(), 1);
    await press(page, 'Undo');
    assert.equal(await sourceRed.locator('button').count(), red);
    await sourceBlue.locator('button').first().click();
    await press(page, 'Reset model');
    assert.equal(await sourceBlue.locator('button').count(), blue);
    await press(page, 'Check Answer');
    assert.match(await page.locator('#chapter-feedback').textContent(), /whole number/);
    await page.getByLabel('Your answer').fill(String(red + blue));
    await press(page, 'Check Answer');
    assert.equal((await state(page)).run.outcomes[0], null);
    assert.equal(await page.getByRole('region', { name: 'Together in the basket' }).locator('button').count(), red + blue);
    await press(page, 'Continue');
    assert.equal(await page.locator('.grove-slot').count(), 0);
    const extras = page.getByRole('region', { name: 'Extra berries' });
    const filled = page.getByRole('region', { name: 'Fill the basket' });
    assert.equal(await extras.locator('button').count(), 6);
    assert.equal(await filled.locator('.grove-unit').count(), red + blue);
    const needed = target - red - blue;
    for (let i = 0; i < needed + 1; i++) await extras.locator('button').first().click();
    assert.equal(await filled.locator('button').count(), needed + 1);
    assert.equal(await extras.locator('button').count(), 5 - needed);
    assert.equal((await state(page)).run.outcomes[0], null);
    await press(page, 'Undo');
    assert.equal(await filled.locator('button').count(), needed);
    await page.reload();
    await press(page, 'Continue Adventure');
    assert.equal(await filled.locator('button').count(), needed);
    await page.getByLabel('Your answer').fill(String(needed));
    await press(page, 'Check Answer');
    assert.equal((await state(page)).run.outcomes[0], 'assisted');
    assert.equal(await filled.locator('button').count(), needed);
    assert.equal(await extras.locator('button').count(), 6 - needed);
    assert.deepEqual(errors, []);
    await context.close();
  }
  console.log('All Berry Grove variants: conservation, undo/reset, overshoot, explicit answers, reconciliation and reload passed.');
} finally { await browser.close(); }

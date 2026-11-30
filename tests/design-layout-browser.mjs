// Objective guard for scenes explicitly approved as full-screen illustrated stories.
// A passing geometry check does not replace visual review against the approved art.
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { chapterKey, emptyAttempt } from '../js/chapter.js';
import { newBridgeBeat } from '../js/triceratops-state.js';

const { chromium, webkit } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'playwright');
const engine = process.env.CHAPTER_BROWSER === 'webkit' ? webkit : chromium;
const browser = await engine.launch({ executablePath: process.env.CHAPTER_BROWSER_PATH || undefined });
const base = process.env.CHAPTER_URL || 'http://127.0.0.1:8428/math-quest/';
const images = process.env.CHAPTER_SCREENSHOTS;
const sizes = [[1180, 820], [820, 1180], [844, 390], [390, 844]];

// Explicit opt-in: Berry Grove's arrival is a full-screen story, not a learning screen.
async function checkComposition(page, backgroundSelector) {
  return page.evaluate(selector => {
    const background = document.querySelector(selector);
    const nav = document.querySelector('.grove-bar');
    const primary = document.querySelector('.grove-primary');
    if (!background || !nav || !primary) return ['Required story layers are missing'];
    const b = background.getBoundingClientRect(), n = nav.getBoundingClientRect(), p = primary.getBoundingClientRect();
    const issues = [];
    if (b.left > 1 || b.top > 1 || b.right < innerWidth - 1 || b.bottom < innerHeight - 1)
      issues.push('Background does not cover the viewport');
    if (n.left < b.left || n.right > b.right || n.top < b.top || n.bottom > b.bottom)
      issues.push('Navigation is not over the background');
    if (p.left < 0 || p.top < 0 || p.right > innerWidth || p.bottom > innerHeight)
      issues.push('Primary action is outside the viewport');
    if (document.documentElement.scrollWidth > innerWidth || document.documentElement.scrollHeight > innerHeight + 1)
      issues.push('Story causes page overflow');
    return issues;
  }, backgroundSelector);
}

async function checkGroveDialogue(page, beat, line, speaker, viewport) {
  const stage = page.locator(`.grove-stage[data-beat="${beat}"][data-line="${line}"]`);
  await stage.locator(`.grove-bubble-zone[data-speaker="${speaker}"]`).waitFor();
  await stage.locator('.grove-trex[alt], .grove-brachio').evaluateAll(imgs => Promise.all(imgs.map(img => img.decode())));
  const { issues, center } = await stage.evaluate((scene, speakerName) => {
    const rect = selector => scene.querySelector(selector).getBoundingClientRect();
    const bubble = rect('.grove-bubble');
    const listen = rect('.chapter-listen button');
    const brachio = speakerName === 'Brachiosaurus';
    const actor = rect(brachio ? '.grove-brachio' : '.grove-trex[alt="T-Rex"]');
    const action = rect('.grove-primary');
    const nav = rect('.grove-bar');
    const overlaps = (a, b) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
    const issues = [];
    if (brachio && matchMedia('(orientation: landscape)').matches) {
      if (bubble.width >= innerWidth * .35) issues.push('Dialogue is too wide');
      if (scene.dataset.beat === 'intro' && innerHeight <= 520 && actor.top <= rect('.grove-progress').bottom)
        issues.push('The progress badge covers the top of Brachiosaurus');
    }
    if (overlaps(bubble, actor) || overlaps(listen, actor)) issues.push('Dialogue overlaps the speaker');
    if (!brachio && actor.top - bubble.bottom > 72) issues.push('Dialogue is too far above T-Rex');
    if ([bubble, listen].some(box => box.top < nav.bottom || box.left < 0 || box.right > innerWidth || overlaps(box, action)))
      issues.push('Dialogue or Listen overlaps navigation or the primary action, or leaves the viewport');
    if (scene.querySelector('.grove-intro-data')) issues.push('The story still shows the separate berry recap');
    return { issues, center: (bubble.left + bubble.right) / 2 };
  }, speaker);
  const state = `${beat}-${line}-${viewport}`;
  if (images) {
    mkdirSync(images, { recursive: true });
    await page.screenshot({ path: join(images, state + '.png') });
  }
  assert.deepEqual(issues, [], state);
  await stage.getByRole('button', { name: 'Listen', exact: true }).click({ trial: true });
  return center;
}

try {
  const bridge = process.env.CHECK_BRIDGE_STORY === '1';
  const backgroundSelector = bridge ? '.bridge-frame' : '.grove-background';
  const viewports = bridge ? sizes : [...sizes, [667, 375], [1109, 694], [1440, 900], [1756, 1142]];
  for (const [width, height] of viewports) {
    const context = await browser.newContext({ viewport: { width, height }, reducedMotion: 'reduce', hasTouch: true });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('response', response => { if (response.status() >= 400) errors.push(`${response.status()} ${response.url()}`); });
    const fixture = { version: 1, autoBreak: true, runs: 1, badge: false, run: {
      scene: bridge ? 'share' : 'supplies', seed: 2026, berryVariant: 0, bridgeVariant: 0,
      outcomes: bridge ? ['independent', 'assisted', null, null, null] : [null, null, null, null, null],
      attempt: { ...emptyAttempt(), ...(bridge ? { bridge: newBridgeBeat('arrival') } : { berry: { phase: 'arrival', line: 0 } }) },
    } };
    await page.addInitScript(({ key, fixture }) => localStorage.setItem(key, JSON.stringify(fixture)), { key: chapterKey, fixture });
    await page.goto(base);
    await page.getByRole('button', { name: 'Continue Adventure', exact: true }).click();
    await page.locator(`${backgroundSelector} img`).first().waitFor();
    await page.locator(`${backgroundSelector} img`).first().evaluate(img => img.decode());
    assert.deepEqual(await checkComposition(page, backgroundSelector), [], `${width}x${height} story layout`);
    if (!bridge) {
      const viewport = `${width}x${height}`;
      const trexArrival = await checkGroveDialogue(page, 'arrival', 0, 'T-Rex', viewport);
      await page.getByRole('button', { name: 'Continue', exact: true }).click();
      const brachioArrival = await checkGroveDialogue(page, 'arrival', 1, 'Brachiosaurus', viewport);
      await page.getByRole('button', { name: 'Let’s Collect Berries!', exact: true }).click();
      const brachioIntro = await checkGroveDialogue(page, 'intro', 0, 'Brachiosaurus', viewport);
      assert.match(await page.locator('.grove-line').textContent(), /16 berries.*5 red berries and 7 blue berries/);
      await page.getByRole('button', { name: 'Continue', exact: true }).click();
      const trexIntro = await checkGroveDialogue(page, 'intro', 1, 'T-Rex', viewport);
      assert.ok(brachioArrival - trexArrival >= width * .06, `${viewport} arrival speaker separation`);
      assert.ok(brachioIntro - trexIntro >= width * .06, `${viewport} introduction speaker separation`);
      assert.deepEqual(await checkComposition(page, backgroundSelector), [], `${viewport} introduction layout`);
    }
    // Confirm the guard detects the exact regression: an image starting below the header.
    const background = page.locator(backgroundSelector);
    await background.evaluate(el => { el.style.top = '100px'; el.style.height = 'calc(100% - 100px)'; });
    assert.ok((await checkComposition(page, backgroundSelector)).includes('Background does not cover the viewport'), 'guard must detect a shortened background');
    if (!bridge) {
      await background.evaluate(el => el.removeAttribute('style'));
      await page.getByRole('button', { name: 'Continue', exact: true }).click();
      assert.match(await page.locator('.grove-learning .gameplay-context').textContent(), /5 red berries and 7 blue berries/);
    }
    assert.deepEqual(errors, [], `${width}x${height} page errors`);
    await context.close();
  }
  console.log(`Full-screen ${bridge ? 'bridge' : 'Berry Grove'} story: ${viewports.length} viewports passed; shortened-background regression detected.`);
} finally {
  await browser.close();
}

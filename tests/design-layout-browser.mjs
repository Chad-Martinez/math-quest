// Objective guard for scenes explicitly approved as full-screen illustrated stories.
// A passing geometry check does not replace visual review against the approved art.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { chapterKey, emptyAttempt } from '../js/chapter.js';
import { newBridgeBeat } from '../js/triceratops-state.js';

const { chromium, webkit } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'playwright');
const engine = process.env.CHAPTER_BROWSER === 'webkit' ? webkit : chromium;
const browser = await engine.launch({ executablePath: process.env.CHAPTER_BROWSER_PATH || undefined });
const base = process.env.CHAPTER_URL || 'http://127.0.0.1:8428/math-quest/';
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
try {
  const bridge = process.env.CHECK_BRIDGE_STORY === '1';
  const backgroundSelector = bridge ? '.bridge-frame' : '.grove-background';
  for (const [width, height] of sizes) {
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
    assert.deepEqual(errors, [], `${width}x${height} page errors`);
    // Confirm the guard detects the exact regression: an image starting below the header.
    await page.locator(backgroundSelector).evaluate(el => { el.style.top = '100px'; el.style.height = 'calc(100% - 100px)'; });
    assert.ok((await checkComposition(page, backgroundSelector)).includes('Background does not cover the viewport'), 'guard must detect a shortened background');
    await context.close();
  }
  console.log(`Full-screen ${bridge ? 'bridge' : 'Berry Grove'} story: 4 viewports passed; shortened-background regression detected.`);
} finally {
  await browser.close();
}

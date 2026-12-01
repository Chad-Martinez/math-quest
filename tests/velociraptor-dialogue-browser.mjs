import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { chapterKey, emptyAttempt } from '../js/chapter.js';

const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'playwright');
const browser = await chromium.launch({ executablePath: process.env.CHAPTER_BROWSER_PATH });
const base = process.env.CHAPTER_URL || 'http://127.0.0.1:8428/math-quest/';
const images = process.env.CHAPTER_SCREENSHOTS;
try {
  for (const [width, height] of [[1366, 1024], [1194, 834], [1024, 768], [1440, 900], [820, 1180], [390, 844], [844, 390]]) {
    for (const [phase, line] of [['arrival', 1], ['intro', 0], ['clue', 0], ['clue', 2]]) {
      const context = await browser.newContext({ viewport: { width, height }, reducedMotion: 'reduce', hasTouch: true });
      const fixture = { version: 1, autoBreak: true, runs: 0, badge: false, run: {
        seed: 2026, scene: 'footprints', trailVariant: 0,
        outcomes: ['independent', phase === 'clue' ? 'independent' : null, null, null, null],
        attempt: { ...emptyAttempt(), trail: { phase, line } },
      } };
      await context.addInitScript(({ key, fixture }) => localStorage.setItem(key, JSON.stringify(fixture)), { key: chapterKey, fixture });
      const page = await context.newPage();
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      await page.goto(base);
      await page.getByRole('button', { name: 'Continue Adventure', exact: true }).click();
      await page.locator(`.trail-stage[data-beat="${phase}"][data-line="${line}"]`).waitFor();
      await page.locator('.trail-raptor').evaluate(img => img.decode());
      const rects = await page.evaluate(() => {
        const rect = selector => { const r = document.querySelector(selector).getBoundingClientRect(); return { left: r.left, right: r.right, top: r.top, bottom: r.bottom }; };
        return { bubble: rect('.grove-bubble'), actor: rect('.trail-raptor'), bar: rect('.grove-bar'), action: rect('.grove-narrative-action') };
      });
      const { bubble, actor, bar, action } = rects;
      assert.ok(bubble.left >= 0 && bubble.right <= width, `${phase} ${line} ${width}x${height}: bubble in viewport`);
      assert.ok(bubble.right <= actor.left, `${phase} ${line} ${width}x${height}: bubble left of raptor (${JSON.stringify(rects)})`);
      assert.ok(bubble.top >= bar.bottom && bubble.bottom <= action.top, `${phase} ${line} ${width}x${height}: bubble clears controls (${JSON.stringify(rects)})`);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
      assert.deepEqual(errors, []);
      if (images) { mkdirSync(images, { recursive: true }); await page.screenshot({ path: join(images, `raptor-${phase}-${line}-${width}x${height}.png`) }); }
      await context.close();
    }
  }
  console.log('Chromium passed Velociraptor dialogue placement checks for four lines across seven viewports.');
} finally { await browser.close(); }

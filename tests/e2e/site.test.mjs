// End-to-end tests of the website, built into a temporary folder.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { chromium } from 'playwright-core';
import { serve } from '../../tools/serve.mjs';
import { buildSite } from '../../tools/build_site.mjs';

const CHROME = process.env.CHROME_PATH || '/usr/bin/google-chrome';
let server, browser, base, out;

test.before(async () => {
  out = buildSite(fs.mkdtempSync(path.join(os.tmpdir(), 'ergopets-site-')));
  server = await serve(0, out);
  base = `http://127.0.0.1:${server.address().port}/index.html`;
  browser = await chromium.launch({ executablePath: CHROME, args: ['--no-sandbox', '--disable-background-networking'] });
});
test.after(async () => { await browser?.close(); server?.close(); fs.rmSync(out, { recursive: true, force: true }); });

async function open(options = {}) {
  const ctx = await browser.newContext({ viewport: { width: 1200, height: 700 }, ...options });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('response', (r) => { if (r.url().startsWith('http://127.0.0.1') && r.status() >= 400) errors.push(`${r.status()} ${r.url()}`); });
  await page.route('https://fonts.googleapis.com/**', (r) => r.abort());
  await page.goto(base);
  await page.waitForSelector('body[data-ready="true"]');
  return { page, ctx, errors };
}
const pets = (page) => page.evaluate(() => window.__site.yard.pets.map((p) => ({ id: p.id, x: p.x, y: p.y, state: p.state, surface: p.surface })));
const screenOf = (page, id) => page.evaluate((petId) => {
  const y = window.__site.yard, c = document.getElementById('yard').getBoundingClientRect();
  const [cx, cy] = y.centre(y.pet(petId)), k = c.width / document.getElementById('yard').width;
  return [c.left + cx * k, c.top + cy * k];
}, id);

for (const width of [1200, 390]) {
  test(`at ${width}px: the whole crew is on screen and nothing scrolls sideways`, async () => {
    const { page, ctx, errors } = await open({ viewport: { width, height: 700 } });
    assert.equal((await pets(page)).length, 5);
    for (const { id } of await pets(page)) {
      const [x, y] = await screenOf(page, id);
      assert.ok(x > 0 && x < width && y < 600, `${id} visible (${x}, ${y})`);
    }
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    assert.deepEqual(errors, []);
    await ctx.close();
  });
}

test('pets follow the pointer', async () => {
  const { page, ctx } = await open();
  await page.mouse.move(1000, 560);
  await page.waitForTimeout(500);
  await page.mouse.move(1010, 560);
  const before = await pets(page);
  await page.waitForTimeout(1500);
  const after = await pets(page);
  const miso = (l) => Math.abs(l.find((p) => p.id === 'miso').x - 1010 / 4);
  assert.ok(miso(after) < miso(before), `${miso(before)} -> ${miso(after)}`);
  await ctx.close();
});

test('clicking a pet pats it, and the ball button throws a ball', async () => {
  const { page, ctx } = await open({ hasTouch: false });
  const [x, y] = await screenOf(page, 'capy');
  await page.evaluate(([cx, cy]) => document.getElementById('hero').dispatchEvent(new MouseEvent('click', { clientX: cx, clientY: cy, bubbles: true })), [x, y]);
  assert.equal(await page.textContent('.pop'), 'Squeak!');
  await page.click('#ball');
  assert.ok(await page.evaluate(() => !!window.__site.yard.ball));
  await ctx.close();
});

test('clips switch, and the night scene wakes', async () => {
  const { page, ctx, errors } = await open();
  await page.click('[data-clip="make"]');
  assert.match(await page.getAttribute('#clip', 'src'), /make\.webp$/);
  await page.waitForFunction(() => document.getElementById('clip').naturalWidth === 760);
  await page.click('#wake');
  assert.equal(await page.textContent('#nap-title'), 'Good morning!');
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('after scrolling stops a pet tumbles down, sees stars, and can be clicked', async () => {
  const { page, ctx, errors } = await open();
  assert.equal(await page.locator('.critter:visible').count(), 0, 'none while the yard is on screen');
  await page.evaluate(() => scrollTo({ top: 900, behavior: 'instant' }));
  const faller = page.locator('.critter:not([data-pet="frog"])');
  await page.waitForSelector('.critter[data-state="dizzy"]', { timeout: 6000 });
  const box = await faller.boundingBox();
  assert.ok(Math.abs(box.y + box.height - 700) < 20, `sits at the bottom (${box.y + box.height})`);
  assert.ok(await page.isVisible('.stars i >> nth=0'));
  await faller.click({ force: true });
  await page.waitForSelector('.critter[data-state="happy"]');
  assert.ok(await page.isVisible('#critters .pop'));
  await page.waitForSelector('.critter:not([data-pet="frog"])', { state: 'detached', timeout: 30000 });
  assert.deepEqual(errors, []);
  await ctx.close();
});

for (const width of [1200, 390]) {
  test(`at ${width}px: the frog climbs the right edge and answers a click`, async () => {
    const { page, ctx } = await open({ viewport: { width, height: 700 } });
    await page.evaluate(() => scrollTo({ top: 900, behavior: 'instant' }));
    const frog = page.locator('.critter[data-pet="frog"]');
    await frog.waitFor();
    const a = await frog.boundingBox();
    await page.waitForTimeout(3500);
    const b = await frog.boundingBox();
    assert.ok(a.x + a.width > width - 12, `on the right edge (${a.x + a.width})`);
    assert.ok(Math.abs(b.y - a.y) > 20, `climbing (${a.y} -> ${b.y})`);
    await frog.click({ force: true });
    assert.match(await page.textContent('#critters .pop'), /Ribbit/);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await ctx.close();
  });
}

test('with reduced motion the pets stay still and clips show a still picture', async () => {
  const { page, ctx } = await open({ reducedMotion: 'reduce' });
  const before = await pets(page);
  await page.waitForTimeout(800);
  assert.deepEqual(await pets(page), before);
  assert.match(await page.evaluate(() => document.getElementById('clip').currentSrc), /work\.png$/);
  await page.evaluate(() => scrollTo(0, 900));
  await page.waitForTimeout(900);
  assert.equal(await page.locator('.critter').count(), 0, 'no tumbling or climbing pets');
  await ctx.close();
});

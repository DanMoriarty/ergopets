// End-to-end tests of the Pet yard pane in headless Chrome with a mocked Office.js.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { serve } from '../../tools/serve.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const MOCK = fs.readFileSync(path.join(HERE, 'office-mock.js'), 'utf8');
const SHOTS = path.join(HERE, '..', '..', 'docs', 'preview');
const CHROME = process.env.CHROME_PATH || '/usr/bin/google-chrome';

let server, browser, base;

test.before(async () => {
  server = await serve(0);
  base = `http://127.0.0.1:${server.address().port}/pane/taskpane.html`;
  browser = await chromium.launch({ executablePath: CHROME, args: ['--no-sandbox', '--disable-background-networking', '--disable-sync', '--no-first-run'] });
});
test.after(async () => { await browser?.close(); server?.close(); });

async function open({ office = true, host = 'Excel', storage = null, width = 340 } = {}) {
  const ctx = await browser.newContext({ viewport: { width, height: 760 }, acceptDownloads: true });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errors.push(m.text()); });
  await page.route('https://fonts.googleapis.com/**', (r) => r.abort());
  await page.route('https://appsforoffice.microsoft.com/**', (r) => (office
    ? r.fulfill({ contentType: 'text/javascript', body: `window.__MOCK_HOST__=${JSON.stringify(host)};\n${MOCK}` })
    : r.fulfill({ contentType: 'text/javascript', body: '' })));
  // seed storage once per test (not again on reloads)
  if (storage) {
    await page.addInitScript((s) => {
      if (!sessionStorage.getItem('seeded')) { localStorage.setItem('ergopets.v1', s); sessionStorage.setItem('seeded', '1'); }
    }, JSON.stringify(storage));
  }
  await page.goto(base);
  await page.waitForSelector('body[data-ready="true"]');
  return { page, ctx, errors };
}

const yardPixels = (page) => page.evaluate(() => {
  const c = document.getElementById('yard');
  const d = c.getContext('2d').getImageData(0, 0, c.width, 50).data;
  let n = 0;
  for (let i = 0; i < d.length; i += 4) {
    const sky = d[i] === 0xBF && d[i + 1] === 0xE3 && d[i + 2] === 0xFF;
    const cloud = d[i] === 255 && d[i + 1] === 255 && d[i + 2] === 255;
    if (!sky && !cloud) n++;
  }
  return n;
});

test('loads in Excel, draws the pets and has no errors', async () => {
  const { page, ctx, errors } = await open();
  assert.equal(await page.evaluate(() => window.__ergopets.mode), 'excel');
  await page.waitForTimeout(300);
  assert.ok(await yardPixels(page) > 300, 'pets should be drawn on the yard');
  await page.screenshot({ path: path.join(SHOTS, 'pane-yard.png') });
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('never reads values, ranges or details, and never writes to the workbook', async () => {
  const { page, ctx } = await open();
  await page.evaluate(() => { window.__mock.fireChange(); window.__mock.fireSelect('Sheet1!$B$7'); });
  await page.waitForTimeout(100);
  const log = await page.evaluate(() => window.__mock.log);
  const allowed = new Set([
    'context.workbook', 'workbook.worksheets', 'worksheets.onChanged', 'worksheets.onSelectionChanged',
    'context.sync', 'selectEvent.address',
  ]);
  const extra = log.filter((k) => !allowed.has(k));
  assert.deepEqual(extra, [], `unexpected Excel access: ${extra.join(', ')}`);
  await ctx.close();
});

test('a worksheet edit wakes napping pets', async () => {
  const { page, ctx } = await open();
  await page.click('#act-nap');
  assert.ok(await page.evaluate(() => window.__ergopets.yard.pets.every((p) => p.state === 'sleep')));
  await page.evaluate(() => window.__mock.fireChange());
  assert.ok(await page.evaluate(() => window.__ergopets.yard.pets.every((p) => p.state !== 'sleep')));
  await ctx.close();
});

test('a selection change sends a pet to peek with the address', async () => {
  const { page, ctx } = await open();
  await page.evaluate(() => { for (const p of window.__ergopets.yard.pets) p.x = 14; });
  await page.evaluate(() => window.__mock.fireSelect('Sheet1!$B$7'));
  const bubble = await page.waitForSelector('.bubble', { timeout: 6000 });
  assert.equal(await bubble.textContent(), 'B7?');
  await page.screenshot({ path: path.join(SHOTS, 'pane-peek.png') });
  await ctx.close();
});

test('clicking a pet pets it and the count is saved', async () => {
  const { page, ctx } = await open();
  await page.click('#act-pause');
  const pos = await page.evaluate(() => {
    const y = window.__ergopets.yard;
    const p = y.pets[0];
    const c = document.getElementById('yard').getBoundingClientRect();
    const sc = c.width / document.getElementById('yard').width;
    return { x: c.left + p.x * sc, y: c.top + (50 - 10) * sc };
  });
  await page.mouse.click(pos.x, pos.y);
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('ergopets.v1')).stats.petCount);
  assert.equal(saved, 1);
  await ctx.close();
});

test('ball and treat buttons work', async () => {
  const { page, ctx } = await open();
  await page.click('#act-ball');
  assert.ok(await page.evaluate(() => !!window.__ergopets.yard.ball));
  await page.waitForTimeout(600);
  await page.screenshot({ path: path.join(SHOTS, 'pane-ball.png') });
  await page.click('#act-treat');
  assert.ok(await page.evaluate(() => window.__ergopets.yard.pets.every((p) => p.state === 'happy')));
  await ctx.close();
});

test('Pets tab: lists the cast and toggles pets in the yard', async () => {
  const { page, ctx } = await open();
  await page.click('button[data-tab="pets"]');
  const names = await page.$$eval('#pet-list li div', (els) => els.map((e) => e.textContent));
  assert.deepEqual(names, ['Swifty Rick', 'Miso', 'Biscuit', 'Capy', 'Pickle']);
  await page.click('#pet-list li[data-pet="frog"]');
  assert.ok(await page.evaluate(() => window.__ergopets.yard.pets.some((p) => p.id === 'frog')));
  await page.click('#pet-list li[data-pet="frog"]');
  assert.ok(await page.evaluate(() => !window.__ergopets.yard.pets.some((p) => p.id === 'frog')));
  await ctx.close();
});

test('Make your pet: presets recolour, add to yard, save as picture', async () => {
  const { page, ctx } = await open();
  await page.click('button[data-tab="pets"]');
  await page.click('.seg button[data-animal="cat"]');
  await page.click('#presets button:has-text("Grey tabby")');
  assert.equal(await page.inputValue('#c-coat'), '#a3a3ad');
  await page.fill('#maker-name', 'Tofu');
  await page.screenshot({ path: path.join(SHOTS, 'pane-maker.png'), fullPage: true });
  const [dl] = await Promise.all([page.waitForEvent('download'), page.click('#maker-save')]);
  assert.equal(dl.suggestedFilename(), 'Tofu.png');
  const file = await dl.path();
  const head = fs.readFileSync(file).subarray(0, 8);
  assert.equal(head.toString('hex'), '89504e470d0a1a0a', 'should be a PNG');
  fs.copyFileSync(file, path.join(SHOTS, 'saved-picture.png'));
  await page.click('#maker-add');
  const st = await page.evaluate(() => window.__ergopets.state);
  assert.equal(st.custom[0].name, 'Tofu');
  assert.equal(st.custom[0].animal, 'cat');
  assert.ok(st.yard.includes(st.custom[0].id));
  assert.ok(await page.evaluate((id) => window.__ergopets.yard.pets.some((p) => p.id === id), st.custom[0].id));
  await ctx.close();
});

test('the yard holds at most 4 pets', async () => {
  const { page, ctx } = await open();
  await page.click('button[data-tab="pets"]');
  await page.click('#pet-list li[data-pet="biscuit"]'); // 4th
  await page.click('#pet-list li[data-pet="frog"]');    // 5th: refused
  assert.equal(await page.evaluate(() => window.__ergopets.state.yard.length), 4);
  assert.match(await page.textContent('#maker-msg'), /fits 4/);
  await ctx.close();
});

test('Wardrobe: free items equip, earned items stay locked', async () => {
  const { page, ctx } = await open();
  await page.click('button[data-tab="wardrobe"]');
  await page.click('#acc-list li[data-acc="flower"]');
  assert.equal(await page.evaluate(() => window.__ergopets.state.equipped.swifty.head), 'flower');
  assert.equal(await page.getAttribute('#acc-list li[data-acc="shades"]', 'aria-disabled'), 'true');
  await page.click('#acc-list li[data-acc="shades"]', { force: true });
  assert.match(await page.textContent('#acc-list li[data-acc="shades"] div'), /7 days in a row/);
  assert.equal(await page.evaluate(() => window.__ergopets.state.equipped.swifty.eyes), undefined);
  await page.screenshot({ path: path.join(SHOTS, 'pane-wardrobe.png'), fullPage: true });
  await ctx.close();
});

test('unlocked earned items can be worn; hats show in the yard', async () => {
  const storage = { stats: { petCount: 150, bestStreak: 9, streak: 9, lastVisit: null }, 
    equipped: { miso: { head: 'party-hat', neck: 'scarf' }, capy: { eyes: 'shades', neck: 'bow-tie' }, swifty: { head: 'flower' } } };
  const { page, ctx, errors } = await open({ storage });
  await page.click('button[data-tab="wardrobe"]');
  assert.equal(await page.getAttribute('#acc-list li[data-acc="shades"]', 'aria-disabled'), 'false');
  assert.equal(await page.getAttribute('#acc-list li[data-acc="scarf"]', 'aria-disabled'), 'false');
  const today = `2020-${String(new Date().getMonth() + 1).padStart(2, '0')}-${String(new Date().getDate()).padStart(2, '0')}`;
  await page.evaluate((d) => { window.__ergopets.state.birthdays.cmade = d; }, today);
  await page.evaluate(() => { window.__ergopets.state.custom.push({ id: 'cmade', name: 'Mochi', animal: 'cat', colours: { coat: '#FFFFFF', ears: '#F48FA0', chest: '#FFFFFF' } }); });
  await page.click('button[data-tab="pets"]');
  await page.click('button[data-tab="wardrobe"]');
  await page.selectOption('#wardrobe-pet', 'cmade');
  assert.equal(await page.getAttribute('#acc-list li[data-acc="party-hat"]', 'aria-disabled'), 'false', 'party hat on Mochi’s birthday');
  await page.selectOption('#wardrobe-pet', 'capy');
  assert.equal(await page.getAttribute('#acc-list li[data-acc="party-hat"]', 'aria-disabled'), 'true', 'no party hat for Capy today');
  await page.click('button[data-tab="yard"]');
  await page.waitForTimeout(300);
  await page.screenshot({ path: path.join(SHOTS, 'pane-outfits.png') });
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('settings persist across a reload', async () => {
  const { page, ctx } = await open();
  await page.click('button[data-tab="settings"]');
  await page.uncheck('#set-reactions');
  await page.check('#set-break');
  await page.selectOption('#set-sleep', '300000');
  await page.reload();
  await page.waitForSelector('body[data-ready="true"]');
  await page.click('button[data-tab="settings"]');
  assert.equal(await page.isChecked('#set-reactions'), false);
  assert.equal(await page.isChecked('#set-break'), true);
  assert.equal(await page.inputValue('#set-sleep'), '300000');
  assert.equal(await page.evaluate(() => window.__ergopets.yard.settings.reactions), false);
  await ctx.close();
});

test('reset needs two clicks', async () => {
  const { page, ctx } = await open({ storage: { stats: { petCount: 42 } } });
  await page.click('button[data-tab="settings"]');
  await page.click('#set-reset');
  assert.equal(await page.evaluate(() => window.__ergopets.state.stats.petCount), 42);
  await Promise.all([page.waitForNavigation(), page.click('#set-reset')]);
  await page.waitForSelector('body[data-ready="true"]');
  assert.equal(await page.evaluate(() => window.__ergopets.state.stats.petCount), 0);
  await ctx.close();
});

test('outside Excel it runs as a demo with a note', async () => {
  const { page, ctx, errors } = await open({ office: false });
  assert.equal(await page.evaluate(() => window.__ergopets.mode), 'browser');
  assert.match(await page.textContent('#mode-note'), /Demo mode/);
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('old Excel without the events API: reactions note, no crash', async () => {
  const { page, ctx, errors } = await open();
  await ctx.close();
  const c2 = await browser.newContext();
  const p2 = await c2.newPage();
  await p2.route('https://fonts.googleapis.com/**', (r) => r.abort());
  await p2.route('https://appsforoffice.microsoft.com/**', (r) => r.fulfill({ contentType: 'text/javascript', body: `window.__MOCK_SUPPORTED__=false;\n${MOCK}` }));
  await p2.goto(base);
  await p2.waitForSelector('body[data-ready="true"]');
  assert.equal(await p2.evaluate(() => window.__ergopets.mode), 'excel-no-events');
  assert.deepEqual(errors, []);
  await c2.close();
});

test('wide pane uses 3x pixels', async () => {
  const { page, ctx } = await open({ width: 520 });
  const ratio = await page.evaluate(() => {
    const c = document.getElementById('yard');
    return c.getBoundingClientRect().height / c.height;
  });
  assert.equal(Math.round(ratio), 3);
  await page.screenshot({ path: path.join(SHOTS, 'pane-wide.png') });
  await ctx.close();
});

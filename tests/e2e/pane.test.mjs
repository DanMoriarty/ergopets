// End-to-end tests of the ErgoPets pane in headless Chrome with a mocked Office.js.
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
const DAY = { settings: { scene: 'day' } };
const hour = (h, code, t) => ({ time: new Date(Date.now() + h * 3600e3).toISOString(),
  data: { instant: { details: { air_temperature: t } }, next_1_hours: { summary: { symbol_code: code } }, next_6_hours: { details: { precipitation_amount: 2.4 } } } });
const RELAY_RAIN = { properties: { timeseries: [hour(0, 'rain', 18), hour(1, 'rain', 19), hour(2, 'heavyrain', 17)] } };

let server, browser, base;

test.before(async () => {
  server = await serve(0);
  base = `http://127.0.0.1:${server.address().port}/pane/taskpane.html`;
  browser = await chromium.launch({ executablePath: CHROME, args: ['--no-sandbox', '--disable-background-networking', '--disable-sync', '--no-first-run'] });
});
test.after(async () => { await browser?.close(); server?.close(); });

async function open({ office = true, prelude = '', storage = DAY, width = 340, height = 640, query = '', relayReply = RELAY_RAIN } = {}) {
  const ctx = await browser.newContext({ viewport: { width, height }, acceptDownloads: true });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errors.push(m.text()); });
  await page.route('https://fonts.googleapis.com/**', (r) => r.abort());
  await page.route('https://appsforoffice.microsoft.com/**', (r) => r.fulfill({ contentType: 'text/javascript', body: office ? `${prelude}\n${MOCK}` : '' }));
  const relayCalls = [];
  await page.route('https://ergopets-weather.d-moriarty.workers.dev/**', (r) => { relayCalls.push(r.request().url()); r.fulfill({ contentType: 'application/json', body: JSON.stringify(relayReply) }); });
  if (storage) {
    await page.addInitScript((s) => {
      if (!sessionStorage.getItem('seeded')) { localStorage.setItem('ergopets.v1', s); sessionStorage.setItem('seeded', '1'); }
    }, JSON.stringify(storage));
  }
  const external = [];
  page.on('request', (r) => { if (/api\.met\.no|open-meteo|geolocation/.test(r.url())) external.push(r.url()); });
  await page.goto(base + query);
  await page.waitForSelector('body[data-ready="true"]');
  return { page, ctx, errors, external, relayCalls };
}

const app = (page, view) => page.click(`#view-home [data-open="${view}"]`);
const phone = async (page) => { if (await page.isHidden('#phone')) await page.click('#leaf'); };
/** Run the engine fast inside the page. */
const tick = (page, ms) => page.evaluate((m) => { const y = window.__ergopets.yard; for (let t = 0; t < m; t += 20) y.update(20); }, ms);

test('the whole pane is the yard: pets drawn, chip and leaf button shown, no errors', async () => {
  const { page, ctx, errors } = await open();
  assert.equal(await page.evaluate(() => window.__ergopets.mode), 'excel');
  const box = await page.evaluate(() => {
    const c = document.getElementById('yard').getBoundingClientRect();
    return { w: c.width, h: c.height, vw: innerWidth, vh: innerHeight };
  });
  assert.equal(box.w, box.vw);
  assert.equal(box.h, box.vh);
  assert.ok(await page.isVisible('#chip'));
  assert.ok(await page.isVisible('#leaf'));
  assert.ok(await page.isHidden('#phone'));
  await page.waitForTimeout(400);
  await page.screenshot({ path: path.join(SHOTS, 'pane-day.png') });
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('never reads values, ranges or details, and never writes to the workbook', async () => {
  const { page, ctx } = await open();
  await page.evaluate(() => { window.__mock.fireChange(); window.__mock.fireSelect('Sheet1!$B$7'); });
  await page.waitForTimeout(100);
  const log = await page.evaluate(() => window.__mock.log);
  const allowed = new Set(['context.workbook', 'workbook.worksheets', 'worksheets.onChanged', 'worksheets.onSelectionChanged', 'context.sync', 'selectEvent.address']);
  const extra = log.filter((k) => !allowed.has(k));
  assert.deepEqual(extra, [], `unexpected Excel access: ${extra.join(', ')}`);
  await ctx.close();
});

test('nap from the PetPhone, then an edit wakes everyone with a ! emote', async () => {
  const { page, ctx } = await open();
  await phone(page);
  await page.click('#act-nap');
  assert.ok(await page.isHidden('#phone'), 'actions close the phone');
  assert.ok(await page.evaluate(() => window.__ergopets.yard.pets.every((p) => p.state === 'sleep')));
  await page.evaluate(() => window.__mock.fireChange());
  const st = await page.evaluate(() => window.__ergopets.yard.pets.map((p) => [p.state, p.emote?.type]));
  assert.ok(st.every(([s, e]) => s !== 'sleep' && e === '!'));
  await ctx.close();
});

test('a selection change sends a pet to the edge with a ? emote, and no words', async () => {
  const { page, ctx } = await open();
  await page.evaluate(() => { for (const p of window.__ergopets.yard.pets) { p.x = 30; p.plan = []; p.state = 'idle'; } });
  await page.evaluate(() => window.__mock.fireSelect('Sheet1!$B$7'));
  await tick(page, 3000);
  const emotes = await page.evaluate(() => window.__ergopets.yard.pets.map((p) => p.emote?.type).filter(Boolean));
  assert.deepEqual(emotes, ['?']);
  assert.equal(await page.$('.bubble'), null);
  await ctx.close();
});

test('clicking a pet pets it: "+1 pat" pop-up with its own sound, count saved', async () => {
  const { page, ctx } = await open();
  await page.evaluate(() => { const y = window.__ergopets.yard; y.paused = true; });
  const pos = await page.evaluate(() => {
    const y = window.__ergopets.yard;
    for (const q of y.pets) { q.surface = 'ground'; q.y = y.groundY; q.x = 20; q.plan = []; q.state = 'idle'; } // everyone else out of the way
    const p = y.pets.find((q) => q.id === 'miso');
    p.x = Math.round(y.width * 0.6); // clear of the bowl and the leaf button
    const [cx, cy] = y.centre(p);
    const k = document.getElementById('yard').getBoundingClientRect().width / document.getElementById('yard').width;
    return { x: cx * k, y: cy * k };
  });
  await page.mouse.click(pos.x, pos.y);
  const pop = await page.waitForSelector('.pop');
  assert.equal(await pop.textContent(), 'Mew! +1 pat');
  assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('ergopets.v1')).stats.petCount), 1);
  await ctx.close();
});

test('ball and treats from the PetPhone', async () => {
  const { page, ctx } = await open();
  await phone(page);
  await page.click('#act-ball');
  assert.ok(await page.evaluate(() => !!window.__ergopets.yard.ball));
  await phone(page);
  await page.click('#act-treat');
  assert.ok(await page.evaluate(() => window.__ergopets.yard.pets.every((p) => p.state === 'happy')));
  await ctx.close();
});

test('PetPhone opens and closes; back and Escape work', async () => {
  const { page, ctx } = await open();
  await page.click('#leaf');
  assert.equal(await page.getAttribute('#leaf', 'aria-expanded'), 'true');
  await page.waitForTimeout(300);
  await page.screenshot({ path: path.join(SHOTS, 'pane-phone.png') });
  await app(page, 'settings');
  assert.equal(await page.textContent('#phone-title'), 'Settings');
  await page.click('#phone-back');
  assert.equal(await page.textContent('#phone-title'), 'PetPhone');
  await page.keyboard.press('Escape');
  assert.ok(await page.isHidden('#phone'));
  await ctx.close();
});

test('My pets: lists the cast with birthdays and toggles pets in and out', async () => {
  const { page, ctx } = await open();
  await phone(page);
  await app(page, 'pets');
  const names = await page.$$eval('#pet-list li div', (els) => els.map((e) => e.textContent));
  assert.deepEqual(names, ['Swifty Rick', 'Miso', 'Biscuit', 'Capy', 'Pickle']);
  assert.match(await page.textContent('#pet-list li[data-pet="capy"] .sub'), /Birthday/);
  await page.click('#pet-list li[data-pet="frog"]');
  assert.ok(await page.evaluate(() => window.__ergopets.yard.pets.some((p) => p.id === 'frog')));
  await page.click('#pet-list li[data-pet="biscuit"]');
  assert.equal(await page.evaluate(() => window.__ergopets.state.yard.length), 4);
  await page.click('#pet-list li[data-pet="biscuit"]');
  await page.click('#pet-list li[data-pet="frog"]');
  assert.ok(await page.evaluate(() => !window.__ergopets.yard.pets.some((p) => p.id === 'frog')));
  await ctx.close();
});

test('the yard holds at most 4 pets', async () => {
  const { page, ctx } = await open();
  await phone(page);
  await app(page, 'pets');
  await page.click('#pet-list li[data-pet="biscuit"]');
  await page.click('#pet-list li[data-pet="frog"]');
  assert.equal(await page.evaluate(() => window.__ergopets.state.yard.length), 4);
  assert.match(await page.textContent('#pets-msg'), /fits 4/);
  await ctx.close();
});

test('Make a pet: presets recolour, save as picture, add to yard', async () => {
  const { page, ctx } = await open();
  await phone(page);
  await app(page, 'maker');
  await page.click('.seg button[data-animal="cat"]');
  await page.click('#presets button:has-text("Grey tabby")');
  assert.equal(await page.inputValue('#c-coat'), '#a3a3ad');
  await page.fill('#maker-name', 'Tofu');
  await page.screenshot({ path: path.join(SHOTS, 'pane-maker.png') });
  const [dl] = await Promise.all([page.waitForEvent('download'), page.click('#maker-save')]);
  assert.equal(dl.suggestedFilename(), 'Tofu.png');
  assert.equal(fs.readFileSync(await dl.path()).subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
  await page.click('#maker-add');
  const st = await page.evaluate(() => window.__ergopets.state);
  assert.equal(st.custom[0].name, 'Tofu');
  assert.ok(st.yard.includes(st.custom[0].id));
  assert.ok(st.birthdays[st.custom[0].id]);
  await ctx.close();
});

test('Wardrobe: free items equip; earned, seasonal and birthday rules hold', async () => {
  const storage = { ...DAY, stats: { petCount: 150, bestStreak: 9, streak: 9, lastVisit: null },
    custom: [{ id: 'cmade', name: 'Mochi', animal: 'cat', colours: { coat: '#FFFFFF', ears: '#F48FA0', chest: '#FFFFFF' } }],
    birthdays: { cmade: `2020-${String(new Date().getMonth() + 1).padStart(2, '0')}-${String(new Date().getDate()).padStart(2, '0')}` } };
  const { page, ctx, errors } = await open({ storage });
  await phone(page);
  await app(page, 'wardrobe');
  await page.selectOption('#wardrobe-pet', 'swifty');
  await page.click('#acc-list li[data-acc="flower"]');
  assert.equal(await page.evaluate(() => window.__ergopets.state.equipped.swifty.head), 'flower');
  assert.equal(await page.getAttribute('#acc-list li[data-acc="shades"]', 'aria-disabled'), 'false');
  assert.equal(await page.getAttribute('#acc-list li[data-acc="scarf"]', 'aria-disabled'), 'false');
  assert.equal(await page.getAttribute('#acc-list li[data-acc="party-hat"]', 'aria-disabled'), 'true');
  await page.selectOption('#wardrobe-pet', 'cmade');
  assert.equal(await page.getAttribute('#acc-list li[data-acc="party-hat"]', 'aria-disabled'), 'false', 'party hat on Mochi’s birthday');
  assert.match(await page.textContent('#chip-note'), /Happy birthday, Mochi!/);
  await page.screenshot({ path: path.join(SHOTS, 'pane-wardrobe.png') });
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('fresh install: shades and scarf are locked with a reason', async () => {
  const { page, ctx } = await open();
  await phone(page);
  await app(page, 'wardrobe');
  assert.equal(await page.getAttribute('#acc-list li[data-acc="shades"]', 'aria-disabled'), 'true');
  assert.match(await page.textContent('#acc-list li[data-acc="shades"] .sub'), /7 days in a row/);
  await page.click('#acc-list li[data-acc="shades"]', { force: true });
  assert.equal(await page.evaluate(() => window.__ergopets.state.equipped.swifty?.eyes), undefined);
  await ctx.close();
});

test('the chip, leaf button and open phone are perches; a cat climbs the wall to the chip', async () => {
  const { page, ctx } = await open({ storage: { ...DAY, settings: { scene: 'day', reactions: false } } });
  const ids = await page.evaluate(() => window.__ergopets.yard.perches.map((q) => q.id));
  assert.deepEqual(ids.sort(), ['chip', 'leaf']);
  await phone(page);
  await page.waitForTimeout(50);
  assert.ok(await page.evaluate(() => window.__ergopets.yard.perches.some((q) => q.id === 'phone')));
  await page.click('#phone-close');
  const result = await page.evaluate(() => {
    const y = window.__ergopets.yard;
    const p = y.pets.find((q) => q.id === 'miso');
    const chip = y.perch('chip');
    y.go(p, y.route(p, 'chip', (chip.x0 + chip.x1) / 2));
    const seen = new Set();
    for (let i = 0; i < 4000 && p.surface !== 'chip'; i++) { y.update(20); for (const q of y.pets) if (q !== p) q.state = 'idle'; seen.add(p.surface); }
    return { surface: p.surface, walls: [...seen].filter((s) => s.startsWith('wall')) };
  });
  assert.equal(result.surface, 'chip');
  assert.deepEqual(result.walls, ['wallL']);
  // freeze one pet halfway up the right wall for the screenshot
  await page.evaluate(() => {
    const y = window.__ergopets.yard;
    y.paused = true;
    const s = y.pets.find((q) => q.id === 'capy');
    s.x = y.width / 2;
    const sw = y.pets.find((q) => q.id === 'swifty');
    sw.surface = 'wallR'; sw.x = y.width; sw.y = y.groundY - 60; sw.dir = -1; sw.state = 'climb'; sw.anim = 'walk';
  });
  await page.waitForTimeout(200);
  await page.screenshot({ path: path.join(SHOTS, 'pane-climb.png') });
  await ctx.close();
});

test('night scenery after dark, with dark UI; day scenery by day', async () => {
  const clear = { properties: { timeseries: [hour(0, 'clearsky_night', 15)] } };
  const { page, ctx } = await open({ storage: { settings: { scene: 'night' } }, relayReply: clear });
  await page.waitForFunction(() => window.__ergopets.weather);
  assert.equal(await page.evaluate(() => window.__ergopets.theme), 'night');
  assert.ok(await page.evaluate(() => document.body.classList.contains('theme-dark')));
  await page.waitForTimeout(300);
  await page.screenshot({ path: path.join(SHOTS, 'pane-night.png') });
  await phone(page);
  await page.waitForTimeout(300);
  assert.match(await page.innerHTML('#chip-icon'), /F4E9C8/, 'the moon at night');
  await page.screenshot({ path: path.join(SHOTS, 'pane-night-phone.png') });
  await ctx.close();
  const d = await open();
  assert.equal(await d.page.evaluate(() => window.__ergopets.theme), 'day');
  assert.ok(await d.page.evaluate(() => document.body.classList.contains('theme-light')));
  await d.ctx.close();
});

test('“follow the clock” picks day or night from the local time', async () => {
  const { page, ctx } = await open({ storage: { settings: { scene: 'auto' } } });
  const [theme, hour] = await page.evaluate(() => [window.__ergopets.theme, new Date().getHours()]);
  assert.equal(theme, hour >= 6 && hour < 18 ? 'day' : 'night');
  await ctx.close();
});

test('Office in dark mode gives the UI dark colours even in daytime scenery', async () => {
  const { page, ctx } = await open({ prelude: 'window.__MOCK_THEME__ = "#1F1F1F";' });
  assert.equal(await page.evaluate(() => window.__ergopets.theme), 'day');
  assert.ok(await page.evaluate(() => document.body.classList.contains('theme-dark')));
  await ctx.close();
});

test('settings persist across a reload', async () => {
  const { page, ctx } = await open();
  await phone(page);
  await app(page, 'settings');
  await page.uncheck('#set-reactions');
  await page.check('#set-break');
  await page.uncheck('#set-climb');
  await page.selectOption('#set-sleep', '300000');
  await page.selectOption('#set-scene', 'night');
  await page.selectOption('#set-size', '2');
  await page.reload();
  await page.waitForSelector('body[data-ready="true"]');
  const s = await page.evaluate(() => window.__ergopets.state.settings);
  assert.equal(s.reactions, false);
  assert.equal(s.breakNudge, true);
  assert.equal(s.climbing, false);
  assert.equal(s.sleepAfterMs, 300000);
  assert.equal(s.scene, 'night');
  assert.equal(s.petSize, 2);
  assert.equal(await page.evaluate(() => window.__ergopets.yard.settings.climbing), false);
  const ratio = await page.evaluate(() => innerWidth / document.getElementById('yard').width);
  assert.ok(Math.abs(ratio - 2) < 0.1, `big pets double the pixel size (got ${ratio})`);
  await ctx.close();
});

test('reset needs two clicks', async () => {
  const { page, ctx } = await open({ storage: { ...DAY, stats: { petCount: 42 } } });
  await phone(page);
  await app(page, 'settings');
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
  const { page, ctx, errors } = await open({ prelude: 'window.__MOCK_SUPPORTED__ = false;' });
  assert.equal(await page.evaluate(() => window.__ergopets.mode), 'excel-no-events');
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('a resized pane keeps every pet inside', async () => {
  const { page, ctx } = await open({ width: 520, height: 800 });
  await page.setViewportSize({ width: 300, height: 500 });
  await page.waitForTimeout(200);
  const ok = await page.evaluate(() => {
    const y = window.__ergopets.yard;
    return y.pets.every((p) => p.x >= 0 && p.x <= y.width && p.y <= y.groundY);
  });
  assert.ok(ok);
  await ctx.close();
});

test('live weather comes only from our relay, for the time-zone city, and shows in the chip and card', async () => {
  const { page, ctx, external, relayCalls } = await open();
  await page.waitForFunction(() => window.__ergopets.weather);
  assert.deepEqual(external, [], 'nothing goes straight to MET or Open-Meteo');
  assert.equal(relayCalls.length, 1);
  assert.match(relayCalls[0], /^https:\/\/ergopets-weather\.d-moriarty\.workers\.dev\/forecast\?lat=-?\d+(\.\d)?&lon=-?\d+(\.\d)?$/);
  assert.equal(await page.evaluate(() => window.__ergopets.weather.kind), 'rain');
  await page.click('#chip-icon');
  assert.match(await page.textContent('#weather-card'), /Rain.*from your time zone.*MET Norway/s);
  await page.mouse.click(200, 300);
  assert.ok(await page.isHidden('#weather-card'), 'clicking elsewhere closes it');
  await page.reload();
  await page.waitForFunction(() => window.__ergopets?.weather);
  assert.equal(relayCalls.length, 1, 'served from the 3-hour cache after a reload');
  await ctx.close();
});

test('weather switched off: no requests, the card says how to turn it on', async () => {
  const { page, ctx, relayCalls } = await open({ storage: { settings: { scene: 'day', weather: false } } });
  await page.waitForTimeout(400);
  assert.equal(relayCalls.length, 0);
  await page.click('#chip-icon');
  assert.match(await page.textContent('#weather-card'), /Local weather is off/);
  await ctx.close();
});

test('relay down: the yard carries on without weather', async () => {
  const { page, ctx, errors } = await open({ relayReply: { nope: true } });
  await page.waitForTimeout(500);
  assert.equal(await page.evaluate(() => window.__ergopets.weather), null);
  assert.deepEqual(errors, []);
  await ctx.close();
});

for (const kind of ['rain', 'snow', 'partly', 'storm', 'fog']) {
  test(`weather in the yard: ${kind}`, async () => {
    const { page, ctx, errors } = await open({ query: `?weather=${kind}` });
    await page.waitForTimeout(700);
    assert.equal(await page.evaluate(() => window.__ergopets.weather.kind), kind);
    await page.click('#chip-icon');
    await page.waitForTimeout(250);
    const text = await page.textContent('#weather-card');
    assert.match(text, /High .*Low .*Rain/);
    await page.screenshot({ path: path.join(SHOTS, `pane-weather-${kind}.png`) });
    assert.deepEqual(errors, []);
    await ctx.close();
  });
}

test('tapping the bowl fills it and rings it; the pets come and eat', async () => {
  const { page, ctx } = await open({ storage: { ...DAY, settings: { scene: 'day', reactions: false } } });
  const pt = await page.evaluate(() => {
    const r = window.__ergopets.bowlRect();
    const k = document.getElementById('yard').getBoundingClientRect().width / document.getElementById('yard').width;
    for (const p of window.__ergopets.yard.pets) { p.x = window.__ergopets.yard.width - 20; p.plan = []; p.state = 'idle'; p.surface = 'ground'; p.y = window.__ergopets.yard.groundY; }
    return { x: (r.x + r.w / 2) * k, y: (r.y + r.h / 2) * k };
  });
  await page.mouse.click(pt.x, pt.y);
  assert.equal(await page.textContent('.pop'), 'Bowl filled');
  assert.equal(await page.evaluate(() => window.__ergopets.yard.bowl.food), 4);
  await page.waitForTimeout(150);
  await page.screenshot({ path: path.join(SHOTS, 'pane-bowl.png') });
  await tick(page, 30000); // Capy is a slow walker
  const food = await page.evaluate(() => window.__ergopets.yard.bowl.food);
  assert.equal(food, 1, 'three pets each ate a serving');
  await ctx.close();
});

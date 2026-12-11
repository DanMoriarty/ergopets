import test from 'node:test';
import assert from 'node:assert/strict';
import { Yard, makeRng, EDGE } from '../../src/engine/yard.js';
import { ACCESSORIES, newStats, recordVisit, isUnlocked } from '../../src/engine/progress.js';

const anims = { cat: { idle: 4, walk: 4, happy: 4, sleep: 3 }, swift: { idle: 4, walk: 4, happy: 4, sleep: 3, fly: 4 } };
const durations = { idle: [500, 300, 500, 150], walk: [160], happy: [140], sleep: [700], fly: [110] };

function yard(opts = {}) {
  return new Yard({ width: 160, height: 200, anims, durations, flyers: { swift: true }, nonClimbers: { capy: true }, rng: makeRng(42), ...opts });
}
function run(y, ms, step = 50) { for (let t = 0; t < ms; t += step) y.update(step); }

test('pets nap after the idle timeout and wake on an edit', () => {
  const y = yard({ settings: { sleepAfterMs: 5000 } });
  const p = y.addPet({ id: 'm', kind: 'cat' });
  run(y, 6000);
  // may be mid-walk when the timeout passes; it sleeps on its next idle tick
  run(y, 8000);
  assert.equal(p.state, 'sleep');
  y.onEdit();
  assert.equal(p.state, 'happy');
  run(y, 1500);
  assert.notEqual(p.state, 'sleep');
});

test('reactions off: no sleeping, edits do nothing', () => {
  const y = yard({ settings: { sleepAfterMs: 1000, reactions: false } });
  const p = y.addPet({ id: 'm', kind: 'cat' });
  run(y, 10000);
  assert.notEqual(p.state, 'sleep');
});

test('selection peek: a pet walks to the grid edge, faces it and shows a ? emote (no words)', () => {
  const y = yard();
  const p = y.addPet({ id: 'm', kind: 'cat' });
  p.x = 120;
  y.onSelect('Sheet1!$B$7');
  let t = 0;
  while (!p.emote && t < 10000) { y.update(20); t += 20; }
  assert.equal(p.emote?.type, '?');
  assert.equal(p.dir, -1);
  assert.equal(p.x, EDGE);
  assert.equal(y.snapshot().pets[0].emote, '?');
});

test('selection peeks are rate-limited', () => {
  const y = yard();
  const p = y.addPet({ id: 'm', kind: 'cat' });
  p.x = 120;
  y.onSelect('A1');
  y.setState(p, 'idle'); p.plan = [];
  y.onSelect('A2');
  assert.equal(p.state, 'idle');
});

test('waking on an edit shows a ! emote', () => {
  const y = yard();
  const p = y.addPet({ id: 'm', kind: 'cat' });
  y.nap();
  y.onEdit();
  assert.equal(p.emote?.type, '!');
});

test('petting makes a pet happy, adds a heart and emits petted', () => {
  const y = yard();
  const p = y.addPet({ id: 'm', kind: 'cat' });
  let n = 0;
  let where = null;
  y.on('petted', (e) => { n++; where = e; });
  y.petPet('m');
  assert.ok(where && typeof where.x === 'number', 'petted reports where, for the +1 pop-up');
  assert.equal(p.state, 'happy');
  assert.equal(n, 1);
  assert.equal(y.snapshot().effects[0].type, 'heart');
  run(y, 1500);
  assert.notEqual(p.state, 'happy');
});

test('hit test finds the pet under the pointer', () => {
  const y = yard();
  const p = y.addPet({ id: 'm', kind: 'cat' });
  p.x = 50;
  assert.equal(y.petAt(55, y.groundY - 10)?.id, 'm');
  assert.equal(y.petAt(90, y.groundY - 10), null);
});

test('ball falls, bounces, settles and gets chased and kicked', () => {
  const y = yard();
  const p = y.addPet({ id: 'm', kind: 'cat' });
  let kicks = 0;
  y.on('kick', () => kicks++);
  y.throwBall();
  run(y, 12000, 20);
  assert.ok(kicks >= 1, 'pet should reach and kick the ball');
  assert.ok(y.ball === null || (y.ball.x >= 3 && y.ball.x <= 157));
});

test('the ball is put away after 25 s', () => {
  const y = yard();
  y.throwBall();
  run(y, 26000);
  assert.equal(y.ball, null);
});

test('swifts fly for long trips and walk for short ones', () => {
  const y = yard();
  const p = y.addPet({ id: 's', kind: 'swift' });
  p.x = 10;
  y.setPerches([{ id: 'leaf', x0: 120, x1: 150, y: 100 }]);
  y.go(p, y.route(p, 'leaf', 135));
  assert.equal(p.anim, 'fly');
  y.update(20000);
  for (let i = 0; i < 400; i++) y.update(20);
  assert.ok(['leaf', 'ground'].includes(p.surface));
});

test('nap puts everyone to sleep; a thrown ball wakes them', () => {
  const y = yard();
  y.addPet({ id: 'a', kind: 'cat' });
  y.addPet({ id: 'b', kind: 'cat' });
  y.nap();
  assert.ok(y.pets.every((p) => p.state === 'sleep'));
  y.throwBall();
  assert.ok(y.pets.every((p) => p.state !== 'sleep'));
});

test('break nudge only when enabled, and it is a signal, not speech', () => {
  const off = yard({ settings: { breakEveryMs: 1000 } });
  off.addPet({ id: 'a', kind: 'cat' });
  let n = 0;
  off.on('break', () => n++);
  for (let i = 0; i < 60; i++) off.update(50);
  assert.equal(n, 0);
  const on = yard({ settings: { breakNudge: true, breakEveryMs: 1000 } });
  on.addPet({ id: 'a', kind: 'cat' });
  on.on('break', () => n++);
  for (let i = 0; i < 62; i++) on.update(50);
  assert.ok(n >= 2);
});

test('paused yards do not advance', () => {
  const y = yard();
  const p = y.addPet({ id: 'a', kind: 'cat' });
  const x = p.x;
  y.paused = true;
  run(y, 10000);
  assert.equal(p.x, x);
});

test('animation frames cycle within the frame count', () => {
  const y = yard();
  const p = y.addPet({ id: 'a', kind: 'cat' });
  y.setState(p, 'sleep');
  for (let i = 0; i < 100; i++) { y.update(97); assert.ok(p.frame < 3); }
});

test('pets stay inside the yard', () => {
  const y = yard();
  y.setPerches([{ id: 'chip', x0: 4, x1: 80, y: 40 }, { id: 'leaf', x0: 130, x1: 156, y: 150 }]);
  for (let i = 0; i < 4; i++) y.addPet({ id: 'p' + i, kind: i % 2 ? 'cat' : 'swift' });
  y.throwBall();
  for (let t = 0; t < 60000; t += 33) {
    y.update(33);
    for (const p of y.pets) {
      assert.ok(p.x >= 0 && p.x <= 160, `x=${p.x}`);
      assert.ok(p.y >= 0 && p.y <= y.groundY, `y=${p.y}`);
      if (p.surface === 'ground') assert.ok(p.x >= EDGE && p.x <= 160 - EDGE);
    }
  }
});

test('visit streaks and unlocks', () => {
  let s = newStats();
  for (let d = 1; d <= 7; d++) s = recordVisit(s, new Date(2026, 0, d));
  assert.equal(s.streak, 7);
  s = recordVisit(s, new Date(2026, 0, 7)); // same day twice
  assert.equal(s.streak, 7);
  s = recordVisit(s, new Date(2026, 0, 9)); // a gap resets
  assert.equal(s.streak, 1);
  assert.equal(s.bestStreak, 7);
  const byId = Object.fromEntries(ACCESSORIES.map((a) => [a.id, a]));
  const june = new Date(2026, 5, 1);
  assert.ok(!isUnlocked(byId['party-hat'], s, june, {}));
  assert.ok(!isUnlocked(byId['party-hat'], s, june, { birthday: '2026-03-14' }));
  assert.ok(isUnlocked(byId['party-hat'], s, new Date(2027, 2, 14), { birthday: '2026-03-14' }));
  assert.ok(!isUnlocked(byId['party-hat'], s, new Date(2026, 2, 14), { birthday: '2026-03-14' }), 'not on the day the pet was made');
  assert.ok(isUnlocked(byId.flower, s, june));
  assert.ok(isUnlocked(byId.shades, s, june));
  assert.ok(!isUnlocked(byId.scarf, { petCount: 99 }, june));
  assert.ok(isUnlocked(byId.scarf, { petCount: 100 }, june));
  assert.ok(!isUnlocked(byId['santa-hat'], s, june));
  assert.ok(isUnlocked(byId['santa-hat'], s, new Date(2026, 11, 3)));
});

test('month boundary streak', () => {
  let s = newStats();
  s = recordVisit(s, new Date(2026, 0, 31));
  s = recordVisit(s, new Date(2026, 1, 1));
  assert.equal(s.streak, 2);
});

test('climbers reach a perch by the wall and come back down', () => {
  const y = yard({ settings: { reactions: false } });
  y.setPerches([{ id: 'chip', x0: 6, x1: 80, y: 40 }]);
  const p = y.addPet({ id: 'm', kind: 'cat' });
  p.x = 100;
  y.go(p, y.route(p, 'chip', 50));
  const seen = new Set();
  for (let i = 0; i < 2000 && p.surface !== 'chip'; i++) { y.update(20); seen.add(p.surface); }
  assert.ok(seen.has('wallL'), 'climbs the left wall');
  assert.equal(p.surface, 'chip');
  assert.equal(p.y, 40);
  y.go(p, y.route(p, 'ground', 120));
  for (let i = 0; i < 3000 && !(p.surface === 'ground' && p.state === 'idle'); i++) y.update(20);
  assert.equal(p.surface, 'ground');
  assert.equal(p.y, y.groundY);
});

test('capybaras do not climb; the climbing setting turns it off for everyone', () => {
  const y = yard({ settings: { reactions: false } });
  y.setPerches([{ id: 'chip', x0: 6, x1: 80, y: 40 }]);
  const capy = y.addPet({ id: 'c', kind: 'capy' });
  for (let i = 0; i < 6000; i++) { y.update(50); assert.equal(capy.surface, 'ground'); }
  const off = yard({ settings: { reactions: false, climbing: false } });
  off.setPerches([{ id: 'chip', x0: 6, x1: 80, y: 40 }]);
  const cat = off.addPet({ id: 'm', kind: 'cat' });
  for (let i = 0; i < 6000; i++) { off.update(50); assert.ok(['ground'].includes(cat.surface)); }
});

test('a perch that disappears drops its pets safely to the ground', () => {
  const y = yard();
  y.setPerches([{ id: 'phone', x0: 20, x1: 140, y: 60 }]);
  const p = y.addPet({ id: 'm', kind: 'cat' });
  y.hop(p, { surface: 'phone', x: 50 });
  assert.equal(p.surface, 'phone');
  y.setPerches([]);
  assert.equal(p.surface, 'ground');
  assert.equal(p.y, y.groundY);
});

test('a moved perch carries its pets with it', () => {
  const y = yard();
  y.setPerches([{ id: 'chip', x0: 6, x1: 80, y: 40 }]);
  const p = y.addPet({ id: 'm', kind: 'cat' });
  y.hop(p, { surface: 'chip', x: 30 });
  y.setPerches([{ id: 'chip', x0: 6, x1: 80, y: 55 }]);
  assert.equal(p.y, 55);
});

test('resizing keeps everyone inside', () => {
  const y = yard();
  const p = y.addPet({ id: 'm', kind: 'cat' });
  p.x = 150;
  y.resize(100, 300);
  assert.ok(p.x <= 100 - EDGE);
  assert.equal(p.y, y.groundY);
});

test('ringing the bowl calls every pet, wakes sleepers, and they eat one serving each', () => {
  const y = yard({ settings: { reactions: false } });
  y.setPerches([{ id: 'chip', x0: 6, x1: 80, y: 40 }]);
  y.setBowl(80);
  const a = y.addPet({ id: 'a', kind: 'cat' });
  const b = y.addPet({ id: 'b', kind: 'swift' });
  const c = y.addPet({ id: 'c', kind: 'cat' });
  y.hop(c, { surface: 'chip', x: 30 });
  a.state = 'sleep';
  let ate = 0, rang = 0;
  y.on('ate', () => ate++);
  y.on('ring', () => rang++);
  y.fillBowl();
  assert.equal(y.bowl.food, 4);
  y.ringBowl();
  assert.equal(rang, 1);
  assert.equal(y.snapshot().bowl.ringing, true);
  for (let i = 0; i < 3000 && ate < 3; i++) y.update(20);
  assert.equal(ate, 3, 'all three pets came and ate');
  assert.equal(y.bowl.food, 1);
  for (const p of [a, b, c]) {
    assert.equal(p.surface, 'ground');
    assert.ok(Math.abs(p.x - 80) <= 30, `near the bowl (x=${p.x})`);
  }
});

test('an empty bowl gets a puzzled look, not a meal', () => {
  const y = yard({ settings: { reactions: false } });
  y.setBowl(60);
  const p = y.addPet({ id: 'a', kind: 'cat' });
  p.x = 60;
  y.ringBowl();
  for (let i = 0; i < 200 && !p.emote; i++) y.update(20);
  assert.equal(p.emote?.type, '?');
  assert.equal(y.bowl.food, 0);
});

test('the ball does not distract pets on their way to dinner', () => {
  const y = yard({ settings: { reactions: false } });
  y.setBowl(40);
  y.fillBowl();
  const p = y.addPet({ id: 'a', kind: 'cat' });
  p.x = 140;
  y.ringBowl();
  y.throwBall();
  let ate = 0;
  y.on('ate', () => ate++);
  for (let i = 0; i < 1500 && !ate; i++) y.update(20);
  assert.equal(ate, 1);
});

test('follow: awake pets gather round a spot without stacking, sleepers stay put', () => {
  const y = yard({ settings: { reactions: false } });
  const a = y.addPet({ id: 'a', kind: 'cat' });
  const b = y.addPet({ id: 'b', kind: 'cat' });
  const c = y.addPet({ id: 'c', kind: 'cat' });
  a.x = 20; b.x = 140; c.x = 100;
  y.setState(c, 'sleep');
  y.follow(80);
  run(y, 5000, 20);
  assert.ok(Math.abs(a.x - 64) < 2, `a at ${a.x}`);
  assert.ok(Math.abs(b.x - 96) < 2, `b at ${b.x}`);
  assert.equal(c.x, 100);
  assert.equal(c.state, 'sleep');
});

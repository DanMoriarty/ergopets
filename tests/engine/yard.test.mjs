import test from 'node:test';
import assert from 'node:assert/strict';
import { Yard, makeRng, shortAddress } from '../../src/engine/yard.js';
import { ACCESSORIES, newStats, recordVisit, isUnlocked } from '../../src/engine/progress.js';

const anims = { cat: { idle: 4, walk: 4, happy: 4, sleep: 3 }, swift: { idle: 4, walk: 4, happy: 4, sleep: 3, fly: 4 } };
const durations = { idle: [500, 300, 500, 150], walk: [160], happy: [140], sleep: [700], fly: [110] };

function yard(opts = {}) {
  const y = new Yard({ width: 160, anims, durations, flyers: { swift: true }, rng: makeRng(42), ...opts });
  return y;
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

test('selection peek walks a pet to the grid edge, faces left and shows the address', () => {
  const y = yard();
  const p = y.addPet({ id: 'm', kind: 'cat' });
  p.x = 120;
  y.onSelect('Sheet1!$B$7');
  assert.equal(p.state, 'walk');
  let t = 0;
  while (!p.bubble && t < 10000) { y.update(20); t += 20; }
  assert.ok(p.bubble, 'pet should arrive and show a bubble');
  assert.equal(y.snapshot().pets[0].dir, -1);
  assert.ok(p.x <= 16);
  assert.equal(p.bubble.text, 'B7?');
});

test('selection peeks are rate-limited', () => {
  const y = yard();
  const p = y.addPet({ id: 'm', kind: 'cat' });
  p.x = 120;
  y.onSelect('A1');
  y.setState(p, 'idle');
  y.onSelect('A2');
  assert.equal(p.state, 'idle');
});

test('the peek bubble shows the address', () => {
  const y = yard();
  const p = y.addPet({ id: 'm', kind: 'cat' });
  p.x = 14;
  y.onSelect('Sheet1!$C$12:$D$20');
  run(y, 200, 20);
  assert.equal(y.snapshot().pets[0].bubble, 'C12?');
});

test('shortAddress strips sheet names, $ and ranges', () => {
  assert.equal(shortAddress('Sheet1!$B$7'), 'B7');
  assert.equal(shortAddress("'My sheet'!A1:B2"), 'A1');
  assert.equal(shortAddress(undefined), '');
});

test('petting makes a pet happy, adds a heart and emits petted', () => {
  const y = yard();
  const p = y.addPet({ id: 'm', kind: 'cat' });
  let n = 0;
  y.on('petted', () => n++);
  y.petPet('m');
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
  assert.equal(y.petAt(55, 10)?.id, 'm');
  assert.equal(y.petAt(90, 10), null);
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
  y.walkTo(p, 150);
  assert.equal(p.anim, 'fly');
  y.walkTo(p, p.x + 20);
  assert.equal(p.anim, 'walk');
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

test('break nudge only when enabled', () => {
  const off = yard({ settings: { breakEveryMs: 1000 } });
  off.addPet({ id: 'a', kind: 'cat' });
  let n = 0;
  off.on('break', () => n++);
  run(off, 3000);
  assert.equal(n, 0);
  const on = yard({ settings: { breakNudge: true, breakEveryMs: 1000 } });
  on.addPet({ id: 'a', kind: 'cat' });
  on.on('break', () => n++);
  run(on, 3100);
  assert.ok(n >= 2);
  assert.equal(on.snapshot().pets[0].bubble, 'Stretch break?');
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
  for (let i = 0; i < 4; i++) y.addPet({ id: 'p' + i, kind: i % 2 ? 'cat' : 'swift' });
  y.throwBall();
  for (let t = 0; t < 60000; t += 33) {
    y.update(33);
    for (const p of y.pets) assert.ok(p.x >= 14 && p.x <= 146, `x=${p.x}`);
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

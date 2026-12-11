// The website's yard runs on the add-in's own pet engine and sprite renderer.
import { Yard, makeRng, GROUND_OFFSET } from './lib/engine/yard.js';
import { SpriteBank } from './lib/render/sprites.js';
import { startCritters } from './critters.js';

const $ = (id) => document.getElementById(id);
const CREW = ['capy', 'miso', 'biscuit', 'frog', 'swifty'];
const SOUNDS = { swift: 'Chirp!', cat: 'Mew!', dog: 'Woof!', capybara: 'Squeak!', frog: 'Ribbit!' };
const BALL = ['.KKK.', 'KRRWK', 'KRRRK', 'KWRRK', '.KKK.'];
const HEART = ['.K.K.', 'KRKRK', 'KRRRK', '.KRK.', '..K..'];
const PIX = { K: '#2B1B1E', R: '#E2342D', W: '#FFFFFF' };
const FEET = 44;      // CSS px from the bottom of a scene to the pets' feet
const WORLD_H = 150;
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const scale = () => (innerWidth < 700 ? 3 : 4);

const data = await (await fetch('lib/assets/pets.json')).json();
const bank = new SpriteBank(data);

/** Size a canvas so one world pixel is `scale()` CSS px and feet sit on the scene's ground. */
function fit(canvas) {
  const k = scale();
  canvas.width = Math.ceil(canvas.parentElement.clientWidth / k);
  canvas.height = WORLD_H;
  Object.assign(canvas.style, { width: `${canvas.width * k}px`, height: `${WORLD_H * k}px`, bottom: `${FEET - GROUND_OFFSET * k}px` });
}

function drawPix(ctx, art, x, y) {
  art.forEach((row, r) => [...row].forEach((ch, c) => {
    if (ch === '.') return;
    ctx.fillStyle = PIX[ch];
    ctx.fillRect(Math.round(x) + c, Math.round(y) + r, 1, 1);
  }));
}

function drawPet(ctx, p, width) {
  const states = data.pets[p.kind].states;
  const anim = states[p.anim] ? p.anim : (p.anim === 'fly' ? 'walk' : 'idle');
  const wall = p.surface === 'wallL' || p.surface === 'wallR';
  const mirror = wall ? (p.surface === 'wallL' ? p.dir < 0 : p.dir > 0) : p.dir < 0;
  const { canvas } = bank.frame({ id: p.kind, kind: p.kind }, anim, p.frame, mirror);
  if (!wall) { ctx.drawImage(canvas, Math.round(p.x) - 16, Math.round(p.y) - 30); return; }
  ctx.save();
  ctx.translate(p.surface === 'wallL' ? 14 : width - 14, Math.round(p.y));
  ctx.rotate(p.surface === 'wallL' ? Math.PI / 2 : -Math.PI / 2);
  ctx.drawImage(canvas, -16, -16);
  ctx.restore();
}

// ------------------------------------------------------------------ top yard
const canvas = $('yard');
fit(canvas);
const anims = {}, speeds = {}, flyers = {}, nonClimbers = {};
for (const [id, p] of Object.entries(data.pets)) {
  anims[id] = Object.fromEntries(Object.entries(p.states).map(([s, f]) => [s, f.length]));
  speeds[id] = p.speed;
  if (p.canFly) flyers[id] = true;
  if (p.animal === 'capybara') nonClimbers[id] = true;
}
const yard = new Yard({ width: canvas.width, height: WORLD_H, anims, durations: data.durations, speeds, flyers, nonClimbers,
  rng: makeRng(Date.now() % 100000), settings: { reactions: false } });
CREW.forEach((id, i) => {
  const p = yard.addPet({ id, kind: id, name: data.pets[id].name });
  p.x = (canvas.width * (i + 0.5)) / CREW.length; // spread out on arrival
});

/** The tagline and buttons are platforms the pets can climb or fly to. */
function perches() {
  const top = canvas.getBoundingClientRect().top;
  const k = scale();
  yard.setPerches(['tag', 'get', 'ball'].map((id) => {
    const r = $(id).getBoundingClientRect();
    return { id, x0: (r.left + 8) / k, x1: (r.right - 8) / k, y: (r.top - top) / k };
  }));
}

function render() {
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  const snap = yard.snapshot();
  for (const p of snap.pets) drawPet(ctx, p, canvas.width);
  if (snap.ball) drawPix(ctx, BALL, snap.ball.x - 2, yard.groundY - 5 - snap.ball.y);
  for (const e of snap.effects) if (e.type === 'heart') drawPix(ctx, HEART, e.x - 2, e.y - (e.age / e.ttl) * 14);
}

yard.on('petted', ({ id, x, y }) => {
  const k = scale();
  const el = document.createElement('div');
  el.className = 'pop';
  el.textContent = SOUNDS[data.pets[id].animal];
  const c = canvas.getBoundingClientRect(), h = $('hero').getBoundingClientRect();
  el.style.left = `${x * k + c.left - h.left}px`;
  el.style.top = `${(y - 14) * k + c.top - h.top}px`;
  $('fx').append(el);
  setTimeout(() => el.remove(), 1400);
});

const worldPoint = (e) => {
  const r = canvas.getBoundingClientRect();
  return [(e.clientX - r.left) / scale(), (e.clientY - r.top) / scale()];
};
let lastFollow = 0;
$('hero').addEventListener('pointermove', (e) => {
  if (still || e.pointerType === 'touch' || e.timeStamp - lastFollow < 400) return;
  lastFollow = e.timeStamp;
  yard.follow(worldPoint(e)[0]);
});
$('hero').addEventListener('click', (e) => {
  if (e.target.closest('a, button')) return;
  const [x, y] = worldPoint(e);
  const p = yard.petAt(x, y);
  if (p) yard.petPet(p.id);
  else if (!still) yard.follow(x);
  render();
});
$('ball').addEventListener('click', () => {
  if (still) yard.treat(); else yard.throwBall();
  render();
});

// ------------------------------------------------------------------ nap scene
const bed = $('sleepers');
let awake = false;
function drawSleepers(t) {
  const ctx = bed.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, bed.width, bed.height);
  CREW.forEach((id, i) => {
    const anim = awake ? 'happy' : 'sleep';
    const frame = still ? 0 : Math.floor(t / (awake ? 160 : 700)) + i;
    const x = (bed.width * (i + 0.5)) / CREW.length;
    const y = bed.height - GROUND_OFFSET;
    const { canvas: f } = bank.frame({ id, kind: id }, anim, frame, false);
    ctx.drawImage(f, Math.round(x) - 16, y - 30);
    if (!awake) {
      const rise = still ? 4 : ((t / 90 + i * 9) % 18);
      ctx.fillStyle = '#FFE6AA';
      for (const [dx, dy] of [[0, 0], [1, 0], [2, 0], [3, 0], [2, 1], [1, 2], [0, 3], [1, 3], [2, 3], [3, 3]]) ctx.fillRect(Math.round(x) + 8 + dx, y - 24 - Math.round(rise) + dy, 1, 1);
    }
  });
}
$('wake').addEventListener('click', () => {
  awake = !awake;
  $('nap').classList.toggle('night', !awake);
  $('nap-title').textContent = awake ? 'Good morning!' : 'Shh, nap time';
  $('wake').textContent = awake ? 'Tuck them in' : 'Wake them up';
  drawSleepers(performance.now());
});

// ------------------------------------------------------------------ clips
const topics = [...document.querySelectorAll('.topic')];
let current = 0, timer;
function show(i) {
  current = i;
  const name = topics[i].dataset.clip;
  topics.forEach((b, n) => b.setAttribute('aria-pressed', String(n === i)));
  $('clip-still').srcset = `media/${name}.png`;
  $('clip').src = `media/${name}.webp`;
  $('clip').alt = `${topics[i].querySelector('strong').textContent}: the ErgoPets pane beside a spreadsheet`;
  clearTimeout(timer);
  if (!still) timer = setTimeout(() => show((current + 1) % topics.length), 12800);
}
topics.forEach((b, i) => b.addEventListener('click', () => show(i)));
show(0);

// ------------------------------------------------------------------ roaming pets
const critters = still ? null : startCritters({ data, bank, scale });

// The add-in has no download yet, so say so where people click.
$('get').addEventListener('click', (e) => {
  e.preventDefault();
  const b = $('get').getBoundingClientRect(), h = $('hero').getBoundingClientRect();
  const el = document.createElement('div');
  el.className = 'pop';
  el.textContent = 'Almost ready!';
  el.style.left = `${b.left + b.width / 2 - h.left}px`;
  el.style.top = `${b.top - h.top}px`;
  $('fx').append(el);
  setTimeout(() => el.remove(), 1400);
});

// ------------------------------------------------------------------ run
function resize() {
  fit(canvas);
  fit(bed);
  yard.resize(canvas.width, WORLD_H);
  perches();
  render();
  drawSleepers(performance.now());
}
addEventListener('resize', resize);
resize();
document.fonts?.ready.then(perches);

let last = 0;
function loop(t) {
  const dt = Math.min(100, last ? t - last : 16);
  last = t;
  yard.update(dt);
  render();
  drawSleepers(t);
  critters.step(dt);
  requestAnimationFrame(loop);
}
if (!still) requestAnimationFrame(loop);
window.__site = { yard, critters };
document.body.dataset.ready = 'true';

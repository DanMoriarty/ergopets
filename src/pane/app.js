import { Yard, makeRng } from '../engine/yard.js';
import { ACCESSORIES, isUnlocked, lockReason, recordVisit } from '../engine/progress.js';
import { SpriteBank, drawAccessories } from '../render/sprites.js';
import { load, save, reset } from './storage.js';
import { connectExcel } from './excel-adapter.js';

const MAX_IN_YARD = 4;
const YARD_H = 60;     // yard height in sprite pixels
const GROUND = 50;     // feet line
const $ = (id) => document.getElementById(id);

let data, bank, yard, state, scale = 2;
const today = () => new Date();
const isoToday = () => { const d = today(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const petCtx = (id) => ({ birthday: data.pets[id]?.birthday || state.birthdays?.[id] });
/** Items the pet may wear today (seasonal and birthday items come and go). */
const wearable = (id) => equippedIds(id).filter((a) => {
  const acc = ACCESSORIES.find((x) => x.id === a);
  return acc && isUnlocked(acc, state.stats, today(), petCtx(id));
});

// ------------------------------------------------------------------ pets
function allPets() {
  const builtIns = Object.values(data.pets).map((p) => ({
    id: p.id, kind: p.id, name: state.names[p.id] || p.name, custom: false,
  }));
  const customs = state.custom.map((c) => ({ ...c, kind: data.recolour[c.animal].base, custom: true }));
  return [...builtIns, ...customs];
}
const petById = (id) => allPets().find((p) => p.id === id);
const equippedIds = (id) => Object.values(state.equipped[id] || {}).filter(Boolean);
const persist = () => save(state);

// ------------------------------------------------------------------ yard
function buildYard() {
  const anims = {};
  const speeds = {};
  const flyers = {};
  for (const [id, p] of Object.entries(data.pets)) {
    anims[id] = Object.fromEntries(Object.entries(p.states).map(([s, f]) => [s, f.length]));
    speeds[id] = p.speed;
    if (p.canFly) flyers[id] = true;
  }
  yard = new Yard({
    width: yardWidth(), anims, durations: data.durations, speeds, flyers,
    rng: makeRng(Date.now() % 100000), settings: state.settings,
  });
  yard.lastActivity = 0;
  for (const id of state.yard) {
    const p = petById(id);
    if (p) yard.addPet({ id: p.id, kind: p.kind, name: p.name });
  }
  yard.on('petted', () => { state.stats.petCount += 1; persist(); });
}

function syncYardPets() {
  const want = new Set(state.yard);
  for (const p of [...yard.pets]) if (!want.has(p.id)) yard.removePet(p.id);
  for (const id of state.yard) {
    if (!yard.pet(id)) {
      const p = petById(id);
      if (p) yard.addPet({ id: p.id, kind: p.kind, name: p.name });
    }
  }
}

function yardWidth() {
  const w = $('yard').clientWidth || 300;
  scale = w >= 420 ? 3 : 2;
  return Math.max(96, Math.floor(w / scale));
}

function resizeYard() {
  const c = $('yard');
  const w = yardWidth();
  c.width = w;
  c.height = YARD_H;
  c.style.height = `${YARD_H * scale}px`;
  yard?.resize(w);
}

// ------------------------------------------------------------------ drawing
const HEART = ['.K.K.', 'KRKRK', 'KRRRK', '.KRK.', '..K..'];
const TREAT = ['.KKK.', 'KYYYK', 'KYKYK', '.KKK.'];
const BALL = ['.KKK.', 'KRRWK', 'KRRRK', 'KWRRK', '.KKK.'];
const PIX = { K: '#2B1B1E', R: '#E2342D', W: '#FFFFFF', Y: '#E8B04B' };

function drawPix(ctx, art, x, y) {
  for (let r = 0; r < art.length; r++) for (let c = 0; c < art[r].length; c++) {
    const ch = art[r][c];
    if (ch === '.') continue;
    ctx.fillStyle = PIX[ch];
    ctx.fillRect(Math.round(x) + c, Math.round(y) + r, 1, 1);
  }
}

function drawScene(ctx, w) {
  ctx.fillStyle = '#BFE3FF';
  ctx.fillRect(0, 0, w, YARD_H);
  ctx.fillStyle = '#FFFFFF';
  for (const [cx, cy] of [[w * 0.2, 8], [w * 0.7, 13]]) {
    ctx.fillRect(Math.round(cx), cy, 10, 3);
    ctx.fillRect(Math.round(cx) + 2, cy - 2, 5, 2);
  }
  ctx.fillStyle = '#7CC46B';
  ctx.fillRect(0, GROUND, w, YARD_H - GROUND);
  ctx.fillStyle = '#9BD98A';
  ctx.fillRect(0, GROUND, w, 1);
  ctx.fillStyle = '#5FA34F';
  for (let x = 3; x < w; x += 11) ctx.fillRect(x, GROUND + 3 + (x % 3), 1, 2);
}

function drawPet(ctx, pet, anim, frame, x, dir) {
  const mirror = dir < 0;
  const { canvas, anchors } = bank.frame(pet, anim, frame, mirror);
  const ox = Math.round(x) - 16;
  const oy = GROUND - 30;
  ctx.drawImage(canvas, ox, oy);
  drawAccessories(ctx, wearable(pet.id), anchors, ox, oy, mirror, data.ink);
}

function render() {
  const c = $('yard');
  const ctx = c.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  drawScene(ctx, c.width);
  const snap = yard.snapshot();
  for (const p of snap.pets) drawPet(ctx, petById(p.id) || p, p.anim, p.frame, p.x, p.dir);
  if (snap.ball) drawPix(ctx, BALL, snap.ball.x - 2, GROUND - 4 - snap.ball.y);
  for (const e of snap.effects) {
    const rise = (e.age / e.ttl) * 14;
    if (e.type === 'heart') drawPix(ctx, HEART, e.x - 2, GROUND - 34 - rise);
    if (e.type === 'treat') drawPix(ctx, TREAT, e.x - 2, GROUND - 6);
  }
  renderBubbles(snap);
}

function renderBubbles(snap) {
  const layer = $('bubbles');
  const want = snap.pets.filter((p) => p.bubble);
  layer.replaceChildren(...want.map((p) => {
    const b = document.createElement('div');
    b.className = 'bubble';
    b.textContent = p.bubble;
    b.dataset.pet = p.id;
    b.style.left = `${Math.max(2, (p.x - 6) * scale)}px`;
    b.style.top = `${(GROUND - 38) * scale}px`;
    return b;
  }));
}

let last = 0;
function loop(t) {
  const dt = Math.min(100, last ? t - last : 16);
  last = t;
  yard.update(dt);
  render();
  requestAnimationFrame(loop);
}

// ------------------------------------------------------------------ previews
function petPreview(canvas, pet, extraAcc) {
  canvas.width = 32; canvas.height = 32;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, 32, 32);
  const { canvas: f, anchors } = bank.frame(pet, 'idle', 0, false);
  ctx.drawImage(f, 0, 0);
  drawAccessories(ctx, extraAcc ?? wearable(pet.id), anchors, 0, 0, false, data.ink);
}

// ------------------------------------------------------------------ tabs
function setupTabs() {
  $('wardrobe-pet').addEventListener('change', renderWardrobe);
  document.querySelectorAll('.tabs button').forEach((b) => b.addEventListener('click', () => {
    document.querySelectorAll('.tabs button').forEach((o) => o.setAttribute('aria-selected', String(o === b)));
    document.querySelectorAll('.panel').forEach((p) => { p.hidden = p.id !== `tab-${b.dataset.tab}`; });
    if (b.dataset.tab === 'yard') resizeYard();
    if (b.dataset.tab === 'pets') renderPetList();
    if (b.dataset.tab === 'wardrobe') renderWardrobe();
  }));
}

// ------------------------------------------------------------------ yard actions
function setupYard() {
  $('yard').addEventListener('click', (e) => {
    const r = $('yard').getBoundingClientRect();
    const x = (e.clientX - r.left) / scale;
    const yUp = GROUND - (e.clientY - r.top) / scale;
    const p = yard.petAt(x, yUp);
    if (p) yard.petPet(p.id);
  });
  $('act-treat').addEventListener('click', () => yard.treat());
  $('act-ball').addEventListener('click', () => yard.throwBall());
  $('act-nap').addEventListener('click', () => yard.nap());
  $('act-pause').addEventListener('click', (e) => {
    yard.paused = !yard.paused;
    e.currentTarget.setAttribute('aria-pressed', String(yard.paused));
    e.currentTarget.textContent = yard.paused ? 'Resume' : 'Pause';
  });
  window.addEventListener('resize', resizeYard);
}

// ------------------------------------------------------------------ pets tab
function renderPetList() {
  const ul = $('pet-list');
  ul.replaceChildren(...allPets().map((p) => {
    const li = document.createElement('li');
    li.setAttribute('role', 'checkbox');
    li.setAttribute('aria-checked', String(state.yard.includes(p.id)));
    li.dataset.pet = p.id;
    const cv = document.createElement('canvas');
    petPreview(cv, p);
    const name = document.createElement('div');
    name.textContent = p.name;
    li.append(cv, name);
    if (p.custom) {
      const del = document.createElement('button');
      del.className = 'del';
      del.title = `Remove ${p.name}`;
      del.textContent = '×';
      del.addEventListener('click', (e) => { e.stopPropagation(); removeCustom(p.id); });
      li.append(del);
    }
    li.addEventListener('click', () => toggleInYard(p.id));
    return li;
  }));
}

function toggleInYard(id) {
  if (state.yard.includes(id)) state.yard = state.yard.filter((x) => x !== id);
  else if (state.yard.length < MAX_IN_YARD) state.yard.push(id);
  else { $('maker-msg').textContent = `The yard fits ${MAX_IN_YARD} pets. Take one out first.`; return; }
  persist();
  syncYardPets();
  renderPetList();
}

function removeCustom(id) {
  state.custom = state.custom.filter((c) => c.id !== id);
  state.yard = state.yard.filter((x) => x !== id);
  delete state.equipped[id];
  persist();
  syncYardPets();
  renderPetList();
}

// ------------------------------------------------------------------ make your pet
const maker = { animal: 'dog', colours: null };

function makerPet() {
  return { id: 'preview', custom: true, animal: maker.animal, colours: maker.colours, name: $('maker-name').value.trim() || 'My pet' };
}

function renderMaker() {
  const presets = data.presets[maker.animal];
  if (!maker.colours) maker.colours = { ...Object.values(presets)[0] };
  $('presets').replaceChildren(...Object.entries(presets).map(([name, cols]) => {
    const b = document.createElement('button');
    b.textContent = name;
    b.addEventListener('click', () => { maker.colours = { ...cols }; syncMakerInputs(); renderMakerPreview(); });
    return b;
  }));
  syncMakerInputs();
  renderMakerPreview();
}

function syncMakerInputs() {
  $('c-coat').value = maker.colours.coat.toLowerCase();
  $('c-ears').value = maker.colours.ears.toLowerCase();
  $('c-chest').value = maker.colours.chest.toLowerCase();
}

function renderMakerPreview() { petPreview($('maker-preview'), makerPet(), []); }

function setupMaker() {
  document.querySelectorAll('.seg button').forEach((b) => b.addEventListener('click', () => {
    maker.animal = b.dataset.animal;
    maker.colours = null;
    document.querySelectorAll('.seg button').forEach((o) => o.setAttribute('aria-checked', String(o === b)));
    renderMaker();
  }));
  for (const slot of ['coat', 'ears', 'chest']) {
    $(`c-${slot}`).addEventListener('input', (e) => { maker.colours[slot] = e.target.value.toUpperCase(); renderMakerPreview(); });
  }
  $('maker-add').addEventListener('click', () => {
    const p = makerPet();
    const id = `c${Date.now().toString(36)}`;
    state.custom.push({ id, name: p.name, animal: p.animal, colours: { ...p.colours } });
    state.birthdays[id] = isoToday();
    const inYard = state.yard.length < MAX_IN_YARD;
    if (inYard) state.yard.push(id);
    persist();
    syncYardPets();
    renderPetList();
    $('maker-msg').textContent = inYard ? `${p.name} joined the yard!` : `${p.name} is saved. The yard is full, so swap someone out above.`;
  });
  $('maker-save').addEventListener('click', savePicture);
  renderMaker();
}

/** Render a 160x160 picture of the maker pet and download it as a PNG. */
export function pictureCanvas(pet) {
  const S = 4;
  const c = document.createElement('canvas');
  c.width = 40 * S; c.height = 48 * S;
  const ctx = c.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = '#BFE3FF'; ctx.fillRect(0, 0, c.width, c.height);
  ctx.fillStyle = '#7CC46B'; ctx.fillRect(0, 34 * S, c.width, 14 * S);
  const { canvas: f } = bank.frame(pet, 'idle', 0, false);
  ctx.drawImage(f, 4 * S, 4 * S, 32 * S, 32 * S);
  ctx.fillStyle = '#2B1B1E';
  ctx.font = `700 ${7 * S}px "Pixelify Sans", Nunito, sans-serif`;
  ctx.textAlign = 'center';
  ctx.fillText(pet.name, c.width / 2, 44 * S);
  return c;
}

function savePicture() {
  const pet = makerPet();
  const c = pictureCanvas(pet);
  const file = `${pet.name.replace(/[^A-Za-z0-9 _-]/g, '').trim() || 'my-pet'}.png`;
  c.toBlob((blob) => {
    const a = $('maker-download');
    a.href = URL.createObjectURL(blob);
    a.download = file;
    a.click();
    $('maker-msg').textContent = `Saved ${file}`;
  }, 'image/png');
}

// ------------------------------------------------------------------ wardrobe
function renderWardrobe() {
  const sel = $('wardrobe-pet');
  const pets = allPets();
  const current = sel.value && petById(sel.value) ? sel.value : (state.yard[0] || pets[0].id);
  sel.replaceChildren(...pets.map((p) => new Option(p.name, p.id, false, p.id === current)));
  sel.value = current;
  const pet = petById(current);
  petPreview($('wardrobe-preview'), pet);
  const eq = state.equipped[pet.id] || {};
  $('acc-list').replaceChildren(...ACCESSORIES.map((acc) => {
    const li = document.createElement('li');
    const unlocked = isUnlocked(acc, state.stats, today(), petCtx(pet.id));
    li.dataset.acc = acc.id;
    li.setAttribute('role', 'checkbox');
    li.setAttribute('aria-checked', String(eq[acc.slot] === acc.id));
    li.setAttribute('aria-disabled', String(!unlocked));
    const cv = document.createElement('canvas');
    petPreview(cv, pet, [acc.id]);
    const name = document.createElement('div');
    name.textContent = unlocked ? acc.name : `🔒 ${acc.name}`;
    li.append(cv, name);
    if (!unlocked) li.title = lockReason(acc, state.stats, petCtx(pet.id));
    li.addEventListener('click', () => {
      if (!unlocked) { li.querySelector('div').textContent = lockReason(acc, state.stats, petCtx(pet.id)); return; }
      const e = { ...(state.equipped[pet.id] || {}) };
      e[acc.slot] = e[acc.slot] === acc.id ? null : acc.id;
      state.equipped[pet.id] = e;
      persist();
      renderWardrobe();
    });
    return li;
  }));
}

// ------------------------------------------------------------------ settings
function setupSettings() {
  const s = state.settings;
  $('set-reactions').checked = s.reactions;
  $('set-sleep').value = String(s.sleepAfterMs);
  $('set-break').checked = s.breakNudge;
  const apply = () => {
    s.reactions = $('set-reactions').checked;
    s.sleepAfterMs = Number($('set-sleep').value);
    s.breakNudge = $('set-break').checked;
    Object.assign(yard.settings, s);
    persist();
  };
  ['set-reactions', 'set-sleep', 'set-break'].forEach((id) => $(id).addEventListener('change', apply));
  let armed = false;
  $('set-reset').addEventListener('click', () => {
    if (!armed) {
      armed = true;
      $('set-reset').textContent = 'Click again to reset';
      $('reset-msg').textContent = 'This clears your pets, outfits and progress on this computer.';
      return;
    }
    state = reset();
    persist();
    location.reload();
  });
}

// ------------------------------------------------------------------ start
async function start() {
  const res = await fetch(new URL('../assets/pets.json', import.meta.url));
  data = await res.json();
  bank = new SpriteBank(data);
  state = load();
  state.stats = recordVisit(state.stats, today());
  state.birthdays ||= {}; // made-up pets: the day they were created
  persist();

  const bubbles = document.createElement('div');
  bubbles.id = 'bubbles';
  $('yard').after(bubbles);
  $('yard').parentElement.classList.add('yard-wrap');

  resizeYard();
  buildYard();
  setupTabs();
  setupYard();
  setupMaker();
  setupSettings();
  requestAnimationFrame(loop);

  const conn = await connectExcel({
    onEdit: () => yard.onEdit(),
    onSelect: (address) => yard.onSelect(address),
  }).catch((e) => ({ mode: 'error', detail: [e?.code, e?.message].filter(Boolean).join(': ') }));
  const notes = {
    browser: 'Demo mode: open ErgoPets inside Excel for naps, wake-ups and peeks.',
    'excel-no-events': 'This version of Excel can’t send ErgoPets edit and selection signals, so reactions are off.',
    error: 'Couldn’t connect to Excel events. Your pets still work; reactions are off.',
    excel: '',
  };
  $('mode-note').textContent = (notes[conn.mode] ?? '') + (conn.detail ? ` (${conn.detail})` : '');
  window.__ergopets = { yard, get state() { return state; }, mode: conn.mode };
  document.body.dataset.ready = 'true';
}

start();

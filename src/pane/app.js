import { Yard, makeRng } from '../engine/yard.js';
import { ACCESSORIES, isUnlocked, lockReason, recordVisit, isBirthday } from '../engine/progress.js';
import { SpriteBank, drawAccessories } from '../render/sprites.js';
import { load, save, reset } from './storage.js';
import { connectExcel } from './excel-adapter.js';

const MAX_IN_YARD = 4;
const SOUNDS = { swift: 'Chirp!', cat: 'Mew!', dog: 'Woof!', capybara: 'Squeak!', frog: 'Ribbit!' };
const $ = (id) => document.getElementById(id);

let data, bank, yard, state, scenes = {};
let px = 1;          // device pixels per world pixel
let theme = 'day';   // scenery: 'day' | 'night'
let officeDark = false;
const today = () => new Date();
const isoToday = () => { const d = today(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

// ------------------------------------------------------------------ pets
function allPets() {
  const builtIns = Object.values(data.pets).map((p) => ({ id: p.id, kind: p.id, name: state.names[p.id] || p.name, custom: false, animal: p.animal }));
  const customs = state.custom.map((c) => ({ ...c, kind: data.recolour[c.animal].base, custom: true }));
  return [...builtIns, ...customs];
}
const petById = (id) => allPets().find((p) => p.id === id);
const equippedIds = (id) => Object.values(state.equipped[id] || {}).filter(Boolean);
const petCtx = (id) => ({ birthday: data.pets[id]?.birthday || state.birthdays?.[id] });
const wearable = (id) => equippedIds(id).filter((a) => {
  const acc = ACCESSORIES.find((x) => x.id === a);
  return acc && isUnlocked(acc, state.stats, today(), petCtx(id));
});
const persist = () => save(state);

// ------------------------------------------------------------------ world size
function measure() {
  const dpr = window.devicePixelRatio || 1;
  px = Math.max(1, Math.round(dpr)) * Number(state.settings.petSize || 1);
  const c = $('yard');
  c.width = Math.max(96, Math.ceil((window.innerWidth * dpr) / px));
  c.height = Math.max(120, Math.ceil((window.innerHeight * dpr) / px));
  return { w: c.width, h: c.height, cssPerWorld: c.getBoundingClientRect().width / c.width || px / dpr };
}

let cssPerWorld = 1;
function resize() {
  const m = measure();
  cssPerWorld = m.cssPerWorld;
  skyCache = null;
  yard?.resize(m.w, m.h);
  updatePerches();
}

/** The date chip, the leaf button and the open phone are platforms pets can stand on. */
function updatePerches() {
  if (!yard) return;
  const toWorld = (r, id, inset = 0) => ({ id, x0: (r.left + inset) / cssPerWorld, x1: (r.right - inset) / cssPerWorld, y: r.top / cssPerWorld });
  const list = [toWorld($('chip').getBoundingClientRect(), 'chip', 8), toWorld($('leaf').getBoundingClientRect(), 'leaf', 10)];
  if (!$('phone').hidden) list.push(toWorld($('phone').getBoundingClientRect(), 'phone', 20));
  yard.setPerches(list);
}

// ------------------------------------------------------------------ yard
function buildYard() {
  const anims = {}, speeds = {}, flyers = {}, nonClimbers = {};
  for (const [id, p] of Object.entries(data.pets)) {
    anims[id] = Object.fromEntries(Object.entries(p.states).map(([s, f]) => [s, f.length]));
    speeds[id] = p.speed;
    if (p.canFly) flyers[id] = true;
    if (p.animal === 'capybara') nonClimbers[id] = true; // capybaras prefer to lounge
  }
  const c = $('yard');
  yard = new Yard({ width: c.width, height: c.height, anims, durations: data.durations, speeds, flyers, nonClimbers,
    rng: makeRng(Date.now() % 100000), settings: state.settings });
  for (const id of state.yard) {
    const p = petById(id);
    if (p) yard.addPet({ id: p.id, kind: p.kind, name: p.name });
  }
  yard.on('petted', ({ id, x, y }) => {
    state.stats.petCount += 1;
    persist();
    const p = petById(id);
    popText(`${SOUNDS[p?.animal] || '♥'} +1 pat`, x, y - 20);
  });
  yard.on('treat', () => popText('Yum!', yard.width / 2, yard.groundY - 40));
  yard.on('break', () => setChipNote('Stretch break?', 60000));
}

function syncYardPets() {
  const want = new Set(state.yard);
  for (const p of [...yard.pets]) if (!want.has(p.id)) yard.removePet(p.id);
  for (const id of state.yard) if (!yard.pet(id)) { const p = petById(id); if (p) yard.addPet({ id: p.id, kind: p.kind, name: p.name }); }
}

function popText(text, wx, wy) {
  const el = document.createElement('div');
  el.className = 'pop';
  el.textContent = text;
  el.style.left = `${wx * cssPerWorld}px`;
  el.style.top = `${wy * cssPerWorld}px`;
  $('fx').append(el);
  setTimeout(() => el.remove(), 1500);
}

// ------------------------------------------------------------------ theme
function sceneTheme() {
  const s = state.settings.scene || 'auto';
  if (s !== 'auto') return s;
  const h = today().getHours();
  return h >= 6 && h < 18 ? 'day' : 'night';
}

function applyTheme() {
  theme = sceneTheme();
  const dark = theme === 'night' || officeDark;
  document.body.classList.toggle('theme-dark', dark);
  document.body.classList.toggle('theme-light', !dark);
  $('chip-sun').style.display = theme === 'night' ? 'none' : '';
  $('chip-moon').style.display = theme === 'night' ? '' : 'none';
  skyCache = null;
}

function detectOfficeDark() {
  try {
    const bg = globalThis.Office?.context?.officeTheme?.bodyBackgroundColor;
    if (bg && /^#?[0-9a-f]{6}$/i.test(bg)) {
      const n = parseInt(bg.replace('#', ''), 16);
      const lum = (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
      return lum < 0.45;
    }
  } catch { /* not in Office */ }
  return false;
}

// ------------------------------------------------------------------ chip
let chipNoteUntil = 0;
function setChipNote(text, ms) { $('chip-note').textContent = text; chipNoteUntil = Date.now() + ms; }
function refreshChip() {
  const d = today();
  $('chip-date').textContent = d.toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' });
  if (Date.now() < chipNoteUntil) return;
  const bday = allPets().find((p) => isBirthday(petCtx(p.id).birthday, d));
  $('chip-note').textContent = bday ? `Happy birthday, ${bday.name}!` : d.getMonth() === 11 ? 'Santa hats!' : '';
}

// ------------------------------------------------------------------ drawing
const EMOTES = {
  '?': ['.KKK.', 'K...K', '...K.', '..K..', '.....', '..K..'],
  '!': ['..K..', '..K..', '..K..', '..K..', '.....', '..K..'],
};
const HEART = ['.K.K.', 'KRKRK', 'KRRRK', '.KRK.', '..K..'];
const TREAT = ['.KKK.', 'KYYYK', 'KYKYK', '.KKK.'];
const BALL = ['.KKK.', 'KRRWK', 'KRRRK', 'KWRRK', '.KKK.'];
const PIX = { K: '#2B1B1E', R: '#E2342D', W: '#FFFFFF', Y: '#E8B04B' };

function drawPix(ctx, art, x, y, map = PIX) {
  for (let r = 0; r < art.length; r++) for (let c = 0; c < art[r].length; c++) {
    const ch = art[r][c];
    if (ch === '.') continue;
    ctx.fillStyle = map[ch];
    ctx.fillRect(Math.round(x) + c, Math.round(y) + r, 1, 1);
  }
}

let skyCache = null;
function sky(w, h) {
  if (skyCache && skyCache.w === w && skyCache.h === h && skyCache.theme === theme) return skyCache.c;
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d');
  const [top, bottom] = theme === 'night' ? [[22, 28, 54], [52, 62, 104]] : [[176, 218, 255], [232, 246, 255]];
  const bayer = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  const steps = 7;
  const img = ctx.createImageData(w, h);
  for (let y = 0; y < h; y++) {
    const f = (y / h) * steps;
    const band = Math.floor(f);
    for (let x = 0; x < w; x++) {
      const b = band + ((f - band) * 16 > bayer[(y % 4) * 4 + (x % 4)] ? 1 : 0);
      const t = Math.min(1, b / steps);
      const i = (y * w + x) * 4;
      for (let k = 0; k < 3; k++) img.data[i + k] = Math.round(top[k] + (bottom[k] - top[k]) * t);
      img.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const rng = makeRng(99);
  if (theme === 'night') {
    for (let i = 0; i < (w * h) / 900; i++) {
      ctx.fillStyle = rng() < 0.8 ? '#E6ECFF' : '#FFE6AA';
      ctx.fillRect(Math.floor(rng() * w), Math.floor(rng() * h * 0.6), 1, 1);
    }
    const mx = Math.floor(w * 0.78), my = 26;
    ctx.fillStyle = '#F4ECD2';
    for (let y = -7; y <= 7; y++) for (let x = -7; x <= 7; x++) if (x * x + y * y <= 49) ctx.fillRect(mx + x, my + y, 1, 1);
    ctx.fillStyle = '#DCD1B0';
    for (const [x, y] of [[2, -2], [3, -2], [-3, 2], [1, 3]]) ctx.fillRect(mx + x, my + y, 1, 1);
  } else {
    ctx.fillStyle = '#FFFFFF';
    for (let i = 0; i < Math.max(2, w / 90); i++) {
      const cx = Math.floor(rng() * w), cy = 20 + Math.floor(rng() * h * 0.3);
      ctx.fillRect(cx, cy, 16, 4); ctx.fillRect(cx + 3, cy - 3, 8, 3); ctx.fillRect(cx + 9, cy - 2, 5, 2);
    }
  }
  skyCache = { w, h, theme, c };
  return c;
}

function drawPet(ctx, pet, p) {
  const anim = data.pets[bank.baseKind(pet)].states[p.anim] ? p.anim : (p.anim === 'fly' ? 'walk' : 'idle');
  const onWall = p.surface === 'wallL' || p.surface === 'wallR';
  const mirror = onWall ? (p.surface === 'wallL' ? p.dir < 0 : p.dir > 0) : p.dir < 0;
  const { canvas, anchors } = bank.frame(pet, anim, p.frame, mirror);
  const acc = wearable(pet.id);
  if (onWall) {
    const cx = p.surface === 'wallL' ? 14 : yard.width - 14;
    ctx.save();
    ctx.translate(cx, Math.round(p.y));
    ctx.rotate(p.surface === 'wallL' ? Math.PI / 2 : -Math.PI / 2);
    ctx.drawImage(canvas, -16, -16);
    drawAccessories(ctx, acc, anchors, -16, -16, mirror, data.ink);
    ctx.restore();
    return;
  }
  const ox = Math.round(p.x) - 16;
  const oy = Math.round(p.y) - 30;
  ctx.drawImage(canvas, ox, oy);
  drawAccessories(ctx, acc, anchors, ox, oy, mirror, data.ink);
}

function render() {
  const c = $('yard');
  const ctx = c.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  const w = c.width, h = c.height;
  ctx.drawImage(sky(w, h), 0, 0);
  const strip = scenes[theme];
  if (strip?.complete) for (let x = 0; x < w; x += strip.width) ctx.drawImage(strip, x, h - strip.height);
  const snap = yard.snapshot();
  for (const p of snap.pets) {
    drawPet(ctx, petById(p.id) || p, p);
    if (p.emote && EMOTES[p.emote]) {
      const [cx, cy] = yard.centre(yard.pet(p.id));
      drawPix(ctx, EMOTES[p.emote], cx - 2, cy - 26, { K: theme === 'night' ? '#FFE6AA' : '#2B1B1E' });
    }
  }
  if (snap.ball) drawPix(ctx, BALL, snap.ball.x - 2, yard.groundY - 5 - snap.ball.y);
  for (const e of snap.effects) {
    const rise = (e.age / e.ttl) * 14;
    if (e.type === 'heart') drawPix(ctx, HEART, e.x - 2, e.y - rise);
    if (e.type === 'treat') drawPix(ctx, TREAT, e.x - 2, e.y - 4);
  }
}

let last = 0, lastPerch = 0;
function loop(t) {
  const dt = Math.min(100, last ? t - last : 16);
  last = t;
  if (t - lastPerch > 1000) { lastPerch = t; updatePerches(); refreshChip(); if (sceneTheme() !== theme) applyTheme(); }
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

// ------------------------------------------------------------------ phone
const TITLES = { home: 'PetPhone', pets: 'My pets', maker: 'Make a pet', wardrobe: 'Wardrobe', settings: 'Settings' };
function openPhone(view = 'home') {
  $('phone').hidden = false;
  $('leaf').setAttribute('aria-expanded', 'true');
  showView(view);
  updatePerches();
}
function closePhone() {
  $('phone').hidden = true;
  $('leaf').setAttribute('aria-expanded', 'false');
  updatePerches();
}
function showView(view) {
  for (const v of ['home', 'pets', 'maker', 'wardrobe', 'settings']) $(`view-${v}`).hidden = v !== view;
  $('phone-title').textContent = TITLES[view];
  $('phone-back').hidden = view === 'home';
  if (view === 'pets') renderPetList();
  if (view === 'maker') renderMaker();
  if (view === 'wardrobe') renderWardrobe();
  requestAnimationFrame(updatePerches);
}

function setupPhone() {
  $('leaf').addEventListener('click', () => ($('phone').hidden ? openPhone() : closePhone()));
  $('phone-close').addEventListener('click', closePhone);
  $('phone-back').addEventListener('click', () => showView('home'));
  document.querySelectorAll('[data-open]').forEach((b) => b.addEventListener('click', () => showView(b.dataset.open)));
  document.querySelectorAll('canvas[data-icon]').forEach((cv) => petPreview(cv, petById(cv.dataset.icon), cv.dataset.acc ? [cv.dataset.acc] : []));
  $('act-treat').addEventListener('click', () => { closePhone(); yard.treat(); });
  $('act-ball').addEventListener('click', () => { closePhone(); yard.throwBall(); });
  $('act-nap').addEventListener('click', () => { closePhone(); yard.nap(); });
  $('act-pause').addEventListener('click', (e) => {
    yard.paused = !yard.paused;
    e.currentTarget.setAttribute('aria-pressed', String(yard.paused));
    $('pause-label').textContent = yard.paused ? 'Resume' : 'Pause';
  });
  $('yard').addEventListener('click', (e) => {
    const p = yard.petAt(e.clientX / cssPerWorld, e.clientY / cssPerWorld);
    if (p) yard.petPet(p.id);
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !$('phone').hidden) closePhone(); });
  $('wardrobe-pet').addEventListener('change', renderWardrobe);
}

// ------------------------------------------------------------------ my pets
function renderPetList() {
  $('pet-list').replaceChildren(...allPets().map((p) => {
    const li = document.createElement('li');
    li.setAttribute('role', 'checkbox');
    li.setAttribute('aria-checked', String(state.yard.includes(p.id)));
    li.tabIndex = 0;
    li.dataset.pet = p.id;
    const cv = document.createElement('canvas');
    petPreview(cv, p);
    const name = document.createElement('div');
    name.textContent = p.name;
    const sub = document.createElement('span');
    sub.className = 'sub';
    const b = petCtx(p.id).birthday;
    sub.textContent = b ? `Birthday ${new Date(2000, +b.slice(5, 7) - 1, +b.slice(8, 10)).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}` : '';
    li.append(cv, name, sub);
    if (p.custom) {
      const del = document.createElement('button');
      del.className = 'del';
      del.setAttribute('aria-label', `Remove ${p.name}`);
      del.textContent = '×';
      del.addEventListener('click', (e) => { e.stopPropagation(); removeCustom(p.id); });
      li.append(del);
    }
    const toggle = () => toggleInYard(p.id);
    li.addEventListener('click', toggle);
    li.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(); } });
    return li;
  }));
}

function toggleInYard(id) {
  if (state.yard.includes(id)) state.yard = state.yard.filter((x) => x !== id);
  else if (state.yard.length < MAX_IN_YARD) state.yard.push(id);
  else { $('pets-msg').textContent = `The yard fits ${MAX_IN_YARD} pets. Send one home first.`; return; }
  $('pets-msg').textContent = '';
  persist();
  syncYardPets();
  renderPetList();
}

function removeCustom(id) {
  state.custom = state.custom.filter((c) => c.id !== id);
  state.yard = state.yard.filter((x) => x !== id);
  delete state.equipped[id];
  delete state.birthdays[id];
  persist();
  syncYardPets();
  renderPetList();
}

// ------------------------------------------------------------------ make a pet
const maker = { animal: 'dog', colours: null };
const makerPet = () => ({ id: 'preview', custom: true, animal: maker.animal, colours: maker.colours, name: $('maker-name').value.trim() || 'My pet' });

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
  for (const slot of ['coat', 'ears', 'chest']) $(`c-${slot}`).value = maker.colours[slot].toLowerCase();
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
    $('maker-msg').textContent = inYard ? `${p.name} joined the yard!` : `${p.name} is saved. The yard is full, so swap someone out in My pets.`;
  });
  $('maker-save').addEventListener('click', savePicture);
}

function pictureCanvas(pet) {
  const S = 4;
  const c = document.createElement('canvas');
  c.width = 40 * S; c.height = 48 * S;
  const ctx = c.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = '#BFE3FF'; ctx.fillRect(0, 0, c.width, c.height);
  ctx.fillStyle = '#7CC46B'; ctx.fillRect(0, 34 * S, c.width, 14 * S);
  ctx.drawImage(bank.frame(pet, 'idle', 0, false).canvas, 4 * S, 4 * S, 32 * S, 32 * S);
  ctx.fillStyle = '#2B1B1E';
  ctx.font = `700 ${7 * S}px "Pixelify Sans", Nunito, sans-serif`;
  ctx.textAlign = 'center';
  ctx.fillText(pet.name, c.width / 2, 44 * S);
  return c;
}

function savePicture() {
  const pet = makerPet();
  const file = `${pet.name.replace(/[^A-Za-z0-9 _-]/g, '').trim() || 'my-pet'}.png`;
  pictureCanvas(pet).toBlob((blob) => {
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
  const eq = state.equipped[pet.id] || {};
  $('acc-list').replaceChildren(...ACCESSORIES.map((acc) => {
    const li = document.createElement('li');
    const unlocked = isUnlocked(acc, state.stats, today(), petCtx(pet.id));
    li.dataset.acc = acc.id;
    li.tabIndex = 0;
    li.setAttribute('role', 'checkbox');
    li.setAttribute('aria-checked', String(eq[acc.slot] === acc.id));
    li.setAttribute('aria-disabled', String(!unlocked));
    const cv = document.createElement('canvas');
    petPreview(cv, pet, [acc.id]);
    const name = document.createElement('div');
    name.textContent = acc.name;
    const sub = document.createElement('span');
    sub.className = 'sub';
    sub.textContent = unlocked ? '' : lockReason(acc, state.stats, petCtx(pet.id));
    li.append(cv, name, sub);
    const choose = () => {
      if (!unlocked) return;
      const e = { ...(state.equipped[pet.id] || {}) };
      e[acc.slot] = e[acc.slot] === acc.id ? null : acc.id;
      state.equipped[pet.id] = e;
      persist();
      renderWardrobe();
    };
    li.addEventListener('click', choose);
    li.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); choose(); } });
    return li;
  }));
}

// ------------------------------------------------------------------ settings
function setupSettings() {
  const s = state.settings;
  $('set-reactions').checked = s.reactions;
  $('set-sleep').value = String(s.sleepAfterMs);
  $('set-break').checked = s.breakNudge;
  $('set-climb').checked = s.climbing !== false;
  $('set-scene').value = s.scene || 'auto';
  $('set-size').value = String(s.petSize || 1);
  const apply = () => {
    const sizeChanged = String(s.petSize || 1) !== $('set-size').value;
    s.reactions = $('set-reactions').checked;
    s.sleepAfterMs = Number($('set-sleep').value);
    s.breakNudge = $('set-break').checked;
    s.climbing = $('set-climb').checked;
    s.scene = $('set-scene').value;
    s.petSize = Number($('set-size').value);
    Object.assign(yard.settings, s);
    persist();
    applyTheme();
    if (sizeChanged) resize();
  };
  ['set-reactions', 'set-sleep', 'set-break', 'set-climb', 'set-scene', 'set-size'].forEach((id) => $(id).addEventListener('change', apply));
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
function loadImage(url) {
  return new Promise((resolve) => { const i = new Image(); i.onload = () => resolve(i); i.onerror = () => resolve(null); i.src = url; });
}

async function start() {
  data = await (await fetch(new URL('../assets/pets.json', import.meta.url))).json();
  const [day, night] = await Promise.all(['day', 'night'].map((n) => loadImage(new URL(`../assets/scene-${n}.png`, import.meta.url))));
  scenes = { day, night };
  bank = new SpriteBank(data);
  state = load();
  state.birthdays ||= {};
  state.stats = recordVisit(state.stats, today());
  persist();

  applyTheme();
  measure();
  buildYard();
  resize();
  setupPhone();
  setupMaker();
  setupSettings();
  refreshChip();
  window.addEventListener('resize', resize);
  requestAnimationFrame(loop);

  const conn = await connectExcel({ onEdit: () => yard.onEdit(), onSelect: (a) => yard.onSelect(a) })
    .catch((e) => ({ mode: 'error', detail: [e?.code, e?.message].filter(Boolean).join(': ') }));
  officeDark = detectOfficeDark();
  applyTheme();
  const notes = {
    browser: 'Demo mode: open ErgoPets in Excel for naps, wake-ups and peeks.',
    'excel-no-events': 'This version of Excel can’t send ErgoPets edit and selection signals, so reactions are off.',
    error: 'Couldn’t connect to Excel events. Your pets still work; reactions are off.',
    excel: '',
  };
  $('mode-note').textContent = (notes[conn.mode] ?? '') + (conn.detail ? ` (${conn.detail})` : '');
  window.__ergopets = { yard, get state() { return state; }, mode: conn.mode, openPhone, closePhone, get theme() { return theme; } };
  document.body.dataset.ready = 'true';
}

start();

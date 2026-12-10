// Draws pets from pets.json letter grids with the approved "cosy" treatment:
// outline pixels take a darker shade of the colour next to them, with a soft
// shadow along the lower-right edge and a highlight along the upper-left.
// Port of tools/concepts.py render(), so Python previews and the pane match.

const N = 32;
const N4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];

export function hexToRgb(h) {
  h = h.replace('#', '');
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
}

function rgbToHls(r, g, b) {
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return [0, l, 0];
  const d = max - min;
  const s = l <= 0.5 ? d / (max + min) : d / (2 - max - min);
  const rc = (max - r) / d, gc = (max - g) / d, bc = (max - b) / d;
  let h = r === max ? bc - gc : g === max ? 2 + rc - bc : 4 + gc - rc;
  h = ((h / 6) % 1 + 1) % 1;
  return [h, l, s];
}

function hlsToRgb(h, l, s) {
  if (s === 0) return [l, l, l];
  const m2 = l <= 0.5 ? l * (1 + s) : l + s - l * s;
  const m1 = 2 * l - m2;
  const v = (hue) => {
    hue = ((hue % 1) + 1) % 1;
    if (hue < 1 / 6) return m1 + (m2 - m1) * hue * 6;
    if (hue < 0.5) return m2;
    if (hue < 2 / 3) return m1 + (m2 - m1) * (2 / 3 - hue) * 6;
    return m1;
  };
  return [v(h + 1 / 3), v(h), v(h - 1 / 3)];
}

export function tone(hex, dl, toward = 0.95, dh = 0.02) {
  let [h, l, s] = rgbToHls(...hexToRgb(hex));
  const d = (((toward - h + 0.5) % 1) + 1) % 1 - 0.5;
  h = (((h + Math.max(-dh, Math.min(dh, d))) % 1) + 1) % 1;
  const rgb = hlsToRgb(h, Math.max(0.05, Math.min(0.96, l + dl)), s);
  return '#' + rgb.map((c) => Math.trunc(c * 255).toString(16).padStart(2, '0')).join('').toUpperCase();
}

/** Returns a 32x32 array of hex colours (or null) for one frame. */
export function cosyPixels(rows, palette, ink) {
  const pal = { K: ink, ...palette };
  const get = (x, y) => (x >= 0 && x < N && y >= 0 && y < N ? rows[y][x] : '.');
  const sil = new Set();
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    if (rows[y][x] === 'K' && N4.some(([dx, dy]) => get(x + dx, y + dy) === '.')) sil.add(x + ',' + y);
  }
  const isSil = (x, y) => sil.has(x + ',' + y);
  const out = [];
  for (let y = 0; y < N; y++) {
    const line = [];
    for (let x = 0; x < N; x++) {
      const ch = rows[y][x];
      if (ch === '.') { line.push(null); continue; }
      let col = pal[ch] ?? ink;
      if (isSil(x, y)) {
        const fills = N4.map(([dx, dy]) => get(x + dx, y + dy)).filter((c) => c !== '.' && c !== 'K');
        if (fills.length) {
          const counts = {};
          for (const f of fills) counts[f] = (counts[f] || 0) + 1;
          const top = Object.keys(counts).sort((a, b) => counts[b] - counts[a])[0];
          col = tone(pal[top] ?? ink, -0.38, 0.95, 0.04);
        } else col = ink;
      } else if (ch !== 'K') {
        if (isSil(x + 1, y) || isSil(x, y + 1) || isSil(x + 1, y + 1)) col = tone(col, -0.13);
        else if ((isSil(x - 1, y) || isSil(x, y - 1)) && ch !== 'W') col = tone(col, 0.12, 0.12, 0.01);
      } else col = ink;
      line.push(col);
    }
    out.push(line);
  }
  return out;
}

/** Paint a pixel matrix into a new canvas (1 canvas pixel per sprite pixel). */
export function toCanvas(pixels, mirror = false) {
  const c = document.createElement('canvas');
  c.width = pixels[0].length; c.height = pixels.length;
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(c.width, c.height);
  for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) {
    const col = pixels[y][mirror ? c.width - 1 - x : x];
    if (!col) continue;
    const [r, g, b] = hexToRgb(col);
    const i = (y * c.width + x) * 4;
    img.data[i] = Math.round(r * 255); img.data[i + 1] = Math.round(g * 255); img.data[i + 2] = Math.round(b * 255); img.data[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  return c;
}

// ------------------------------------------------------------------ accessories
const ACC_COLOURS = { R: '#E2342D', r: '#A3211C', Y: '#FFC83D', B: '#5AA9E6', P: '#F48FA0', W: '#FFFFFF', G: '#62B84A', S: '#2F2A36' };

// grid, anchor point inside the grid, which pet anchor it attaches to, offset
export const ACCESSORY_ART = {
  'party-hat': { grid: ['..Y..', '..B..', '.BYB.', '.YBY.', 'BYBYB'], at: 'head', pin: [2, 4], off: [0, -1] },
  'santa-hat': { grid: ['.....W', '....RR', '...RRR', '..RRRR', 'WWWWWW'], at: 'head', pin: [3, 4], off: [0, -1] },
  flower: { grid: ['.P.', 'PYP', '.P.'], at: 'head', pin: [1, 1], off: [-3, 1] },
  shades: { grid: ['SSSWS', '..SSS'], at: 'eye', pin: [3, 0], off: [0, 0] },
  'bow-tie': { grid: ['R.R', 'RrR', 'R.R'], at: 'neck', pin: [1, 1], off: [0, 0] },
  scarf: { grid: ['RRRRR', 'rRRRr', '..RR.', '..Rr.'], at: 'neck', pin: [2, 0], off: [0, 0] },
};

function outlined(grid, ink) {
  const h = grid.length + 2, w = grid[0].length + 2;
  const px = Array.from({ length: h }, () => Array(w).fill(null));
  for (let y = 0; y < grid.length; y++) for (let x = 0; x < grid[0].length; x++) {
    const ch = grid[y][x];
    if (ch !== '.') px[y + 1][x + 1] = ACC_COLOURS[ch];
  }
  const out = px.map((r) => r.slice());
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (px[y][x]) continue;
    if (N4.some(([dx, dy]) => px[y + dy]?.[x + dx])) out[y][x] = ink;
  }
  return out;
}

/** Draw accessories onto ctx for a pet frame at (ox, oy), in sprite pixels. */
export function drawAccessories(ctx, ids, anchors, ox, oy, mirror, ink) {
  for (const id of ids) {
    const a = ACCESSORY_ART[id];
    if (!a || !anchors?.[a.at]) continue;
    const px = outlined(a.grid, ink);
    const [ax, ay] = anchors[a.at];
    let gx = ax + a.off[0] - a.pin[0] - 1;
    const gy = ay + a.off[1] - a.pin[1] - 1;
    if (mirror) gx = N - px[0].length - gx; // mirror about the 32-px frame
    const c = toCanvas(px, mirror);
    ctx.drawImage(c, ox + gx, oy + gy);
  }
}

// ------------------------------------------------------------------ frame cache
export class SpriteBank {
  constructor(data) {
    this.data = data;
    this.cache = new Map();
  }

  /** palette for a pet: built-in, or a make-your-pet {animal, colours}. */
  paletteFor(pet) {
    const d = this.data;
    if (!pet.custom) return d.pets[pet.kind].palette;
    const rc = d.recolour[pet.animal];
    const base = { ...d.pets[rc.base].palette };
    for (const [slot, letter] of Object.entries(rc.slots)) base[letter] = pet.colours[slot];
    for (const [letter, [slot, dl]] of Object.entries(rc.derived)) base[letter] = tone(pet.colours[slot], dl, 0.95, 0);
    return base;
  }

  baseKind(pet) { return pet.custom ? this.data.recolour[pet.animal].base : pet.kind; }

  frame(pet, anim, i, mirror) {
    const kind = this.baseKind(pet);
    const states = this.data.pets[kind].states;
    const seq = states[anim] || states.idle;
    const f = seq[i % seq.length];
    const pal = this.paletteFor(pet);
    const key = `${kind}|${JSON.stringify(pal)}|${anim}|${i % seq.length}|${mirror ? 1 : 0}`;
    let c = this.cache.get(key);
    if (!c) {
      c = toCanvas(cosyPixels(f.rows, pal, this.data.ink), mirror);
      this.cache.set(key, c);
    }
    return { canvas: c, anchors: f.anchors };
  }
}

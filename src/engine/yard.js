// ErgoPets engine: renderer-agnostic and Office-agnostic.
// Units: sprite pixels (1 = one pixel of a 32x32 frame) and milliseconds.
// The engine only ever receives *signals* (an edit happened, a cell address
// was selected). It never sees cell values.

export const FRAME = 32;

export function makeRng(seed = 1) {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13; s >>>= 0;
    s ^= s >>> 17;
    s ^= s << 5; s >>>= 0;
    return s / 4294967296;
  };
}

export const DEFAULT_SETTINGS = {
  reactions: true,        // sleep/wake and selection peeks
  sleepAfterMs: 120000,   // idle time before pets nap
  breakNudge: false,      // optional stretch reminder
  breakEveryMs: 50 * 60000,
};

const GRAVITY = 260;      // px/s^2
const HAPPY_MS = 1300;
const PEEK_MS = 2600;
const PEEK_COOLDOWN_MS = 15000;
const EDGE = 14; // pets keep their whole 32-px frame inside the yard

export class Yard {
  /**
   * @param {object} opts
   * @param {number} opts.width   yard width in sprite pixels
   * @param {object} opts.anims   { [kind]: { [state]: frameCount } }
   * @param {object} opts.durations { [state]: number[] } frame durations (ms)
   * @param {object} [opts.speeds] { [kind]: px/s }
   * @param {object} [opts.flyers] { [kind]: true }
   * @param {function} [opts.rng]
   * @param {object} [opts.settings]
   */
  constructor({ width, anims, durations, speeds = {}, flyers = {}, rng = makeRng(7), settings = {} }) {
    this.width = width;
    this.anims = anims;
    this.durations = durations;
    this.speeds = speeds;
    this.flyers = flyers;
    this.rng = rng;
    this.settings = { ...DEFAULT_SETTINGS, ...settings };
    this.pets = [];
    this.ball = null;
    this.effects = [];
    this.now = 0;
    this.lastActivity = 0;
    this.lastPeek = -Infinity;
    this.lastBreak = 0;
    this.paused = false;
    this.listeners = {};
  }

  on(evt, fn) { (this.listeners[evt] ||= []).push(fn); }
  emit(evt, data) { (this.listeners[evt] || []).forEach((fn) => fn(data)); }

  addPet({ id, kind, name }) {
    const x = EDGE + this.rng() * Math.max(1, this.width - 2 * EDGE);
    const pet = {
      id, kind, name, x, dir: this.rng() < 0.5 ? 1 : -1,
      state: 'idle', anim: 'idle', frame: 0, frameT: 0, stateT: 0,
      target: null, next: 1500 + this.rng() * 3000, bubble: null, after: null,
    };
    this.pets.push(pet);
    return pet;
  }

  removePet(id) { this.pets = this.pets.filter((p) => p.id !== id); }
  pet(id) { return this.pets.find((p) => p.id === id); }
  resize(width) {
    this.width = width;
    for (const p of this.pets) p.x = clamp(p.x, EDGE, width - EDGE);
  }

  // ---------------------------------------------------------------- signals
  activity() {
    this.lastActivity = this.now;
  }

  /** A worksheet edit happened somewhere. No values are passed in. */
  onEdit() {
    this.activity();
    if (!this.settings.reactions) return;
    for (const p of this.pets) if (p.state === 'sleep') this.setState(p, 'happy', { ms: HAPPY_MS });
  }

  /** The selection moved. `address` is only shown in a bubble, e.g. "B7". */
  onSelect(address) {
    this.activity();
    if (!this.settings.reactions) return;
    if (this.now - this.lastPeek < PEEK_COOLDOWN_MS) return;
    const awake = this.pets.filter((p) => p.state === 'idle' || p.state === 'walk');
    if (!awake.length) return;
    this.lastPeek = this.now;
    const p = awake[Math.floor(this.rng() * awake.length)];
    const label = shortAddress(address);
    this.walkTo(p, 0, () => {
      p.dir = -1; // the grid is to the left of the pane
      this.setState(p, 'idle');
      p.bubble = { text: label ? `${label}?` : '?', until: this.now + PEEK_MS };
      p.next = PEEK_MS;
    });
  }

  // ---------------------------------------------------------------- actions
  petPet(id) {
    const p = this.pet(id);
    if (!p) return;
    this.activity();
    this.setState(p, 'happy', { ms: HAPPY_MS });
    this.effects.push({ type: 'heart', x: p.x, y: 0, born: this.now, ttl: 1200 });
    this.emit('petted', { id });
  }

  treat() {
    this.activity();
    for (const p of this.pets) {
      this.setState(p, 'happy', { ms: HAPPY_MS });
      this.effects.push({ type: 'treat', x: p.x + 8 * p.dir, y: 0, born: this.now, ttl: 1000 });
    }
    this.emit('treat', {});
  }

  nap() {
    for (const p of this.pets) this.setState(p, 'sleep');
  }

  throwBall() {
    this.activity();
    const fromLeft = this.rng() < 0.5;
    this.ball = {
      x: fromLeft ? 6 : this.width - 6,
      y: 30, // height above ground
      vx: (fromLeft ? 1 : -1) * (50 + this.rng() * 40),
      vy: 90 + this.rng() * 40,
      born: this.now,
    };
    for (const p of this.pets) if (p.state === 'sleep') this.setState(p, 'idle');
  }

  /** Hit test in yard coordinates (x from left, yUp from the ground). */
  petAt(x, yUp) {
    for (let i = this.pets.length - 1; i >= 0; i--) {
      const p = this.pets[i];
      if (Math.abs(x - p.x) <= 13 && yUp >= 0 && yUp <= 24) return p;
    }
    return null;
  }

  // ---------------------------------------------------------------- core
  setState(p, state, { ms } = {}) {
    p.state = state;
    p.stateT = 0;
    p.frame = 0;
    p.frameT = 0;
    p.until = ms ? this.now + ms : null;
    p.anim = state === 'walk' ? this.moveAnim(p) : state;
    if (state !== 'walk') { p.target = null; p.after = null; }
    if (state === 'idle') p.next = 2000 + this.rng() * 5000;
  }

  moveAnim(p) {
    if (!this.flyers[p.kind]) return 'walk';
    const far = p.target != null && Math.abs(p.target - p.x) > 50;
    return far ? 'fly' : 'walk';
  }

  walkTo(p, x, after) {
    p.target = clamp(x, EDGE, this.width - EDGE);
    p.after = after || null;
    p.dir = p.target >= p.x ? 1 : -1;
    p.state = 'walk';
    p.stateT = 0;
    p.until = null;
    p.anim = this.moveAnim(p);
  }

  update(dt) {
    if (this.paused) return;
    this.now += dt;
    const s = dt / 1000;
    this.updateBall(s);
    for (const p of this.pets) this.updatePet(p, dt, s);
    this.effects = this.effects.filter((e) => this.now - e.born < e.ttl);
    if (this.settings.breakNudge && this.now - this.lastBreak >= this.settings.breakEveryMs) {
      this.lastBreak = this.now;
      const p = this.pets[0];
      if (p) {
        this.setState(p, 'happy', { ms: 2500 });
        p.bubble = { text: 'Stretch break?', until: this.now + 6000 };
        this.emit('break', {});
      }
    }
  }

  updatePet(p, dt, s) {
    p.stateT += dt;
    // animate
    const count = this.anims[p.kind]?.[p.anim] || 1;
    const durs = this.durations[p.anim] || [200];
    p.frameT += dt;
    while (p.frameT >= durs[p.frame % durs.length]) {
      p.frameT -= durs[p.frame % durs.length];
      p.frame = (p.frame + 1) % count;
    }
    if (p.bubble && this.now >= p.bubble.until) p.bubble = null;

    // ball chase overrides wandering for awake pets
    if (this.ball && p.state !== 'sleep' && p.state !== 'happy') {
      const reach = clamp(this.ball.x, EDGE, this.width - EDGE);
      if (Math.abs(reach - p.x) > 5) {
        if (p.state !== 'walk') this.walkTo(p, this.ball.x, null);
        p.target = clamp(this.ball.x, EDGE, this.width - EDGE);
        p.dir = p.target >= p.x ? 1 : -1;
      } else if (this.ball.y < 4 && Math.abs(this.ball.x - p.x) <= 16) {
        // reached the ball: kick it and celebrate
        this.ball.vx = p.dir * (60 + this.rng() * 40);
        this.ball.vy = 80 + this.rng() * 40;
        this.setState(p, 'happy', { ms: 900 });
        this.emit('kick', { id: p.id });
      }
    }

    switch (p.state) {
      case 'walk': {
        const speed = (this.speeds[p.kind] || 22) * (p.anim === 'fly' ? 1.8 : 1);
        const dx = p.target - p.x;
        const step = speed * s;
        if (Math.abs(dx) <= step) {
          p.x = p.target;
          const after = p.after;
          if (after) { p.after = null; after(); } else this.setState(p, 'idle');
        } else {
          p.x += Math.sign(dx) * step;
          p.dir = Math.sign(dx);
          p.anim = this.moveAnim(p);
        }
        break;
      }
      case 'happy':
        if (p.until != null && this.now >= p.until) this.setState(p, 'idle');
        break;
      case 'idle':
        p.next -= dt;
        if (this.settings.reactions && this.now - this.lastActivity >= this.settings.sleepAfterMs && !this.ball) {
          this.setState(p, 'sleep');
        } else if (p.next <= 0) {
          const t = EDGE + this.rng() * (this.width - 2 * EDGE);
          this.walkTo(p, t, null);
        }
        break;
      default:
        break;
    }
  }

  updateBall(s) {
    const b = this.ball;
    if (!b) return;
    b.vy -= GRAVITY * s;
    b.x += b.vx * s;
    b.y += b.vy * s;
    if (b.y <= 0) {
      b.y = 0;
      b.vy = Math.abs(b.vy) > 30 ? -b.vy * 0.55 : 0;
      b.vx *= 0.8;
    }
    if (b.x < 3) { b.x = 3; b.vx = Math.abs(b.vx) * 0.7; }
    if (b.x > this.width - 3) { b.x = this.width - 3; b.vx = -Math.abs(b.vx) * 0.7; }
    if (b.y === 0) b.vx *= Math.pow(0.35, s); // rolling friction
    // the ball is put away after 25 s of play
    if (this.now - b.born > 25000) this.ball = null;
  }

  /** Plain snapshot for renderers and tests. */
  snapshot() {
    return {
      pets: this.pets.map((p) => ({
        id: p.id, kind: p.kind, name: p.name, x: p.x, dir: p.dir,
        state: p.state, anim: p.anim, frame: p.frame, bubble: p.bubble?.text || null,
      })),
      ball: this.ball ? { x: this.ball.x, y: this.ball.y } : null,
      effects: this.effects.map((e) => ({ ...e, age: this.now - e.born })),
    };
  }
}

export function shortAddress(address) {
  if (!address || typeof address !== 'string') return '';
  const a = address.includes('!') ? address.split('!').pop() : address;
  return a.replace(/\$/g, '').split(':')[0].slice(0, 8);
}

function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

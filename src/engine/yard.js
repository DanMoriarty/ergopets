// ErgoPets engine: renderer-agnostic and Office-agnostic.
// World units are sprite pixels, y grows downward, and times are milliseconds.
// The engine only receives *signals* (an edit happened, the selection moved).
// It never sees cell values. Pets never speak: they show emotes.
//
// Surfaces a pet can be on: 'ground', 'wallL', 'wallR', 'air' (flying) or a
// perch id. Perches are platforms the pane reports (the date chip, the leaf button).

export const FRAME = 32;
export const EDGE = 14;          // keeps a pet's whole frame inside the yard
export const GROUND_OFFSET = 34; // feet line above the bottom of the yard (matches scene-*.png)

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
  reactions: true,        // nap when idle, wake on edits, peek at selections
  sleepAfterMs: 120000,
  breakNudge: false,
  breakEveryMs: 50 * 60000,
  climbing: true,         // pets explore the walls and perches
};

const GRAVITY = 260;
const HAPPY_MS = 1300;
const PEEK_MS = 2600;
const PEEK_COOLDOWN_MS = 15000;
const CLIMB_FACTOR = 0.6;
const FLY_FACTOR = 1.8;
const FIXED = new Set(['ground', 'wallL', 'wallR', 'air']);
const BOWL_SIZE = 4;

export class Yard {
  constructor({ width, height = 200, anims, durations, speeds = {}, flyers = {}, nonClimbers = {}, rng = makeRng(7), settings = {} }) {
    this.width = width;
    this.height = height;
    this.anims = anims;
    this.durations = durations;
    this.speeds = speeds;
    this.flyers = flyers;
    this.nonClimbers = nonClimbers;
    this.rng = rng;
    this.settings = { ...DEFAULT_SETTINGS, ...settings };
    this.pets = [];
    this.perches = [];
    this.ball = null;
    this.bowl = null;     // { x, food } once the pane places it
    this.effects = [];
    this.now = 0;
    this.lastActivity = 0;
    this.lastPeek = -Infinity;
    this.lastBreak = 0;
    this.paused = false;
    this.listeners = {};
  }

  get groundY() { return this.height - GROUND_OFFSET; }

  on(evt, fn) { (this.listeners[evt] ||= []).push(fn); }
  emit(evt, data) { (this.listeners[evt] || []).forEach((fn) => fn(data)); }

  addPet({ id, kind, name }) {
    const pet = {
      id, kind, name,
      x: EDGE + this.rng() * Math.max(1, this.width - 2 * EDGE), y: this.groundY,
      surface: 'ground', dir: this.rng() < 0.5 ? 1 : -1,
      state: 'idle', anim: 'idle', frame: 0, frameT: 0,
      plan: [], until: null, next: 1500 + this.rng() * 3000, emote: null,
    };
    this.pets.push(pet);
    return pet;
  }

  removePet(id) { this.pets = this.pets.filter((p) => p.id !== id); }
  pet(id) { return this.pets.find((p) => p.id === id); }
  perch(id) { return this.perches.find((q) => q.id === id); }

  resize(width, height = this.height) {
    this.width = width;
    this.height = height;
    if (this.bowl) this.bowl.x = clamp(this.bowl.x, EDGE, width - EDGE);
    for (const p of this.pets) {
      if (p.surface === 'ground') { p.y = this.groundY; p.x = clamp(p.x, EDGE, width - EDGE); }
      if (p.surface === 'wallR') p.x = width;
      if (p.surface === 'wallL' || p.surface === 'wallR') p.y = clamp(p.y, 20, this.groundY);
      if (p.surface === 'air') p.x = clamp(p.x, 0, width);
      if (p.plan.length && p.surface === 'ground') { p.plan = []; this.setState(p, 'idle'); }
    }
  }

  /** Platforms from the pane: [{ id, x0, x1, y }] in world coordinates. */
  setPerches(list) {
    this.perches = list.filter((q) => q.x1 - q.x0 >= 10 && q.y > 20 && q.y < this.groundY - 20);
    for (const p of this.pets) {
      const onLost = !FIXED.has(p.surface) && !this.perch(p.surface);
      const planLost = p.plan.some((s) => s.surface && !FIXED.has(s.surface) && !this.perch(s.surface));
      if (onLost || planLost) this.drop(p);
      else if (!FIXED.has(p.surface)) p.y = this.perch(p.surface).y;
    }
  }

  /** The pet loses its footing or its way: it lands safely on the ground. */
  drop(p) {
    p.surface = 'ground';
    p.y = this.groundY;
    p.x = clamp(p.x, EDGE, this.width - EDGE);
    p.plan = [];
    this.setState(p, 'happy', { ms: 700 });
  }

  // ---------------------------------------------------------------- signals
  activity() { this.lastActivity = this.now; }

  /** A worksheet edit happened. No values are passed in. */
  onEdit() {
    this.activity();
    if (!this.settings.reactions) return;
    for (const p of this.pets) {
      if (p.state === 'sleep') {
        this.setState(p, 'happy', { ms: HAPPY_MS });
        this.emote(p, '!', 1200);
      }
    }
  }

  /** The selection moved. Pets don't talk, so the address isn't needed. */
  onSelect() {
    this.activity();
    if (!this.settings.reactions || this.now - this.lastPeek < PEEK_COOLDOWN_MS) return;
    const awake = this.pets.filter((p) => p.surface === 'ground' && (p.state === 'idle' || p.state === 'walk'));
    if (!awake.length) return;
    this.lastPeek = this.now;
    const p = awake[Math.floor(this.rng() * awake.length)];
    this.go(p, [{ type: 'walk', x: EDGE, surface: 'ground' }, { type: 'face', dir: -1 }, { type: 'emote', emote: '?', ms: PEEK_MS }]);
  }

  /** Awake pets on the ground trot over to x (e.g. the pointer on the website). */
  follow(x) {
    this.activity();
    let i = 0;
    for (const p of this.pets) {
      if (p.surface !== 'ground' || (p.state !== 'idle' && p.state !== 'walk') || p.plan.some((st) => st.type === 'eat')) continue;
      const offset = (i % 2 ? 1 : -1) * (16 + 30 * Math.floor(i / 2)); // stand side by side, not stacked
      i += 1;
      const spot = clamp(x + offset, EDGE, this.width - EDGE);
      if (Math.abs(spot - p.x) > 4) this.go(p, [{ type: 'walk', x: spot, surface: 'ground' }, { type: 'face', dir: offset > 0 ? -1 : 1 }]);
    }
  }

  // ---------------------------------------------------------------- food bowl
  /** Place the bowl on the ground at x (keeps its food). */
  setBowl(x) {
    this.bowl = { x: clamp(x, EDGE, this.width - EDGE), food: this.bowl?.food ?? 0, ringAt: this.bowl?.ringAt ?? -Infinity };
  }

  /** Top the bowl up (it holds one serving per pet, up to 4). */
  fillBowl() {
    if (!this.bowl) return;
    this.bowl.food = BOWL_SIZE;
    this.emit('fill', {});
  }

  /** Ring/shake the bowl: every pet comes running, waking up if needed, to eat. */
  ringBowl() {
    if (!this.bowl) return;
    this.activity();
    this.bowl.ringAt = this.now;
    this.emit('ring', {});
    const order = [...this.pets].sort((a, b) => Math.abs(a.x - this.bowl.x) - Math.abs(b.x - this.bowl.x));
    order.forEach((p, i) => {
      const side = i % 2 ? 1 : -1;
      const spot = clamp(this.bowl.x + side * (12 + 12 * Math.floor(i / 2)), EDGE, this.width - EDGE);
      if (p.state === 'sleep') this.emote(p, '!', 900);
      if (p.surface === 'wallL' || p.surface === 'wallR') this.drop(p);
      this.go(p, [...this.route(p, 'ground', spot), { type: 'eat' }]);
    });
  }

  // ---------------------------------------------------------------- actions
  petPet(id) {
    const p = this.pet(id);
    if (!p) return;
    this.activity();
    p.plan = [];
    if (p.surface === 'air') this.drop(p);
    this.setState(p, 'happy', { ms: HAPPY_MS });
    const [cx, cy] = this.centre(p);
    this.effects.push({ type: 'heart', x: cx, y: cy - 18, born: this.now, ttl: 1200 });
    this.emit('petted', { id, x: cx, y: cy });
  }

  treat() {
    this.activity();
    for (const p of this.pets) {
      p.plan = [];
      if (p.surface === 'air') this.drop(p);
      this.setState(p, 'happy', { ms: HAPPY_MS });
      const [cx, cy] = this.centre(p);
      this.effects.push({ type: 'treat', x: cx + 8 * (p.dir || 1), y: cy + 10, born: this.now, ttl: 1000 });
    }
    this.emit('treat', {});
  }

  nap() {
    for (const p of this.pets) {
      if (p.surface === 'air' || p.surface === 'wallL' || p.surface === 'wallR') this.drop(p);
      p.plan = [];
      this.setState(p, 'sleep');
    }
  }

  throwBall() {
    this.activity();
    const fromLeft = this.rng() < 0.5;
    this.ball = {
      x: fromLeft ? 6 : this.width - 6, y: 30,
      vx: (fromLeft ? 1 : -1) * (50 + this.rng() * 40), vy: 90 + this.rng() * 40, born: this.now,
    };
    for (const p of this.pets) if (p.state === 'sleep') this.setState(p, 'idle');
  }

  /** Hit test in world coordinates (y from the top). */
  petAt(x, y) {
    for (let i = this.pets.length - 1; i >= 0; i--) {
      const p = this.pets[i];
      const [cx, cy] = this.centre(p);
      if (Math.abs(x - cx) <= 13 && Math.abs(y - cy) <= 13) return p;
    }
    return null;
  }

  /** Centre of a pet's body, for hit tests and effects. */
  centre(p) {
    if (p.surface === 'wallL') return [13, p.y];
    if (p.surface === 'wallR') return [this.width - 13, p.y];
    return [p.x, p.y - 12];
  }

  // ---------------------------------------------------------------- planning
  emote(p, type, ms) { p.emote = { type, until: this.now + ms }; }

  setState(p, state, { ms } = {}) {
    p.state = state;
    p.frame = 0;
    p.frameT = 0;
    p.until = ms ? this.now + ms : null;
    p.anim = state;
    if (state === 'idle') p.next = 2000 + this.rng() * 5000;
  }

  go(p, steps) {
    p.plan = steps.slice();
    this.startStep(p);
  }

  canClimb(p) { return this.settings.climbing && !this.nonClimbers[p.kind]; }

  sideOf(q) { return q.x0 < this.width - q.x1 ? 'wallL' : 'wallR'; }

  /** Steps that take a pet from where it is to (surface, x). */
  route(p, surface, x) {
    if (p.surface === surface) return [{ type: 'walk', x, surface }];
    if (this.flyers[p.kind]) {
      const y = surface === 'ground' ? this.groundY : this.perch(surface).y;
      return [{ type: 'fly', x, y, surface }];
    }
    const steps = [];
    if (p.surface !== 'ground') {
      const q = this.perch(p.surface);
      const wall = q ? this.sideOf(q) : p.surface;
      if (q) steps.push({ type: 'walk', x: wall === 'wallL' ? q.x0 : q.x1, surface: p.surface }, { type: 'hop', surface: wall });
      steps.push({ type: 'climb', y: this.groundY, surface: wall }, { type: 'hop', surface: 'ground' });
    }
    if (surface === 'ground') return [...steps, { type: 'walk', x, surface: 'ground' }];
    const q = this.perch(surface);
    const wall = this.sideOf(q);
    steps.push(
      { type: 'walk', x: wall === 'wallL' ? EDGE : this.width - EDGE, surface: 'ground' },
      { type: 'hop', surface: wall },
      { type: 'climb', y: q.y, surface: wall },
      { type: 'hop', surface, x: wall === 'wallL' ? q.x0 + 4 : q.x1 - 4 },
      { type: 'walk', x, surface },
    );
    return steps;
  }

  startStep(p) {
    const s = p.plan[0];
    if (!s) { this.setState(p, 'idle'); return; }
    switch (s.type) {
      case 'walk': p.state = 'walk'; p.anim = 'walk'; p.until = null; break;
      case 'climb': p.state = 'climb'; p.anim = 'walk'; p.until = null; break;
      case 'fly': p.state = 'fly'; p.anim = 'fly'; p.surface = 'air'; p.until = null; break;
      case 'hop': this.hop(p, s); this.nextStep(p); break;
      case 'face': p.dir = s.dir; this.nextStep(p); break;
      case 'eat': {
        p.plan = [];
        const b = this.bowl;
        if (b) p.dir = b.x >= p.x ? 1 : -1;
        if (b && b.food > 0) {
          b.food -= 1;
          this.setState(p, 'happy', { ms: 1600 });
          this.effects.push({ type: 'crumbs', x: b.x, y: this.groundY, born: this.now, ttl: 900 });
          this.emit('ate', { id: p.id, x: p.x, y: p.y });
        } else {
          this.setState(p, 'idle');
          this.emote(p, '?', 1500);
        }
        break;
      }
      case 'emote':
        p.plan = [];
        this.setState(p, 'idle');
        this.emote(p, s.emote, s.ms);
        p.next = s.ms;
        break;
      default: this.nextStep(p);
    }
  }

  nextStep(p) { p.plan.shift(); this.startStep(p); }

  hop(p, s) {
    p.surface = s.surface;
    if (s.surface === 'wallL') p.x = 0;
    else if (s.surface === 'wallR') p.x = this.width;
    else if (s.surface === 'ground') { p.y = this.groundY; p.x = p.x < this.width / 2 ? EDGE : this.width - EDGE; }
    else { const q = this.perch(s.surface); p.y = q.y; p.x = s.x ?? p.x; }
  }

  wander(p) {
    const r = this.rng();
    const roam = (q) => q.x0 + 6 + this.rng() * Math.max(1, q.x1 - q.x0 - 12);
    if (p.surface === 'ground' && this.perches.length && (this.canClimb(p) || this.flyers[p.kind]) && r < 0.25) {
      const q = this.perches[Math.floor(this.rng() * this.perches.length)];
      this.go(p, this.route(p, q.id, roam(q)));
    } else if (p.surface !== 'ground' && r < 0.5) {
      this.go(p, this.route(p, 'ground', EDGE + this.rng() * (this.width - 2 * EDGE)));
    } else if (p.surface === 'ground') {
      this.go(p, [{ type: 'walk', x: EDGE + this.rng() * (this.width - 2 * EDGE), surface: 'ground' }]);
    } else {
      const q = this.perch(p.surface);
      if (q) this.go(p, [{ type: 'walk', x: roam(q), surface: p.surface }]);
      else this.drop(p);
    }
  }

  // ---------------------------------------------------------------- update
  update(dt) {
    if (this.paused) return;
    this.now += dt;
    const s = dt / 1000;
    this.updateBall(s);
    for (const p of this.pets) this.updatePet(p, dt, s);
    this.effects = this.effects.filter((e) => this.now - e.born < e.ttl);
    if (this.settings.breakNudge && this.now - this.lastBreak >= this.settings.breakEveryMs) {
      this.lastBreak = this.now;
      for (const p of this.pets) if (p.state !== 'sleep' && !p.plan.length) this.setState(p, 'happy', { ms: 2500 });
      this.emit('break', {});
    }
  }

  updatePet(p, dt, s) {
    const anims = this.anims[p.kind] || {};
    const count = anims[p.anim] || anims.walk || 1;
    const durs = this.durations[p.anim] || [200];
    p.frameT += dt;
    while (p.frameT >= durs[p.frame % durs.length]) {
      p.frameT -= durs[p.frame % durs.length];
      p.frame = (p.frame + 1) % count;
    }
    if (p.emote && this.now >= p.emote.until) p.emote = null;

    // ground pets chase the ball
    if (this.ball && p.surface === 'ground' && (p.state === 'idle' || p.state === 'walk') && !p.plan.some((st) => st.type === 'eat')) {
      const reach = clamp(this.ball.x, EDGE, this.width - EDGE);
      if (Math.abs(reach - p.x) > 5) {
        p.plan = [{ type: 'walk', x: reach, surface: 'ground' }];
        p.state = 'walk';
        p.anim = 'walk';
      } else if (this.ball.y < 4 && Math.abs(this.ball.x - p.x) <= 16) {
        this.ball.vx = (p.dir || 1) * (60 + this.rng() * 40);
        this.ball.vy = 80 + this.rng() * 40;
        p.plan = [];
        this.setState(p, 'happy', { ms: 900 });
        this.emit('kick', { id: p.id });
      }
    }

    const speed = this.speeds[p.kind] || 22;
    const step = p.plan[0];
    switch (p.state) {
      case 'walk': {
        if (!step) { this.setState(p, 'idle'); break; }
        const dx = step.x - p.x;
        const d = speed * s;
        if (Math.abs(dx) <= d) { p.x = step.x; this.nextStep(p); } else { p.x += Math.sign(dx) * d; p.dir = Math.sign(dx); }
        break;
      }
      case 'climb': {
        if (!step) { this.drop(p); break; }
        const dy = step.y - p.y;
        const d = speed * CLIMB_FACTOR * s;
        if (Math.abs(dy) <= d) { p.y = step.y; this.nextStep(p); } else { p.y += Math.sign(dy) * d; p.dir = Math.sign(dy); }
        break;
      }
      case 'fly': {
        if (!step) { this.drop(p); break; }
        const dx = step.x - p.x;
        const dy = step.y - p.y;
        const dist = Math.hypot(dx, dy);
        const d = speed * FLY_FACTOR * s;
        if (dist <= d) { p.x = step.x; p.y = step.y; p.surface = step.surface; this.nextStep(p); } else {
          p.x += (dx / dist) * d;
          p.y += (dy / dist) * d;
          if (Math.abs(dx) > 0.5) p.dir = Math.sign(dx);
        }
        break;
      }
      case 'happy':
        if (p.until != null && this.now >= p.until) this.setState(p, 'idle');
        break;
      case 'idle':
        p.next -= dt;
        if (this.settings.reactions && this.now - this.lastActivity >= this.settings.sleepAfterMs && !this.ball) this.setState(p, 'sleep');
        else if (p.next <= 0) this.wander(p);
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
    if (b.y === 0) b.vx *= Math.pow(0.35, s);
    if (this.now - b.born > 25000) this.ball = null;
  }

  snapshot() {
    return {
      pets: this.pets.map((p) => ({
        id: p.id, kind: p.kind, name: p.name, x: p.x, y: p.y, surface: p.surface, dir: p.dir,
        state: p.state, anim: p.anim, frame: p.frame, emote: p.emote?.type || null,
      })),
      ball: this.ball ? { x: this.ball.x, y: this.ball.y } : null,
      bowl: this.bowl ? { x: this.bowl.x, food: this.bowl.food, ringing: this.now - this.bowl.ringAt < 700 } : null,
      effects: this.effects.map((e) => ({ ...e, age: this.now - e.born })),
    };
  }
}

function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

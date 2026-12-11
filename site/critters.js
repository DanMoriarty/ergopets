// Pets that leave the yard as you read: one drops to the bottom of the window
// when you stop scrolling and sees stars, and the frog climbs the right edge.
const DIZZY_MS = 2600;
const SITE_STILL_MS = 450;     // scrolling has "stopped" after this long
const DROP_COOLDOWN_MS = 5000;
const FALLERS = ['capy', 'miso', 'biscuit', 'swifty'];
const CRY = { swift: 'Chirp!', cat: 'Mew!', dog: 'Woof!', capybara: 'Squeak!', frog: 'Ribbit!' };

export function startCritters({ data, bank, scale }) {
  const hero = document.getElementById('hero');
  const layer = document.createElement('div');
  layer.id = 'critters';
  document.body.append(layer);

  const make = (id, label) => {
    const el = document.createElement('button');
    el.type = 'button';
    el.className = 'critter';
    el.dataset.pet = id;
    el.setAttribute('aria-label', label);
    el.hidden = true;
    const cv = document.createElement('canvas');
    cv.width = 32; cv.height = 32;
    el.append(cv);
    layer.append(el);
    return { id, el, cv, drawn: '' };
  };
  const draw = (c, anim, frame, mirror) => {
    const key = `${c.id}/${anim}/${frame % 4}/${mirror}`;
    if (key === c.drawn) return;
    c.drawn = key;
    const ctx = c.cv.getContext('2d');
    ctx.clearRect(0, 0, 32, 32);
    ctx.drawImage(bank.frame({ id: c.id, kind: c.id }, anim, frame, mirror).canvas, 0, 0);
  };
  const say = (x, y, text) => {
    const el = document.createElement('div');
    el.className = 'pop';
    el.textContent = text;
    el.style.left = `${x}px`;
    el.style.top = `${y}px`;
    layer.append(el);
    setTimeout(() => el.remove(), 1400);
  };
  const cry = (c) => {
    const r = c.el.getBoundingClientRect();
    say(Math.min(innerWidth - 60, r.left + r.width / 2), r.top + 8, `${CRY[data.pets[c.id].animal]} ♥`);
  };
  const size = () => 32 * (scale() === 4 ? 3 : 2); // smaller than the yard so the page stays readable

  const pastHero = () => hero.getBoundingClientRect().bottom < innerHeight * 0.35;

  // ------------------------------------------------------------ the faller
  let faller = null;   // { c, state, x, y, vy, t, dir, bounced }
  let turn = 0, lastDrop = -Infinity, stopTimer = 0;

  function drop() {
    if (faller || !pastHero() || performance.now() - lastDrop < DROP_COOLDOWN_MS) return false;
    const id = FALLERS[turn++ % FALLERS.length];
    const c = make(id, `${data.pets[id].name} took a tumble. Click to help.`);
    const s = size();
    const x = innerWidth * 0.12 + Math.random() * Math.max(1, innerWidth * 0.65 - s);
    faller = { c, state: 'fall', x, y: -s, vy: 120, t: 0, dir: x > innerWidth / 2 ? 1 : -1, bounced: false };
    const stars = document.createElement('span');
    stars.className = 'stars';
    stars.innerHTML = '<i></i><i></i><i></i>';
    c.el.append(stars);
    c.el.hidden = false;
    c.el.addEventListener('click', () => {
      cry(c);
      faller.state = 'happy';
      faller.t = 0;
    });
    lastDrop = performance.now();
    return true;
  }

  function stepFaller(dt) {
    const f = faller;
    const s = size();
    const floor = innerHeight - s * (31 / 32);
    f.t += dt;
    let anim = 'idle', frame = Math.floor(f.t / 220), tilt = 0;
    if (f.state === 'fall') {
      f.vy += 2200 * dt / 1000;
      f.y += f.vy * dt / 1000;
      anim = 'happy';
      tilt = (f.t / 3) * f.dir % 360;
      if (f.y >= floor) {
        f.y = floor;
        if (!f.bounced) { f.bounced = true; f.vy = -420; } else { f.state = 'dizzy'; f.t = 0; }
      }
    } else if (f.state === 'dizzy') {
      f.y = floor;
      tilt = Math.sin(f.t / 160) * 12;
      if (f.t > DIZZY_MS) { f.state = 'happy'; f.t = 0; }
    } else if (f.state === 'happy') {
      f.y = floor;
      anim = 'happy'; frame = Math.floor(f.t / 150);
      if (f.t > 1300) { f.state = 'leave'; f.t = 0; }
    } else {
      f.y = floor;
      anim = 'walk'; frame = Math.floor(f.t / 160);
      f.x += f.dir * 90 * dt / 1000;
      if (f.x < -s || f.x > innerWidth) { f.c.el.remove(); faller = null; lastDrop = performance.now(); return; }
    }
    f.c.el.dataset.state = f.state;
    f.c.el.style.transform = `translate(${f.x}px, ${f.y}px)`;
    f.c.cv.style.transform = `rotate(${tilt}deg)`;
    draw(f.c, anim, frame, f.dir < 0);
  }

  addEventListener('scroll', () => {
    clearTimeout(stopTimer);
    stopTimer = setTimeout(drop, SITE_STILL_MS);
  }, { passive: true });

  // ------------------------------------------------------------ the climber
  const frog = make('frog', 'Pickle the frog is climbing the page. Click to say hello.');
  const climb = { y: innerHeight * 0.6, dir: -1, t: 0, rest: 0, hop: 0 };
  frog.el.addEventListener('click', () => {
    cry(frog);
    climb.hop = 600;
    climb.dir *= -1;
    climb.rest = 0;
  });

  function stepFrog(dt) {
    // Pickle is also in the nap scene, so step off the edge while that one is on screen.
    const napRow = document.getElementById('nap').getBoundingClientRect().bottom - 60;
    frog.el.hidden = !pastHero() || (napRow > 0 && napRow < innerHeight);
    if (frog.el.hidden) return;
    const s = size();
    const top = 70, bottom = Math.max(top + 1, innerHeight - s * 2);
    climb.t += dt;
    if (climb.rest > 0) climb.rest -= dt;
    else {
      climb.y += climb.dir * 46 * dt / 1000;
      if (Math.random() < dt / 7000) climb.rest = 900 + Math.random() * 1600;
    }
    if (climb.y <= top) { climb.y = top; climb.dir = 1; }
    if (climb.y >= bottom) { climb.y = bottom; climb.dir = -1; }
    climb.hop = Math.max(0, climb.hop - dt);
    const out = Math.sin((climb.hop / 600) * Math.PI) * s * 0.6; // springs off the edge when clicked
    // The sprite's feet are two pixels above its bottom edge; turned on its side they meet the window's edge.
    frog.el.style.transform = `translate(${document.documentElement.clientWidth - s * (30 / 32) - out}px, ${climb.y}px)`;
    frog.cv.style.transform = 'rotate(-90deg)';
    const moving = climb.rest <= 0;
    draw(frog, moving ? 'walk' : 'idle', Math.floor(climb.t / (moving ? 180 : 420)), climb.dir > 0);
  }

  return {
    step(dt) {
      const s = `${size()}px`;
      layer.style.setProperty('--critter', s);
      if (faller) stepFaller(dt);
      stepFrog(dt);
    },
    drop,
  };
}

// Can the gun be worked by every kind of hand, and does leaving it half way leave anything behind?
//   node tools/gunhands.mjs [mouse|touch|keys|pad ...] [leave] [--shots dir]
// Hands: a small loop looks at where the lead mark is and turns the gun toward it, fires when it is there, vents and pauses.
// The mouse and the keys are the events a browser would send, the pad is a pretend one, the two thumbs are real touches.
// Leave: thrown out in the middle of a fight five times (TIMES=n for another number), counting what is held on the card, in
// the scenes and on the page each time, and then gets up properly.
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { serve } from './serve.mjs';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const args = process.argv.slice(2);
const si = args.indexOf('--shots');
const out = si < 0 ? null : args.splice(si, 2)[1];
if (out) mkdirSync(out, { recursive: true });
const kinds = args.length ? args : ['mouse', 'touch', 'keys', 'pad', 'leave'];
const s = await serve();
const b = await chromium.launch();
let bad = 0;
const DEG = Math.PI / 180;

async function open(kind, beat) {
  const touch = kind === 'touch';
  const size = touch ? { width: 844, height: 390 } : { width: 640, height: 360 };
  const c = await b.newContext({ viewport: size, hasTouch: touch, isMobile: touch });
  const p = await c.newPage();
  p.on('pageerror', (e) => (bad++, console.log(kind, 'PAGE ERROR', (e.stack || e.message).slice(0, 600))));
  p.on('console', (m) => m.type() === 'error' && (bad++, console.log(kind, 'ERROR', m.text().slice(0, 400))));
  await p.addInitScript(() => {
    localStorage.setItem('diapason.v1', JSON.stringify({ settings: { quality: 'low' } }));
    const buttons = Array.from({ length: 17 }, () => ({ pressed: false, value: 0 }));
    const pad = { connected: false, mapping: 'standard', id: 'pretend', index: 0, axes: [0, 0, 0, 0], buttons, timestamp: 0 };
    window.pad = pad;
    navigator.getGamepads = () => (pad.connected ? [pad] : []);
  });
  await p.goto(`http://127.0.0.1:${s.port}/index.html`);
  await p.waitForFunction('window.diapason?.ready===true', null, { timeout: 90000 });
  await p.evaluate(async (id) => {
    const G = window.diapason;
    G.manual = true;
    G.engine.adaptive = false;
    const { LEVELS } = await import('/src/levels/index.js');
    LEVELS.dev = { title: 'dev', sub: 'dev', load: () => import('/tools/turretroom.js') };
    window.beat = id;
    await G.goto('dev', id);
    window.step = (sec) => G.sim(sec, 1 / 30);
  }, beat);
  for (let i = 0; i < 60 && !(await p.evaluate('window.diapason.mode?.T.seat >= 1')); i++) await p.evaluate('step(0.1)');
  await p.waitForFunction("!document.querySelector('.load')", null, { timeout: 9000 }).catch(() => {});
  return p;
}

/** Put the eyes in the page: how far the aim is from the mark, to the right and down, in radians. */
const eyes = () => {
  window.look = () => {
    const T = window.diapason.mode?.T;
    if (!T || T.leaving) return { over: true };
    const f = T.foes.find((x) => x.alive && !x.minor);
    if (!f) return { none: true, x: 0, y: 0, far: 0, heat: T.heat, down: T.kills, shots: T.shots };
    const v = f.pos.clone();
    const far = T.lead(f, v);
    let d = Math.atan2(-v.x, -v.z) - T.aim.yaw;
    d -= Math.round(d / (2 * Math.PI)) * 2 * Math.PI;
    return { x: -d, y: T.aim.pitch - Math.atan2(v.y, Math.hypot(v.x, v.z)), far, heat: T.heat, down: T.kills, shots: T.shots };
  };
  window.cap = (v, k) => Math.max(-k, Math.min(k, v));
};
/** One hand, one loop, in the page, through the events a browser would send. Runs `n` steps of a twentieth of a second. */
const work = async ([kind, n]) => {
  const DEG = Math.PI / 180;
  const view = document.getElementById('view');
  const held = (window.held ||= new Set());
  const press = (what, on) => {
    if (on === held.has(what)) return;
    on ? held.add(what) : held.delete(what);
    if (kind === 'mouse')
      view.dispatchEvent(new MouseEvent(on ? 'mousedown' : 'mouseup', { bubbles: true, button: what === 'aim' ? 2 : 0 }));
    else if (kind === 'keys') window.dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { bubbles: true, code: what }));
    else Object.assign(pad.buttons[7], { pressed: on, value: +on });
  };
  let r = window.look();
  for (let i = 0; i < n && !r.over && r.down < 2; i++) {
    const want = !r.none && Math.hypot(r.x, r.y) < 1.7 * DEG && r.far < 900 && r.heat < 0.8;
    if (kind === 'mouse') {
      const [movementX, movementY] = [cap((r.x / 0.0022 / 0.85) * 0.5, 90), cap((r.y / 0.0022 / 0.85) * 0.5, 60)];
      view.dispatchEvent(new MouseEvent('mousemove', { bubbles: true, movementX, movementY }));
      press('left', want);
    } else if (kind === 'keys') {
      const k = 0.7 * DEG;
      press('ArrowRight', r.x > k);
      press('ArrowLeft', r.x < -k);
      press('ArrowDown', r.y > k);
      press('ArrowUp', r.y < -k);
      press('Space', want);
    } else {
      const g = (v) => (Math.abs(v) < 0.2 * DEG ? 0 : Math.sign(v) * Math.min(1, 0.28 + Math.abs(v) * 2.4));
      pad.axes[2] = g(r.x);
      pad.axes[3] = g(r.y);
      pad.timestamp++;
      press('trigger', want);
    }
    await window.step(0.05);
    r = window.look();
  }
  if (r.down >= 2 || r.over) {
    for (const k of [...held]) press(k, false);
    pad.axes[2] = pad.axes[3] = 0;
  }
  return r;
};

/** Two thumbs: one looks, on the glass, and the other fires, on its button. */
async function thumbs(p, fingers, spot, step, photo, { width, height }) {
  const cap = (v, k) => Math.max(-k, Math.min(k, v));
  const home = { x: width * 0.42, y: height * 0.42 };
  const at = { ...home, on: false };
  const fire = await spot('fire');
  if (!fire) return { down: 0, why: 'no fire button' };
  let firing = false;
  let shot = false;
  const send = (type) => {
    const l = [];
    if (at.on) l.push([at.x, at.y, 1]);
    if (firing) l.push([fire[0], fire[1], 2]);
    return fingers(type, l);
  };
  let r = await p.evaluate('look()');
  for (let i = 0; i < 420 && !r.over && r.down < 2; i++) {
    const want = !r.none && Math.hypot(r.x, r.y) < 2 * DEG && r.far < 900 && r.heat < 0.8;
    if (!at.on) {
      at.on = true;
      Object.assign(at, home);
      await send('touchStart');
    }
    at.x += cap((r.x / 0.0052) * 0.4, 40);
    at.y += cap((r.y / 0.0052) * 0.4, 30);
    await send('touchMove');
    if (at.x < 30 || at.x > width * 0.72 || at.y < 30 || at.y > height - 30) {
      // run out of glass: lift it and start again in the middle
      at.on = false;
      await send('touchEnd');
    }
    if (want !== firing) {
      firing = want;
      await send(firing ? 'touchStart' : 'touchEnd');
    }
    await step(0.05);
    r = await p.evaluate('look()');
    if (firing && !shot && r.shots > 2) {
      shot = true;
      await photo();
    }
  }
  return r;
}

async function hands(kind) {
  const p = await open(kind, 'drill');
  const cdp = await p.context().newCDPSession(p);
  const step = (t = 0.05) => p.evaluate((x) => window.step(x), t);
  const { width, height } = p.viewportSize();
  const fingers = (type, list) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: list.map(([x, y, id]) => ({ x, y, id })) });
  const spot = (name) =>
    p.evaluate((n) => {
      const r = document.querySelector(`.tb-${n}`)?.getBoundingClientRect();
      return r && r.width ? [r.x + r.width / 2, r.y + r.height / 2] : null;
    }, name);
  if (kind === 'pad') await p.evaluate('pad.connected = true');
  if (kind === 'mouse') {
    // the first press takes hold of the pointer
    await p.mouse.click(width / 2, height / 2);
    await p.waitForTimeout(400);
    await step();
  }
  await p.evaluate(eyes);
  const photo = async () => {
    if (!out) return;
    await p.evaluate('diapason.draw()');
    await p.screenshot({ path: `${out}/${kind}.png` });
  };
  let r = {};
  if (kind !== 'touch') {
    for (let k = 0; k < 14 && !r.over && !(r.down >= 2); k++) {
      r = await p.evaluate(work, [kind, 60]);
      if (k === 1) await photo();
    }
  } else r = await thumbs(p, fingers, spot, step, photo, { width, height });
  if (kind === 'touch') await fingers('touchEnd', []);
  await p.evaluate('pad.axes[2] = pad.axes[3] = 0');
  await step(0.2);
  // the vent, whatever it is on
  await p.evaluate('window.diapason.mode && (window.diapason.mode.T.heat = 0.8, window.diapason.mode.T.locked = 0)');
  if (kind === 'touch') {
    const v = await spot('reload');
    if (v) {
      await fingers('touchStart', [[...v, 5]]);
      await step(0.07);
      await fingers('touchEnd', []);
    }
  } else if (kind === 'pad') {
    await p.evaluate('pad.buttons[2].pressed = true, pad.buttons[2].value = 1');
    await step(0.07);
    await p.evaluate('pad.buttons[2].pressed = false, pad.buttons[2].value = 0');
  } else {
    await p.keyboard.down('KeyR');
    await step(0.07);
    await p.keyboard.up('KeyR');
  }
  await step(0.1);
  const vented = await p.evaluate('window.diapason.mode?.T.locked > 1');
  const ok = r.down >= 2 && vented;
  if (!ok) bad++;
  // pausing holds everything where it is
  const still = await p.evaluate(async () => {
    const G = window.diapason;
    const T = G.mode?.T;
    if (!T) return 'no mode';
    G.pause();
    const a = [T.t, T.foes[0]?.pos.x, T.sky.now];
    await G.sim(0.5, 1 / 30);
    const c = [T.t, T.foes[0]?.pos.x, T.sky.now];
    G.resume();
    return a.every((v, i) => v === c[i]);
  });
  if (still !== true) bad++;
  const device = await p.evaluate('diapason.input.device');
  console.log(
    ok ? 'ok  ' : 'FAIL',
    kind.padEnd(6),
    JSON.stringify({ down: r.down, shots: r.shots, vented, paused: still }),
    'device',
    device,
  );
  await p.context().close();
}

const count = () => {
  const G = window.diapason;
  const { memory, programs } = G.engine.renderer.info;
  const sizes = {};
  let nodes = 0;
  G.level.scene.traverse(() => nodes++);
  let sky = 0;
  G.engine.backdrop?.scene.traverse(() => sky++);
  Object.assign(sizes, { geometries: memory.geometries, textures: memory.textures, shaders: programs.length, scene: nodes, sky });
  sizes.page = document.getElementsByTagName('*').length;
  sizes.things = G.level.things.length;
  sizes.loops = G.audio.loops?.size ?? 0;
  return sizes;
};
const tidy = () => {
  const G = window.diapason;
  return {
    mode: G.mode?.name || null,
    fade: +G.engine.post.u.fade.value.toFixed(2),
    gauges: G.hud.gauges.map.size,
    layout: G.touch?.name,
    walking: G.player.active,
    crosshair: G.hud.ret.force?.kind || null,
    mix: G.audio.mixer?.name ?? null,
  };
};

async function leave() {
  const p = await open('leave', 'moths');
  const rows = [];
  const times = +process.env.TIMES || 5;
  for (let i = 0; i < times; i++) {
    // fight for a while, then walk out in the middle of it: moths, the jam, the Long Rest with its hush, a retry
    await p.evaluate(async (n) => {
      const G = window.diapason;
      const T = G.mode.T;
      if (n === 1) {
        T._jam();
        T.harm('mine', T.mount.eye(T.dive).clone().set(40, 30, -200), 0.1);
      }
      if (n === 2) T.battery = 0.01;
      if (n === 3) T.hush(true);
      for (let t = 0; t < 60; t++) await G.sim(0.1, 1 / 30, () => (G.mode?.auto?.(1 / 30, { o: { aim: 0.8 } }), false));
      if (n === 2) {
        G.mode.T.harm('dart', T.dive.set(10, 10, -40), 1);
        await G.sim(0.6, 1 / 30);
      }
    }, i);
    const before = await p.evaluate(tidy);
    await p.evaluate(async () => {
      const G = window.diapason;
      G.input.release?.();
      await G.restart();
      G.draw();
    });
    const { mode } = await p.evaluate(tidy);
    for (let k = 0; k < 40 && !(await p.evaluate('window.diapason.mode?.T.seat >= 1')); k++) await p.evaluate('step(0.1)');
    await p.evaluate('diapason.draw()');
    rows.push(await p.evaluate(count));
    console.log(`left ${i + 1}`, JSON.stringify(before), 'then', mode, JSON.stringify(rows.at(-1)));
  }
  const grew = Object.keys(rows[0]).filter((k) => rows.at(-1)[k] > rows[Math.min(1, rows.length - 1)][k]);
  // out altogether: the room by itself again
  await p.evaluate('void window.diapason.mode.T.end(false)');
  // the next beat sits down again half a second later, so look at the moment in between
  for (let i = 0; i < 40 && (await p.evaluate('!!window.diapason.mode')); i++) await p.evaluate('step(0.1)');
  const last = await p.evaluate(tidy);
  const clean = !last.mode && last.gauges === 0 && last.fade < 0.02 && !last.crosshair;
  if (grew.length || !clean) bad++;
  console.log(grew.length ? `FAIL grew: ${grew.join(' ')}` : 'ok   nothing grew between the second visit and the last');
  console.log(clean ? 'ok  ' : 'FAIL', 'after getting up', JSON.stringify(last));
  await p.context().close();
}

for (const kind of kinds) await (kind === 'leave' ? leave() : hands(kind));
await b.close();
s.close();
process.exit(bad ? 1 : 0);

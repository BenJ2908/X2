// Can every kind of hand fly the boat? Flies the first stretch of FLIGHT (tools/flightroom.js) through the browser's events: a
// mouse, a finger on the glass, the arrow keys, a (pretend) gamepad. It steers for the lane like a person would, late and
// not quite right, and tries fire, lock, boost, brake and the outside view on the way.
//   node tools/flighthands.mjs [mouse|touch|keys|pad ...] [--shots dir]
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { serve } from './serve.mjs';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const args = process.argv.slice(2);
const si = args.indexOf('--shots');
const out = si < 0 ? null : args.splice(si, 2)[1];
if (out) mkdirSync(out, { recursive: true });
const kinds = args.length ? args : ['mouse', 'touch', 'keys', 'pad'];
const s = await serve();
const b = await chromium.launch();
let bad = 0;

async function open(kind) {
  const touch = kind === 'touch';
  const c = await b.newContext({ viewport: touch ? { width: 844, height: 390 } : { width: 960, height: 540 }, hasTouch: touch, isMobile: touch });
  const p = await c.newPage();
  p.on('pageerror', (e) => (bad++, console.log(kind, 'PAGE ERROR', (e.stack || e.message).slice(0, 600))));
  await p.addInitScript(() => {
    localStorage.setItem('diapason.v1', JSON.stringify({ settings: { quality: 'low' } }));
    const pad = {
      connected: false,
      mapping: 'standard',
      id: 'pretend',
      index: 0,
      axes: [0, 0, 0, 0],
      buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })),
    };
    window.pad = pad;
    navigator.getGamepads = () => (pad.connected ? [pad] : []);
  });
  await p.goto(`http://127.0.0.1:${s.port}/index.html`);
  await p.waitForFunction('window.diapason?.ready===true', null, { timeout: 240000 });
  await p.evaluate(async () => {
    const G = window.diapason;
    G.manual = true;
    G.engine.adaptive = false;
    G.flight = { from: 'open', to: 'open', lesson: true };
    const { LEVELS } = await import('/src/levels/index.js');
    LEVELS.dev = { title: 'dev', sub: 'dev', load: () => import('/tools/flightroom.js') };
    await G.goto('dev', 'dissent');
    window.step = (sec) => G.sim(sec, 1 / 60);
    // where the nose ought to point, seen from the nose: right and up, radians
    window.want = () => {
      const F = G.mode;
      if (!F?.boat) return null;
      const { boat } = F;
      const t = F.ahead(Math.max(120, boat.speed * 1.1), boat.pos.clone()).sub(boat.pos);
      const wrap = (a) => a - Math.PI * 2 * Math.round(a / (Math.PI * 2));
      return {
        x: -wrap(Math.atan2(-t.x, -t.z) - boat.aimYaw),
        y: Math.asin(t.y / t.length()) - boat.aimPitch,
        t: F.time,
        z: boat.pos.z,
        v: Math.round(boat.speed),
        boost: boat.boost,
        brake: boat.brake,
        out: F.eye.out,
        paint: boat.paint,
        shots: F.stats.shots,
        clap: F.stats.clappers,
        lock: F.helm.ctl.lock,
        off: Math.round(boat.pos.distanceTo(F.ahead(0, boat.pos.clone()))),
      };
    };
  });
  for (let i = 0; i < 600 && !(await p.evaluate('!!window.diapason.mode?.boat')); i++) {
    await p.evaluate('step(0.05)');
    await p.waitForTimeout(25);
  }
  return p;
}

for (const kind of kinds) {
  const p = await open(kind);
  // everything happens inside the page, through the same events a browser sends: on a busy machine a trip out and back
  // for each step would take minutes
  const r = await p.evaluate(async (kind) => {
    const G = window.diapason;
    const canvas = document.querySelector('canvas');
    const seen = { boost: 0, brake: 0, out: false, lock: false, thrown: 0, off: 0 };
    if (kind === 'pad') window.pad.connected = true;
    if (kind === 'mouse') {
      Object.defineProperty(document, 'pointerLockElement', { get: () => G.input.el || canvas, configurable: true });
      document.dispatchEvent(new Event('pointerlockchange'));
    }
    const down = new Set();
    const key = (code, on) => {
      if (on === down.has(code)) return;
      on ? down.add(code) : down.delete(code);
      document.body.dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { code, bubbles: true, cancelable: true }));
    };
    const finger = (el, type, id, x, y) =>
      el.dispatchEvent(
        new PointerEvent(type, { pointerId: id, pointerType: 'touch', isPrimary: id === 1, clientX: x, clientY: y, bubbles: true, cancelable: true }),
      );
    const button = (name, on) => {
      if (kind === 'mouse' && (name === 'fire' || name === 'aim')) {
        const o = { button: name === 'fire' ? 0 : 2, bubbles: true, cancelable: true };
        return (on ? G.input.el || canvas : window).dispatchEvent(new MouseEvent(on ? 'mousedown' : 'mouseup', o));
      }
      if (kind === 'keys' || kind === 'mouse')
        return key({ fire: 'Space', aim: 'KeyF', sprint: 'ShiftLeft', crouch: 'KeyC', view: 'KeyV' }[name], !!on);
      if (kind === 'pad')
        return Object.assign(window.pad.buttons[{ fire: 7, aim: 6, sprint: 0, crouch: 1, view: 3 }[name]], { pressed: !!on, value: +on });
      if (name === 'view') return;
      const e = document.querySelector(`.tb-${name}`);
      const q = e.getBoundingClientRect();
      if (!q.width || e.hidden) seen.missing = `${seen.missing || ''} ${name}`;
      finger(e, on ? 'pointerdown' : 'pointerup', 9, q.x + q.width / 2, q.y + q.height / 2);
    };
    const plan = {
      60: ['fire', 1],
      75: ['fire', 0],
      90: ['sprint', 1],
      130: ['sprint', 0],
      150: ['crouch', 1],
      175: ['crouch', 0],
      230: ['view', 1],
      232: ['view', 0],
      262: ['view', 1],
      264: ['view', 0],
    };
    // something to lock on to and throw at
    const target = {
      pos: G.mode.boat.pos.clone(),
      vel: G.mode.boat.vel.clone(),
      r: 6,
      hp: 99,
      on: false,
      hit: () => (seen.hit = (seen.hit || 0) + 1),
    };
    G.mode.targets.push(target);
    const stick = document.querySelector('.touch') || document.body;
    const [sx, sy] = [innerWidth * 0.15, innerHeight * 0.74];
    const home = () => document.elementFromPoint(sx, sy) || stick;
    let pad0 = null;
    if (kind === 'touch') finger((pad0 = home()), 'pointerdown', 1, sx, sy);
    let q = window.want();
    let late = q;
    const from = q.z;
    let used = false;
    for (let i = 0; i < 300 && q; i++) {
      if (plan[i]) button(...plan[i]);
      const F = G.mode;
      target.on = i > 185 && i < 228;
      target.pos.copy(F.boat.pos).addScaledVector(F.boat.aim, 260);
      target.vel.copy(F.boat.vel);
      if (i === 188) button('aim', 1);
      if (i === 214 && kind !== 'touch') button('aim', 0);
      const e = late; // a twentieth of a second behind, like everybody
      if (kind === 'mouse') {
        const k = 1 / 0.0022 / (G.input.sens || 1);
        document.dispatchEvent(
          new MouseEvent('mousemove', { movementX: Math.round(e.x * k * 0.12), movementY: Math.round(-e.y * k * 0.12), bubbles: true }),
        );
      } else if (kind === 'keys') {
        key('ArrowLeft', e.x < -0.05);
        key('ArrowRight', e.x > 0.05);
        key('ArrowUp', e.y > 0.05);
        key('ArrowDown', e.y < -0.05);
      } else {
        const c = (v) => Math.max(-1, Math.min(1, v * 2.4));
        if (kind === 'pad') [window.pad.axes[0], window.pad.axes[1]] = [c(e.x), -c(e.y)];
        else finger(pad0, 'pointermove', 1, sx + c(e.x) * 52, sy - c(e.y) * 52);
      }
      await window.step(0.05);
      late = q;
      q = window.want();
      if (!q) break;
      seen.off = Math.max(seen.off, q.off);
      seen.boost = Math.max(seen.boost, +q.boost.toFixed(2));
      seen.brake = Math.max(seen.brake, +q.brake.toFixed(2));
      seen.out ||= q.out;
      seen.lock ||= q.lock;
      seen.thrown = q.clap;
      seen.shots = q.shots;
      seen.paint = +q.paint.toFixed(2);
      seen.flown = Math.round(from - q.z);
      seen.touching = document.querySelectorAll('.tb:not([hidden])').length;
    }
    seen.device = G.input.device;
    return seen;
  }, kind);
  const ok =
    r.flown > 1500 && r.off < 90 && r.boost > 0.8 && r.brake > 0.8 && r.shots > 0 && r.thrown > 0 && (r.out || kind === 'touch') && !r.missing;
  if (!ok) bad++;
  console.log(ok ? 'ok  ' : 'FAIL', kind.padEnd(6), JSON.stringify(r));
  if (out) {
    await p.evaluate('diapason.draw()');
    await p.screenshot({ path: `${out}/${kind}.png`, timeout: 120000 }).catch(() => console.log('      no picture'));
  }
  await p.context().close();
}
await b.close();
s.close();
process.exit(bad ? 1 : 0);

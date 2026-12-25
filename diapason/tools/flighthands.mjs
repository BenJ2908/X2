// Can every kind of hand fly the boat? Flies the first stretch of FLIGHT (tools/flightroom.js) with real browser events: a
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
    const pad = { connected: false, mapping: 'standard', id: 'pretend', index: 0, axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) };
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
      return { x: -wrap(Math.atan2(-t.x, -t.z) - boat.aimYaw), y: Math.asin(t.y / t.length()) - boat.aimPitch, t: F.time, z: boat.pos.z, v: Math.round(boat.speed), boost: boat.boost, brake: boat.brake, out: F.eye.out, paint: boat.paint, shots: F.stats.shots, clap: F.stats.clappers, lock: F.helm.ctl.lock, off: Math.round(boat.pos.distanceTo(F.ahead(0, boat.pos.clone()))) };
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
  const cdp = await p.context().newCDPSession(p);
  if (kind === 'pad') await p.evaluate('pad.connected = true');
  if (kind === 'mouse') {
    await p.mouse.click(480, 270);
    const got = await p.evaluate(async () => {
      await new Promise((r) => setTimeout(r, 300));
      const real = !!document.pointerLockElement;
      // a browser without a window will not catch the mouse: pretend that it did
      if (!real) Object.defineProperty(document, 'pointerLockElement', { get: () => document.querySelector('canvas'), configurable: true });
      if (!real) document.dispatchEvent(new Event('pointerlockchange'));
      return real;
    });
    console.log('      mouse caught by the browser itself:', got);
  }
  const down = new Set();
  const key = async (k, on) => {
    if (on === down.has(k)) return;
    on ? down.add(k) : down.delete(k);
    await (on ? p.keyboard.down(k) : p.keyboard.up(k));
  };
  const fingers = new Map();
  const touch = (id, type, x, y) => {
    if (type === 'touchEnd') fingers.delete(id);
    else fingers.set(id, { x, y, id });
    return cdp.send('Input.dispatchTouchEvent', { type, touchPoints: [...fingers.values()] });
  };
  const button = async (name, on) => {
    if (kind === 'keys' || kind === 'mouse') {
      if (name === 'fire' && kind === 'mouse') return on ? p.mouse.down() : p.mouse.up();
      if (name === 'aim' && kind === 'mouse') return on ? p.mouse.down({ button: 'right' }) : p.mouse.up({ button: 'right' });
      return key({ fire: 'Space', aim: 'KeyF', sprint: 'ShiftLeft', crouch: 'KeyC', view: 'KeyV' }[name], on);
    }
    if (kind === 'pad') {
      const i = { fire: 7, aim: 6, sprint: 0, crouch: 1, view: 3 }[name];
      return p.evaluate(([n, v]) => Object.assign(window.pad.buttons[n], { pressed: !!v, value: +v }), [i, on]);
    }
    if (name === 'view') return;
    const r = await p.evaluate((n) => {
      const e = document.querySelector(`[data-act="${n}"], [data-a="${n}"], .tb-${n}, .touch .${n}`);
      const q = e?.getBoundingClientRect();
      return q && q.width ? [q.x + q.width / 2, q.y + q.height / 2] : null;
    }, name);
    if (!r) return console.log('      no button on the glass for', name), bad++;
    return touch(9, on ? 'touchStart' : 'touchEnd', r[0], r[1]);
  };
  const seen = { boost: 0, brake: 0, out: false, lock: false };
  const W = await p.evaluate('want()');
  let q = W;
  let late = W;
  let off = 0;
  const plan = { 60: ['fire', 1], 75: ['fire', 0], 90: ['sprint', 1], 130: ['sprint', 0], 150: ['crouch', 1], 175: ['crouch', 0], 190: ['aim', 1], 215: ['aim', 0], 230: ['view', 1], 232: ['view', 0], 262: ['view', 1], 264: ['view', 0] };
  if (kind === 'touch') await touch(1, 'touchStart', 130, 290);
  for (let i = 0; i < 300 && q; i++) {
    if (plan[i]) await button(...plan[i]);
    const e = late || q; // a twentieth of a second behind, like everybody
    if (kind === 'mouse') {
      const k = await p.evaluate('1 / (0.0022 * (diapason.settings.sens || 1))');
      await p.evaluate(([x, y]) => document.dispatchEvent(new MouseEvent('mousemove', { movementX: x, movementY: y, bubbles: true })), [Math.round(e.x * k * 0.12), Math.round(-e.y * k * 0.12)]);
    } else if (kind === 'keys') {
      await key('ArrowLeft', e.x < -0.05);
      await key('ArrowRight', e.x > 0.05);
      await key('ArrowUp', e.y > 0.05);
      await key('ArrowDown', e.y < -0.05);
    } else {
      const [x, y] = [Math.max(-1, Math.min(1, e.x * 2.4)), Math.max(-1, Math.min(1, e.y * 2.4))];
      if (kind === 'pad') await p.evaluate(([a, c]) => ((window.pad.axes[0] = a), (window.pad.axes[1] = -c)), [x, y]);
      else await touch(1, 'touchMove', 130 + x * 52, 290 - y * 52);
    }
    await p.evaluate('step(0.05)');
    late = q;
    q = await p.evaluate('want()');
    if (!q) break;
    off = Math.max(off, q.off);
    seen.boost = Math.max(seen.boost, q.boost);
    seen.brake = Math.max(seen.brake, q.brake);
    seen.out ||= q.out;
    seen.lock ||= q.lock;
    if (out && (i === 70 || i === 120 || i === 240)) await p.evaluate('diapason.draw()').then(() => p.screenshot({ path: `${out}/${kind}-${i}.png` }));
    if (i === 299) Object.assign(seen, { flown: Math.round(W.z - q.z), off, shots: q.shots, paint: +q.paint.toFixed(2) });
  }
  const ok = seen.flown > 1500 && seen.off < 90 && seen.boost > 0.8 && seen.brake > 0.8 && seen.shots > 0 && seen.lock && (seen.out || kind === 'touch');
  if (!ok) bad++;
  console.log(ok ? 'ok  ' : 'FAIL', kind.padEnd(6), JSON.stringify(seen), 'device', await p.evaluate('diapason.input.device'));
  await p.context().close();
}
await b.close();
s.close();
process.exit(bad ? 1 : 0);

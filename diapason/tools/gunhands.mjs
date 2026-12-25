// Can the gun be worked by every kind of hand, and does leaving it half way leave anything behind?
//   node tools/gunhands.mjs [mouse|touch|keys|pad ...] [leave] [--shots dir]
// Hands: a small loop looks at where the lead mark is and moves a real mouse, a real finger, the arrow keys or a pretend
// pad's stick toward it, fires when it is there, vents, looks closer, and pauses. Leave: thrown out in the middle of a fight
// five times, counting what is held on the card, in the scenes and on the page each time.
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

/** How far the aim is from the mark, to the right and down, in radians; and whether it is worth firing. */
const look = () => {
  const T = window.diapason.mode?.T;
  if (!T || T.leaving) return { over: true };
  const f = T.foes.find((x) => x.alive && !x.minor);
  if (!f) return { none: true, heat: T.heat, down: T.kills };
  const v = f.pos.clone();
  const far = T.lead(f, v);
  const yaw = Math.atan2(-v.x, -v.z);
  const pitch = Math.atan2(v.y, Math.hypot(v.x, v.z));
  let d = yaw - T.aim.yaw;
  d -= Math.round(d / (2 * Math.PI)) * 2 * Math.PI;
  return { x: -d, y: T.aim.pitch - pitch, far, heat: T.heat, down: T.kills, shots: T.shots, zoom: T.zoom };
};

async function hands(kind) {
  const p = await open(kind, 'drill');
  const cdp = await p.context().newCDPSession(p);
  const step = (t = 0.05) => p.evaluate((x) => window.step(x), t);
  const { width, height } = p.viewportSize();
  const at = { x: width / 2, y: height / 2 };
  const fingers = (type, list) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: list.map(([x, y, id]) => ({ x, y, id })) });
  const spot = (name) =>
    p.evaluate((n) => {
      const r = document.querySelector(`.tb-${n}`)?.getBoundingClientRect();
      return r && r.width ? [r.x + r.width / 2, r.y + r.height / 2] : null;
    }, name);
  if (kind === 'pad') await p.evaluate('pad.connected = true');
  if (kind === 'mouse') {
    // the first press takes hold of the pointer
    await p.mouse.move(at.x, at.y);
    await p.mouse.down();
    await p.mouse.up();
    await step();
  }
  const held = new Set();
  const down = async (what, on) => {
    if (on === held.has(what)) return;
    on ? held.add(what) : held.delete(what);
    if (kind === 'mouse') await p.mouse[on ? 'down' : 'up']({ button: what === 'aim' ? 'right' : 'left' });
    else if (kind === 'keys') await p.keyboard[on ? 'down' : 'up'](what === 'fire' ? 'Space' : what);
    else if (kind === 'pad') await p.evaluate(([n, v]) => ((pad.buttons[n].pressed = v), (pad.buttons[n].value = +v)), [what === 'fire' ? 7 : 6, on]);
  };
  // on a phone one thumb looks, on the glass, and the other fires, on its button
  const thumb = { x: width * 0.42, y: height * 0.4, on: false };
  const fire = kind === 'touch' ? await spot('fire') : null;
  let firing = false;
  const press = async (type) => {
    const l = [];
    if (thumb.on) l.push([thumb.x, thumb.y, 1]);
    if (firing) l.push([fire[0], fire[1], 2]);
    await fingers(type, l);
  };
  let r = {};
  let shot = false;
  for (let i = 0; i < 900; i++) {
    r = await p.evaluate(look);
    if (r.over || r.down >= 2) break;
    const off = r.none ? 9 : Math.hypot(r.x, r.y);
    const want = off < 1.6 * DEG && r.far < 900 && r.heat < 0.8;
    const cap = (v, k) => Math.max(-k, Math.min(k, v));
    if (kind === 'mouse') {
      if (!r.none) {
        at.x += cap((r.x / 0.0022 / 0.85) * 0.5, 90);
        at.y += cap((r.y / 0.0022 / 0.85) * 0.5, 60);
        await p.mouse.move(at.x, at.y);
      }
      await down('fire', want);
    } else if (kind === 'keys') {
      const k = r.none ? 0 : 0.7 * DEG;
      await down('ArrowRight', !!k && r.x > k);
      await down('ArrowLeft', !!k && r.x < -k);
      await down('ArrowDown', !!k && r.y > k);
      await down('ArrowUp', !!k && r.y < -k);
      await down('fire', want);
    } else if (kind === 'pad') {
      const g = (v) => (r.none || Math.abs(v) < 0.2 * DEG ? 0 : Math.sign(v) * Math.min(1, 0.28 + Math.abs(v) * 2.4));
      await p.evaluate(([x, y]) => ((pad.axes[2] = x), (pad.axes[3] = y), (pad.timestamp += 1)), [g(r.x), g(r.y)]);
      await down('fire', want);
    } else {
      const was = firing;
      if (!r.none) {
        if (!thumb.on) {
          thumb.on = true;
          await press('touchStart');
        }
        thumb.x += cap((r.x / 0.0052) * 0.35, 40);
        thumb.y += cap((r.y / 0.0052) * 0.35, 30);
        if (thumb.x < 40 || thumb.x > width * 0.72 || thumb.y < 30 || thumb.y > height - 40) {
          // run out of glass: lift it and start again in the middle
          thumb.on = false;
          await press(firing ? 'touchMove' : 'touchEnd');
          thumb.x = width * 0.42;
          thumb.y = height * 0.4;
        } else await press('touchMove');
      }
      firing = want;
      if (firing !== was) await press(firing ? 'touchStart' : thumb.on ? 'touchMove' : 'touchEnd');
    }
    await step();
    if (!shot && want && out && r.shots > 2) {
      shot = true;
      await p.evaluate('diapason.draw()');
      await p.screenshot({ path: `${out}/${kind}.png` });
    }
  }
  for (const k of [...held]) await down(k, false);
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
  console.log(ok ? 'ok  ' : 'FAIL', kind.padEnd(6), JSON.stringify({ down: r.down, shots: r.shots, vented, paused: still }), 'device', device);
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
  for (let i = 0; i < 5; i++) {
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
  const grew = Object.keys(rows[0]).filter((k) => rows[4][k] > rows[1][k]);
  // out altogether: the room by itself again
  await p.evaluate('void window.diapason.mode.T.end(false)');
  await p.evaluate('step(1.6)');
  const last = await p.evaluate(tidy);
  const clean = !last.mode && last.gauges === 0 && last.fade < 0.02 && !last.crosshair;
  if (grew.length || !clean) bad++;
  console.log(grew.length ? `FAIL grew: ${grew.join(' ')}` : 'ok   nothing grew between the second visit and the fifth');
  console.log(clean ? 'ok  ' : 'FAIL', 'after getting up', JSON.stringify(last));
  await p.context().close();
}

for (const kind of kinds) await (kind === 'leave' ? leave() : hands(kind));
await b.close();
s.close();
process.exit(bad ? 1 : 0);

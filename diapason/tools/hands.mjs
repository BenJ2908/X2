// Does the hands-on pointer work for every kind of hand? Presses the three knobs of tools/proofmode.js in order with a real
// mouse, a real finger, the arrow keys and a (pretend) gamepad's cross and stick, through the browser's own events.
//   node tools/hands.mjs [mouse|touch|keys|pad|stick ...] [--shots dir]
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { serve } from './serve.mjs';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const args = process.argv.slice(2);
const si = args.indexOf('--shots');
const out = si < 0 ? null : args.splice(si, 2)[1];
if (out) mkdirSync(out, { recursive: true });
const kinds = args.length ? args : ['mouse', 'touch', 'keys', 'pad', 'stick'];
const s = await serve();
const b = await chromium.launch();
let bad = 0;

async function open(kind) {
  const touch = kind === 'touch';
  const size = touch ? { width: 844, height: 390 } : { width: 960, height: 540 };
  const c = await b.newContext({ viewport: size, hasTouch: touch, isMobile: touch });
  const p = await c.newPage();
  p.on('pageerror', (e) => (bad++, console.log(kind, 'PAGE ERROR', (e.stack || e.message).slice(0, 600))));
  await p.addInitScript(() => {
    localStorage.setItem('diapason.v1', JSON.stringify({ settings: { quality: 'low' } }));
    const pad = { connected: false, mapping: 'standard', id: 'pretend', index: 0, axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) };
    window.pad = pad;
    navigator.getGamepads = () => (pad.connected ? [pad] : []);
  });
  await p.goto(`http://127.0.0.1:${s.port}/index.html`);
  await p.waitForFunction('window.diapason?.ready===true', null, { timeout: 60000 });
  await p.evaluate(async () => {
    const G = window.diapason;
    G.manual = true;
    G.engine.adaptive = false;
    const { LEVELS } = await import('/src/levels/index.js');
    LEVELS.dev = { title: 'dev', sub: 'dev', load: () => import('/tools/handsroom.js') };
    await G.goto('dev');
    window.step = (sec) => G.sim(sec, 1 / 30);
    window.where = (i) => {
      const P = G.engine.camera;
      const v = P.position.clone().copy(G.mode.knobs[i].at).project(P);
      return [(v.x * 0.5 + 0.5) * innerWidth, (0.5 - v.y * 0.5) * innerHeight];
    };
  });
  for (let i = 0; i < 40 && !(await p.evaluate('!!window.diapason.mode')); i++) await p.evaluate('step(0.1)');
  await p.evaluate('step(1.2)'); // the view glides in
  await p.waitForFunction("!document.querySelector('.load')", null, { timeout: 8000 }).catch(() => console.log(kind, 'the loading card is still up'));
  return p;
}
const state = (p) => p.evaluate(() => ({ mode: !!window.diapason.mode, ...window.diapason.level.result }));

for (const kind of kinds) {
  const p = await open(kind);
  const cdp = await p.context().newCDPSession(p);
  const step = (t = 0.1) => p.evaluate((x) => window.step(x), t);
  const key = async (k) => {
    await p.keyboard.down(k);
    await step(0.07);
    await p.keyboard.up(k);
    await step(0.07);
  };
  const button = async (i) => {
    await p.evaluate((n) => ((window.pad.buttons[n].pressed = true), (window.pad.buttons[n].value = 1)), i);
    await step(0.07);
    await p.evaluate((n) => ((window.pad.buttons[n].pressed = false), (window.pad.buttons[n].value = 0)), i);
    await step(0.07);
  };
  if (kind === 'pad' || kind === 'stick') await p.evaluate('pad.connected = true');
  for (let i = 0; i < 3; i++) {
    const [x, y] = await p.evaluate((n) => window.where(n), i);
    if (kind === 'mouse') {
      await p.mouse.move(x, y);
      await step();
      if (i === 1 && out) await p.evaluate('diapason.draw()').then(() => p.screenshot({ path: `${out}/${kind}.png` }));
      await p.mouse.down();
      await step(0.07);
      await p.mouse.up();
    } else if (kind === 'touch') {
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
      await step(0.07);
      if (i === 1 && out) await p.evaluate('diapason.draw()').then(() => p.screenshot({ path: `${out}/${kind}.png` }));
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    } else if (kind === 'keys') {
      if (i === 0) {
        await key('ArrowUp');
        for (let n = 0; n < 3; n++) await key('ArrowLeft');
      } else await key('ArrowRight');
      if (i === 1 && out) await p.evaluate('diapason.draw()').then(() => p.screenshot({ path: `${out}/${kind}.png` }));
      await key('Enter');
    } else if (kind === 'pad') {
      if (i === 0) {
        await button(12);
        for (let n = 0; n < 3; n++) await button(14);
      } else await button(15);
      await button(0);
    } else {
      // steer by eye: push the stick toward the knob until the pointer is on it
      for (let n = 0; n < 60; n++) {
        const c = await p.evaluate(() => [window.diapason.mode?.cur?.x, window.diapason.mode?.cur?.y]);
        const d = Math.hypot(x - c[0], y - c[1]);
        if (d < 9) break;
        const k = Math.min(1, d / 90 + 0.3);
        await p.evaluate(([a, q]) => ((window.pad.axes[0] = a), (window.pad.axes[1] = q)), [((x - c[0]) / d) * k, ((y - c[1]) / d) * k]);
        await step(0.05);
      }
      await p.evaluate('pad.axes[0] = pad.axes[1] = 0');
      if (i === 1 && out) await p.evaluate('diapason.draw()').then(() => p.screenshot({ path: `${out}/${kind}.png` }));
      await button(0);
    }
    await step(0.1);
  }
  await step(1.5);
  const r = await state(p);
  const ok = !r.mode && r.pressed === 'abc' && r.home < 0.02;
  if (!ok) bad++;
  console.log(ok ? 'ok  ' : 'FAIL', kind.padEnd(6), JSON.stringify(r), 'device', await p.evaluate('diapason.input.device'));
  await p.context().close();
}
await b.close();
s.close();
process.exit(bad ? 1 : 0);

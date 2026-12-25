// Does the strike desk work for every kind of hand? Plays both visits with a real mouse, a real finger, the keyboard alone and a
// (pretend) gamepad, through the browser's own events.
//   node tools/strikehands.mjs [mouse|touch|keys|pad ...] [--final | --proving]
import { createRequire } from 'node:module';
import { serve } from './serve.mjs';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const args = process.argv.slice(2);
const only = args.find((a) => a.startsWith('--'));
const names = args.filter((a) => !a.startsWith('--'));
const kinds = names.length ? names : ['mouse', 'touch', 'keys', 'pad'];
const s = await serve();
const b = await chromium.launch();
let bad = 0;

async function open(kind, beat) {
  const touch = kind === 'touch';
  const c = await b.newContext({ viewport: touch ? { width: 844, height: 390 } : { width: 640, height: 360 }, hasTouch: touch, isMobile: touch });
  const p = await c.newPage();
  p.on('pageerror', (e) => (bad++, console.log(kind, 'PAGE ERROR', (e.stack || e.message).slice(0, 600))));
  await p.addInitScript(() => {
    localStorage.setItem('diapason.v1', JSON.stringify({ settings: { quality: 'low' } }));
    const pad = { connected: false, mapping: 'standard', id: 'pretend', index: 0, axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) };
    window.pad = pad;
    navigator.getGamepads = () => (pad.connected ? [pad] : []);
  });
  await p.goto(`http://127.0.0.1:${s.port}/index.html`);
  await p.waitForFunction('window.diapason?.ready===true', null, { timeout: 90000 });
  await p.evaluate(async (at) => {
    const G = window.diapason;
    G.manual = true;
    G.engine.adaptive = false;
    const { LEVELS } = await import('/src/levels/index.js');
    LEVELS.dev = { title: 'dev', sub: 'dev', load: () => import('/tools/strikeroom.js') };
    await G.goto('dev', at);
    window.step = (sec) => G.sim(sec, 1 / 30);
    /** Where something is on the screen. */
    window.spot = (id) => {
      const m = G.mode;
      const h = m.all[id];
      const v = G.engine.camera.position.clone().copy(h.at).project(G.engine.camera);
      return [(v.x * 0.5 + 0.5) * innerWidth, (0.5 - v.y * 0.5) * innerHeight];
    };
    window.face = (id) => {
      const m = G.mode;
      const p = m.desk.point(id === 'key' ? -0.3 : 0.05, 0.02, id === 'door' || id === 'card' ? 1.5 : 1.15);
      const a = m.uses.find((u) => u.h.id === id).pos;
      const eye = p.y + 1.62;
      G.player.spawn({ x: p.x, y: p.y, z: p.z, yaw: Math.atan2(-(a.x - p.x), -(a.z - p.z)), pitch: Math.atan2(a.y - eye, Math.hypot(a.x - p.x, a.z - p.z)) });
    };
  }, beat);
  for (let i = 0; i < 40 && !(await p.evaluate('!!window.diapason.mode')); i++) await p.evaluate('step(0.1)');
  await p.waitForFunction("!document.querySelector('.load')", null, { timeout: 12000 }).catch(() => console.log(kind, 'the loading card is still up'));
  return p;
}

for (const kind of kinds) {
  for (const visit of ['proving', 'final']) {
    if (only && only !== `--${visit}`) continue;
    const p = await open(kind, visit === 'proving' ? 'proving' : 'few');
    const cdp = await p.context().newCDPSession(p);
    const step = (t = 0.1) => p.evaluate((x) => window.step(x), t);
    const finger = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
    const button = (i, on) => p.evaluate(([n, v]) => ((window.pad.buttons[n].pressed = v), (window.pad.buttons[n].value = +v)), [i, on]);
    if (kind === 'pad') await p.evaluate('pad.connected = true');
    const log = [];
    /** Take hold of one thing, work it until it is done, let go. */
    const work = async (id, drag) => {
      let [x, y] = await p.evaluate((n) => window.spot(n), id);
      if (visit === 'final') {
        await p.evaluate((n) => window.face(n), id);
        await step(0.2);
        [x, y] = [320, 180];
        if (kind === 'touch') [x, y] = await p.evaluate(() => { const r = document.querySelector('.h-prompt').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }); // prettier-ignore
      }
      const down = visit === 'final' ? 'KeyE' : 'Enter';
      if (kind === 'mouse') visit === 'final' ? await p.keyboard.down('KeyE') : (await p.mouse.move(x, y), await step(0.07), await p.mouse.down());
      else if (kind === 'touch') await finger('touchStart', x, y);
      else if (kind === 'keys') await p.keyboard.down(down);
      else await button(visit === 'final' ? 2 : 0, true);
      let t = 0;
      const done = () => p.evaluate(([n, v]) => { const m = window.diapason.mode; const h = m?.all?.[n]; return !h || (v === 'proving' ? !!h.idle : n === 'card' ? h.i > 1 : n === 'door' ? !h.on : h.pull.x > 0.96 || !!m.how); }, [id, visit]); // prettier-ignore
      while (t < 14 && !(await done())) {
        await step(0.2);
        t += 0.2;
        if (drag && t > 0.6 && t < 3) {
          y += 16;
          if (kind === 'mouse' && visit === 'proving') await p.mouse.move(x, y);
          else if (kind === 'touch' && visit === 'proving') await finger('touchMove', x, y);
          else if (kind === 'keys') await p.keyboard.down('ArrowDown');
          else if (kind === 'pad') await p.evaluate('pad.axes[1] = 0.8');
        }
      }
      if (kind === 'mouse') visit === 'final' ? await p.keyboard.up('KeyE') : await p.mouse.up();
      else if (kind === 'touch') await finger('touchEnd', x, y);
      else if (kind === 'keys') await p.keyboard.up(down), await p.keyboard.up('ArrowDown');
      else await button(visit === 'final' ? 2 : 0, false), await p.evaluate('pad.axes[1] = 0');
      log.push(`${id} ${t.toFixed(1)}s`);
      return t < 14;
    };
    let ok = true;
    if (visit === 'proving') {
      for (const id of ['key', 'glass', 'stop', 'lever']) {
        for (let i = 0; i < 60 && !(await p.evaluate((n) => window.diapason.mode?.now?.id === n && window.diapason.mode.eyes.t >= 1, id)); i++) await step(0.1);
        ok = (await work(id, id === 'lever')) && ok;
      }
    } else {
      await step(0.6);
      for (const id of ['door', 'card', 'key', 'lever']) {
        ok = (await work(id, id === 'lever')) && ok;
        for (let i = 0; i < 40 && !(await p.evaluate(() => !window.diapason.mode || window.diapason.mode.player === true || !!window.diapason.mode.how)); i++) await step(0.1);
      }
    }
    if (!ok) bad++;
    console.log(ok ? 'ok  ' : 'FAIL', visit.padEnd(8), kind.padEnd(6), log.join('  '), 'device', await p.evaluate('diapason.input.device'));
    await p.context().close();
  }
}
await b.close();
s.close();
process.exit(bad ? 1 : 0);

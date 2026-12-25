// Do the desks of the bridge (Watch Five) work for every kind of hand? Does all six with a real mouse, a real finger, the keyboard
// alone and a (pretend) gamepad, through the browser's own events.
//   node tools/deskhands.mjs [mouse|touch|keys|pad ...] [--only wind,plot,helm,signals,organ,chair] [--debug]
import { createRequire } from 'node:module';
import { serve } from './serve.mjs';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const args = process.argv.slice(2);
const debug = args.includes('--debug') && args.splice(args.indexOf('--debug'), 1);
const oi = args.indexOf('--only');
const only = oi < 0 ? null : args.splice(oi, 2)[1].split(',');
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
  await p.waitForFunction('window.diapason?.ready===true', null, { timeout: 90000 });
  await p.evaluate(async () => {
    const G = window.diapason;
    G.manual = true;
    G.engine.adaptive = false;
    G.engine.mats.gen.size = 64;
    await G.tour('w5');
    window.step = (sec) => G.sim(sec, 1 / 30);
    /** Where a place in the world is on the screen. */
    window.px = (at) => {
      const cam = G.engine.camera;
      cam.updateMatrixWorld(true);
      const v = cam.position.clone();
      Array.isArray(at) ? v.fromArray(at) : v.copy(at);
      v.project(cam);
      return [(v.x * 0.5 + 0.5) * innerWidth, (0.5 - v.y * 0.5) * innerHeight];
    };
    window.toy = (name, o) => {
      window.res = undefined;
      window.seen = [];
      G.level.script.mode(name, { intro: Promise.resolve(), ...o }).then((r) => (window.res = r || {}));
    };
    window.target = (i) => window.px(G.mode.cur.targets[i].at);
  });
  await p.waitForFunction("!document.querySelector('.load')", null, { timeout: 8000 }).catch(() => {});
  return p;
}

for (const kind of kinds) {
  const p = await open(kind);
  const cdp = await p.context().newCDPSession(p);
  const E = (fn, arg) => p.evaluate(fn, arg);
  const step = (t = 0.07) => E((x) => window.step(x), t);
  const finger = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
  const button = (i, on) => E(([n, v]) => ((window.pad.buttons[n].pressed = v), (window.pad.buttons[n].value = +v)), [i, on]);
  const axis = (x, y) => E(([u, v]) => ((window.pad.axes[0] = u), (window.pad.axes[1] = v)), [x, y]);
  if (kind === 'pad') await E('pad.connected = true');
  const mode = () => E(() => !!window.diapason.mode && window.res === undefined);
  /** Put the pointer there, by whatever means this hand has. false: it cannot get there. */
  const to = async (x, y, i) => {
    if (kind === 'mouse') return (await p.mouse.move(x, y), await step(), true);
    if (kind === 'touch') return true;
    for (let n = 0; n < 90; n++) {
      const q = await E(() => { const c = window.diapason.mode?.cur; return c && { x: c.x, y: c.y, i: c.over?.i }; }); // prettier-ignore
      if (debug && n % 15 === 0) console.log('   to', Math.round(x), Math.round(y), JSON.stringify(q), await E(() => JSON.stringify(window.diapason.input.move)));
      if (!q) return false;
      const [dx, dy] = [x - q.x, y - q.y];
      if (i === undefined ? Math.hypot(dx, dy) < (kind === 'keys' ? 14 : 9) : q.i === i) return (kind === 'pad' && (await axis(0, 0)), await step(0.04), true);
      if (kind === 'pad') {
        const l = Math.hypot(dx, dy);
        const m = Math.min(0.95, Math.max(0.36, l / 110)) / l; // under a third the stick is held to be at rest
        await axis(dx * m, dy * m);
        await step(0.034);
      } else {
        const k = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'ArrowRight' : 'ArrowLeft') : dy > 0 ? 'ArrowDown' : 'ArrowUp';
        await p.keyboard.down(k);
        await step(0.034);
        await p.keyboard.up(k);
        await step(0.034);
      }
    }
    return false;
  };
  const press = async (x, y, sec = 0.1) => {
    if (kind === 'mouse') await p.mouse.down();
    else if (kind === 'touch') await finger('touchStart', x, y);
    else if (kind === 'keys') await p.keyboard.down('Enter');
    else await button(0, true);
    await step(sec);
    if (kind === 'mouse') await p.mouse.up();
    else if (kind === 'touch') await finger('touchEnd', x, y);
    else if (kind === 'keys') await p.keyboard.up('Enter');
    else await button(0, false);
    await step(0.1);
  };
  const till = async (fn, sec, t = 0.1) => {
    for (let n = 0; n < sec / t; n++) {
      if (await E(fn)) return true;
      await step(t);
    }
    return false;
  };
  const DO = {
    async wind() {
      await E(() => {
        const D = window.diapason.level.W5.wind;
        for (const [i, out] of [[1, true], [0, false], [8, false], [10, false]]) D.set(i, out); // somebody has been at it
        window.toy('wind5');
      });
      await step(1.6);
      const todo = await E(() => [...Array(12).keys()].filter((i) => window.diapason.mode.D.out[i] !== [0, 3, 4, 8, 10].includes(i)));
      for (const i of todo) {
        const [x, y] = await E((n) => window.target(n), i);
        if (!(await to(x, y, i))) return `cannot reach stop ${i}`;
        await press(x, y);
      }
      return (await till(() => window.res?.win, 12)) || 'the card does not agree';
    },
    async plot() {
      await E(() => window.toy('plot5'));
      await step(1.4);
      for (let go = 0; go < 4 && (await mode()); go++) {
        if (!(await till(() => window.res || (window.diapason.mode?.state === 'go' && window.diapason.mode.B.t > 2.1), 14, 0.07))) return 'nothing to plot';
        if (await E(() => !!window.res)) break;
        const [x, y] = await E(() => { const B = window.diapason.mode.B; B.board.updateMatrixWorld(true); return window.px(B.board.localToWorld(B.spot(B.point(B.track, 7.4)))); }); // prettier-ignore
        if (!(await to(x, y))) return 'cannot reach the place';
        await press(x, y, 0.07);
        if (!(await E(() => !!window.diapason.mode?.B.mark))) return 'no cross';
        await till(() => window.res || window.diapason.mode?.state !== 'go', 9);
        await step(1);
      }
      return (await till(() => window.res?.win, 8)) || 'the crosses do not count';
    },
    async helm() {
      await E(() => { window.diapason.level.W5.trim.put(0.05, 0.03); window.toy('helm5'); }); // prettier-ignore
      await step(1.6);
      const off = () => E(() => { const m = window.diapason.mode; return m?.H ? { e: -m.error, w: m.w ?? m.off, hub: window.px(m.hub), v: m.vel } : null; }); // prettier-ignore
      let a = -1.2;
      let q = await off();
      const R = kind === 'touch' ? 90 : 120;
      const at = () => [q.hub[0] + Math.cos(a) * R, q.hub[1] + Math.sin(a) * R];
      const hand = kind === 'mouse' || kind === 'touch';
      if (kind === 'mouse') (await p.mouse.move(...at()), await step(), await p.mouse.down());
      if (kind === 'touch') await finger('touchStart', ...at());
      for (let n = 0; n < 500 && (await mode()); n++) {
        q = await off();
        if (!q) break;
        // whoever drags watches the bubble; whoever has only a key to press goes by the notch in the wheel
        const e = hand ? -q.e : q.w;
        const k = Math.max(-1, Math.min(1, e * 60));
        if (debug && n % 25 === 0) console.log('   helm', n, 'e', e.toFixed(4), 'k', k.toFixed(2), 'at', at().map(Math.round).join(), await E(() => { const { mode: m, input: I } = window.diapason; return JSON.stringify({ a: m?.H?.a, last: m?.last, fire: I.down('fire'), p: [I.pointer.x, I.pointer.y], which: m?.which }); })); // prettier-ignore
        if (hand) {
          a -= k * 0.09;
          kind === 'mouse' ? await p.mouse.move(...at()) : await finger('touchMove', ...at());
        } else if (kind === 'pad') await axis(-k, 0);
        else {
          const key = Math.abs(k) < 0.12 ? null : k > 0 ? 'KeyA' : 'KeyD';
          if (key) await p.keyboard.down(key);
          await step(0.034);
          if (key) await p.keyboard.up(key);
        }
        await step(0.034);
      }
      if (kind === 'mouse') await p.mouse.up();
      if (kind === 'touch') await finger('touchEnd', ...at());
      if (kind === 'pad') await axis(0, 0);
      return (await till(() => window.res?.win, 3)) || `the bubble is off by ${JSON.stringify(await off())}`;
    },
    async signals() {
      await E(() => {
        const D = window.diapason.level.W5.signals;
        window.toy('signals5');
        const lamp = D.lamp.bind(D);
        D.lamp = (i, on) => (on && window.diapason.mode && !window.diapason.mode.turn && window.seen.push(i), lamp(i, on));
      });
      await step(1.4);
      for (let go = 0; go < 9 && (await mode()); go++) {
        if (!(await till(() => window.res || window.diapason.mode?.turn, 14))) return 'never my turn';
        if (await E(() => !!window.res)) break;
        const w = await E(() => window.seen.splice(0));
        if (debug) console.log('   they sent', w.join(), await E(() => JSON.stringify({ said: window.diapason.mode.said, word: window.diapason.mode.word, turn: window.diapason.mode.turn })));
        for (const i of w) {
          const [x, y] = await E((n) => window.target(n), i);
          if (!(await to(x, y, i))) return `cannot reach lamp ${i}`;
          await press(x, y, 0.12);
          if (debug) console.log('   press', i, Math.round(x), Math.round(y), await E(() => { const m = window.diapason.mode; return JSON.stringify({ said: m?.said, misses: m?.misses, over: m?.cur?.over?.i, at: [m?.cur?.x, m?.cur?.y] }); })); // prettier-ignore
        }
        await step(0.3);
      }
      return (await till(() => window.res?.win, 8)) || 'they did not take it';
    },
    async organ() {
      await E(() => window.toy('organ5', { free: true }));
      await step(1.6);
      const keys = await E(() => window.diapason.mode.cur.targets.filter((t) => t.at && window.diapason.mode.M.keys[t.i].midi === 64).map((t) => t.i));
      let n = 0;
      for (const i of keys) {
        const [x, y] = await E((k) => window.target(k), i);
        if (!(await to(x, y, i))) return `cannot reach key ${i}`;
        const was = await E(() => window.diapason.mode.played || 0);
        await press(x, y, 0.2);
        if ((await E(() => window.diapason.mode.played || 0)) > was) n++;
      }
      if (n < keys.length || !n) return `${n} of ${keys.length} keys sound`;
      // and up again
      if (kind === 'mouse' || kind === 'touch') {
        const [x, y] = await E(() => { const r = [...document.querySelectorAll('button')].find((q) => /Step back/.test(q.textContent)).getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }); // prettier-ignore
        kind === 'mouse' ? await p.mouse.click(x, y) : await p.touchscreen.tap(x, y);
      } else if (kind === 'keys') await p.keyboard.press('KeyC', { delay: 60 }), await step(0.1);
      else await button(1, true), await step(0.1), await button(1, false);
      return (await till(() => !!window.res, 4)) || 'cannot get up again';
    },
  };
  DO.chair = async () => {
    await E(() => window.toy('chair5', { free: true }));
    await step(1.6);
    const yaw = () => E(() => window.diapason.mode?.yaw ?? 0);
    const was = await yaw();
    if (kind === 'mouse') {
      await p.mouse.click(480, 200);
      await p.waitForTimeout(400);
      // a headless browser takes back every movement under pointer lock, so these are made by hand
      for (let i = 0; i < 12; i++) {
        await E(() => document.getElementById('view').dispatchEvent(new MouseEvent('mousemove', { bubbles: true, movementX: 14, movementY: 0 })));
        await step(0.034);
      }
    } else if (kind === 'touch') {
      await finger('touchStart', 600, 180);
      for (let i = 0; i < 12; i++) (await finger('touchMove', 600 + i * 10, 180), await step(0.034));
      await finger('touchEnd', 700, 180);
    } else if (kind === 'keys') (await p.keyboard.down('KeyD'), await step(0.6), await p.keyboard.up('KeyD'));
    else (await E('pad.axes[2] = 0.8'), await step(0.6), await E('pad.axes[2] = 0'));
    await step(0.1);
    return Math.abs((await yaw()) - was) > 0.15 || `the head turned by ${((await yaw()) - was).toFixed(3)}`;
  };
  for (const id of Object.keys(DO)) {
    if (only && !only.includes(id)) continue;
    const t0 = await E('diapason.time');
    const r = await DO[id]().catch((e) => e.message.slice(0, 200));
    if (r !== true) bad++;
    console.log(r === true ? 'ok  ' : 'FAIL', kind.padEnd(6), id.padEnd(8), `${((await E('diapason.time')) - t0).toFixed(1)} s`, r === true ? '' : r, 'device', await E('diapason.input.device'));
    await E(() => { const m = window.diapason.mode; m?.leave?.({}); window.diapason.input.pointer.x = 0; }); // prettier-ignore
    await step(1.6);
  }
  await p.context().close();
}
await b.close();
s.close();
process.exit(bad ? 1 : 0);

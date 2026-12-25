// Can the plot table be worked with every kind of hand, and does it leave nothing behind when it is thrown away half way?
// Uses the browser's own events on tools/tableroom.js in its small room.
//   node tools/tablehands.mjs [mouse|touch|keys|pad|leave|offer ...] [--shots dir]
// offer: lose three times, let somebody else have the table, take it back, pause, and see what a frame costs.
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { serve } from './serve.mjs';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const args = process.argv.slice(2);
const si = args.indexOf('--shots');
const out = si < 0 ? null : args.splice(si, 2)[1];
if (out) mkdirSync(out, { recursive: true });
const kinds = args.length ? args : ['mouse', 'touch', 'keys', 'pad', 'leave', 'offer'];
const s = await serve();
const b = await chromium.launch();
let bad = 0;

async function open(kind) {
  const touch = kind === 'touch';
  const size = touch ? { width: 844, height: 390 } : { width: 960, height: 540 };
  const c = await b.newContext({ viewport: size, hasTouch: touch, isMobile: touch });
  const p = await c.newPage();
  const oops = (t) => (bad++, console.log(kind, t.slice(0, 700)));
  p.on('pageerror', (e) => oops(`PAGE ERROR ${e.stack || e.message}`));
  p.on('console', (m) => m.type() === 'error' && oops(`ERROR ${m.text()}`));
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
  await p.waitForFunction('window.diapason?.ready===true', null, { timeout: 90000 });
  await p.evaluate(async () => {
    const G = window.diapason;
    G.manual = true;
    G.engine.adaptive = false;
    const { LEVELS } = await import('/src/levels/index.js');
    const mod = await import('/tools/tableroom.js?room=small');
    mod.default.with = { seed: 'hands' };
    LEVELS.dev = { title: 'dev', sub: 'dev', load: async () => mod };
    await G.goto('dev', 'two');
    window.step = (sec) => G.sim(sec, 1 / 30);
    window.M = () => G.mode?.game;
    window.at = (what, n) => {
      const g = M();
      const T = g.T;
      const v = g.desk.knob[0].clone();
      if (what === 'knob') v.copy(g.desk.knob[n]);
      else if (what === 'slot') g.desk.spot(n[0], n[1], v);
      else if (what === 'gun') T.at(g.b.batteries[n].at.x, g.b.batteries[n].at.y, 0.04, v);
      else T.at(g.b.contacts[n].x, g.b.contacts[n].y, 0.03, v);
      const q = g.cur.project(v);
      return [q.x, q.y];
    };
    window.tell = () => {
      const g = M();
      return {
        wind: g.b.wind.join(),
        orders: g.b.batteries
          .filter((q) => q.order)
          .map((q) => q.n)
          .join(),
        picked: g.picked?.n,
        over: g.cur.over?.id,
      };
    };
  });
  for (let i = 0; i < 60 && !(await p.evaluate("M()?.state === 'play' && M().b.contacts.length > 0")); i++) await p.evaluate('step(0.2)');
  await p.waitForFunction("!document.querySelector('.load')", null, { timeout: 9000 }).catch(() => console.log(kind, 'the loading card is still up'));
  return p;
}

for (const kind of kinds) {
  const p = await open(kind);
  const cdp = await p.context().newCDPSession(p);
  const step = (t = 0.1) => p.evaluate((x) => window.step(x), t);
  const at = (what, n) => p.evaluate(([w, i]) => window.at(w, i), [what, n]);
  const tell = () => p.evaluate(() => window.tell());
  const key = async (k) => {
    await p.keyboard.down(k);
    await step(0.05);
    await p.keyboard.up(k);
    await step(0.05);
  };
  const press = (n, on) => p.evaluate(([i, v]) => ((window.pad.buttons[i].pressed = !!v), (window.pad.buttons[i].value = +v)), [n, on]);
  const touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
  const note = {};
  const ok = (name, v) => (note[name] = v ? 'ok' : 'FAIL') === 'ok' || bad++;
  if (kind === 'mouse' || kind === 'touch') {
    const down = async (x, y) => (kind === 'touch' ? touch('touchStart', x, y) : (await p.mouse.move(x, y), await step(0.05), p.mouse.down()));
    const move = (x, y) => (kind === 'touch' ? touch('touchMove', x, y) : p.mouse.move(x, y));
    const up = () => (kind === 'touch' ? touch('touchEnd') : p.mouse.up());
    const tap = async (q) => (await down(...q), await step(0.07), await up(), await step(0.07));
    const a = await at('knob', 0);
    const z = await at('slot', [0, 9]);
    await down(...a);
    await step(0.05);
    for (let i = 1; i <= 8; i++) {
      await move(a[0] + ((z[0] - a[0]) * i) / 8, a[1] + ((z[1] - a[1]) * i) / 8);
      await step(0.04);
    }
    if (out) await p.evaluate('diapason.draw()').then(() => p.screenshot({ path: `${out}/${kind}.png` }));
    await up();
    await step(0.3);
    note.wind = (await tell()).wind;
    ok('drag', note.wind.startsWith('9,'));
    await tap(await at('slot', [1, 3]));
    ok('press on the track', (await tell()).wind.split(',')[1] === '3');
    await tap(await at('ship', 0));
    ok('tap a ship', (await tell()).orders !== '');
    await p.evaluate('M().b.batteries.forEach((q) => M().b.order(q, null))');
    await tap(await at('gun', 0));
    const one = (await tell()).picked === 1;
    await tap(await at('ship', 0));
    ok('battery then ship', one && (await tell()).orders === '1');
    if (kind === 'mouse') {
      await p.mouse.move(...(await at('knob', 3)));
      await step(0.05);
      const was = +(await tell()).wind.split(',')[3];
      await p.mouse.wheel(0, -100);
      await step(0.1);
      ok('wheel', +(await tell()).wind.split(',')[3] === was + 1);
    }
  } else if (kind === 'keys' || kind === 'pad') {
    if (kind === 'pad') await p.evaluate('pad.connected = true');
    // hop about until it is on the first knob, the way somebody would who has never seen it
    const go = { left: ['ArrowLeft', 14], right: ['ArrowRight', 15], up: ['ArrowUp', 12], down: ['ArrowDown', 13] };
    const tapPad = async (n) => (await press(n, 1), await step(0.05), await press(n, 0), await step(0.05));
    const hop = (d) => (kind === 'keys' ? key(go[d][0]) : tapPad(go[d][1]));
    const hold = (on) => (kind === 'keys' ? (on ? p.keyboard.down('KeyE') : p.keyboard.up('KeyE')) : press(0, on));
    for (let i = 0; i < 16 && (await tell()).over !== 'knob0'; i++) await hop(i % 6 === 5 ? 'down' : 'left');
    ok('hop to a slider', (await tell()).over === 'knob0');
    const was = +(await tell()).wind.split(',')[0];
    await hold(true);
    await step(0.07);
    for (let i = 0; i < 3; i++) await hop('up');
    if (out) await p.evaluate('diapason.draw()').then(() => p.screenshot({ path: `${out}/${kind}.png` }));
    await hold(false);
    await step(0.3);
    ok('hold and push up', +(await tell()).wind.split(',')[0] === was + 3);
    ok('still on it', (await tell()).over === 'knob0');
    if (kind === 'keys') await key('Digit3');
    else {
      for (let i = 0; i < 24 && (await tell()).over !== 'b3'; i++) await hop(i % 4 === 3 ? 'up' : 'right');
      await tapPad(0);
    }
    ok('pick battery three', (await tell()).picked === 3);
    let there = false;
    for (let i = 0; i < 30 && !there; i++) {
      await hop(['up', 'left', 'down', 'right', 'up', 'right', 'down', 'left'][i % 8]);
      there = /^c\d/.test((await tell()).over || '');
    }
    if (kind === 'keys') await key('KeyE');
    else await tapPad(0);
    ok('give it a ship', there && (await tell()).orders === '3');
  } else if (kind === 'offer') {
    const lose = () => p.evaluate('M().b._yoke(99)');
    const tries = [];
    for (let i = 0; i < 2; i++) {
      await lose();
      const t = await p.evaluate(
        `(async () => { let t = 0; await step(0.1); while (M().state !== 'play' && t < 6) { await step(0.1); t += 0.1; } return t; })()`,
      );
      tries.push(t.toFixed(1));
      await step(1);
    }
    note['seconds until you try again'] = tries.join();
    ok('kinder', await p.evaluate('M().b.yoke.lamps >= 5 && M().b.ease === 2'));
    await lose();
    await step(2.5);
    ok('an offer', await p.evaluate("M().state === 'ask' && diapason.talk.choice?.options.length === 2"));
    if (out) await p.evaluate('diapason.draw()').then(() => p.screenshot({ path: `${out}/offer.png` }));
    await p.evaluate('diapason.talk.pick(1)');
    await step(0.5);
    ok('handed over', await p.evaluate("!!M().pilot && M().state === 'play'"));
    const was = (await tell()).wind;
    await step(12);
    ok('they are working', (await tell()).wind !== was || (await tell()).orders !== '');
    if (out) await p.evaluate('diapason.draw()').then(() => p.screenshot({ path: `${out}/helped.png` }));
    // what a frame costs while there is plenty going on
    const cost = await p.evaluate(async () => {
      const m = diapason.mode;
      const info = diapason.engine.renderer.info;
      const all = [];
      for (let i = 0; i < 400; i++) {
        const t = performance.now();
        m.update(1 / 60);
        m.draw();
        all.push(performance.now() - t);
        if (i % 40 === 0) await new Promise((r) => setTimeout(r));
      }
      all.sort((a, b) => a - b);
      diapason.draw();
      const [calls, tris] = [info.render.calls, info.render.triangles];
      const T = M().T;
      T.root.visible = false;
      diapason.draw();
      const less = [info.render.calls, info.render.triangles];
      T.root.visible = true;
      return `script ms: best ${all[0].toFixed(2)}, median ${all[200].toFixed(2)}, 90th ${all[360].toFixed(2)}; the table adds ${calls - less[0]} calls, ${tris - less[1]} triangles`;
    });
    note.cost = cost;
    // the player takes it back by touching anything
    const k = await at('knob', 0);
    await p.mouse.move(...k);
    await step(0.05);
    await p.mouse.down();
    await step(0.05);
    await p.mouse.up();
    await step(0.05);
    ok('taken back', await p.evaluate('!M().pilot'));
    // nothing moves while the game is paused
    const t0 = await p.evaluate('M().b.time');
    await p.evaluate('diapason.pause()');
    await step(2);
    const still = (await p.evaluate('M().b.time')) === t0;
    await p.evaluate('diapason.resume()');
    await step(0.5);
    ok('waits while paused', still && (await p.evaluate('M().b.time')) > t0);
  } else {
    // thrown away in the middle, three times, at awkward moments
    const count = () =>
      p.evaluate(() => {
        const G = diapason;
        const m = G.engine.renderer.info.memory;
        const L = G.level;
        return {
          geometries: m.geometries,
          textures: m.textures,
          scene: L.scene.children.length,
          things: L.things.length,
          rings: document.querySelectorAll('.cursor').length,
        };
      });
    const before = [];
    for (const [sec, setup] of [
      [4, ''],
      [9, 'M().desk.pull = { k: 0, v: 6, off: 0 }'],
      [6, 'M().b.yoke.lamps = 1, M().b._yoke(1)'],
      [5, ''],
    ]) {
      // prettier-ignore
      await step(sec);
      await p.evaluate('diapason.draw()');
      if (setup) await p.evaluate(setup);
      await step(0.3);
      await p.evaluate('diapason.restart()');
      for (let i = 0; i < 60 && !(await p.evaluate("M()?.state === 'play'")); i++) await step(0.2);
      await p.evaluate('diapason.draw()');
      before.push(await count());
    }
    const [a, z] = [before[1], before.at(-1)];
    ok(
      'same after every restart',
      ['geometries', 'textures', 'scene', 'things', 'rings'].every((k) => z[k] <= a[k]),
    );
    note.count = JSON.stringify(z);
    if (JSON.stringify(a) !== JSON.stringify(z)) note.was = JSON.stringify(a);
  }
  console.log(kind.padEnd(6), Object.entries(note).map((e) => e.join(': ')).join(' | '), '| device', await p.evaluate('diapason.input.device')); // prettier-ignore
  await p.context().close();
}
await b.close();
s.close();
console.log(bad ? `${bad} wrong` : 'all good');
process.exit(bad ? 1 : 0);

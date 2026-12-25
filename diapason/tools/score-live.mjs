// Is the music right in the real game, with a real sound card clock? Plays a level in headless Chromium, watches the notes
// being laid down, then pauses, hides the tab, changes the music in every direction, and prints what happened.
//   node tools/score-live.mjs [level] [--sec 6] [--quick | --freeze]     (--quick: no tour of the crossings; --freeze: only the frozen page)
import { createRequire } from 'node:module';
import { serve } from './serve.mjs';

const { chromium } = createRequire(import.meta.url)('playwright');
const a = process.argv.slice(2);
const id = a[0]?.startsWith('--') ? 'w1' : (a[0] ?? 'w1');
const sec = a.includes('--sec') ? +a[a.indexOf('--sec') + 1] : 6;
const quick = a.includes('--quick') || a.includes('--freeze');
const s = await serve();
const b = await chromium.launch({ args: ['--js-flags=--expose-gc', '--enable-precise-memory-info'] });
const p = await b.newPage({ viewport: { width: 480, height: 270 } });
let bad = 0;
const fail = (t) => (bad++, console.log('!', t));
p.on('pageerror', (e) => fail((e.stack || e.message).slice(0, 500)));
p.on('console', (m) => /error|warn/.test(m.type()) && /score|music|tone|audio|sound/i.test(m.text()) && fail(m.text().slice(0, 300)));
await p.addInitScript(() => localStorage.setItem('diapason.v1', JSON.stringify({ settings: { quality: 'low' } })));
await p.goto(`http://127.0.0.1:${s.port}/index.html`);
await p.waitForFunction('window.diapason?.ready===true', null, { timeout: 60000 });
/** Wait on the sound card's clock, which falls behind the wall's on a busy machine. */
const wait = (ms) =>
  p.evaluate(async (ms) => {
    const ctx = window.diapason.music.ctx;
    const live = ctx && ctx.state === 'running';
    const now = () => (live && ctx.state === 'running' ? ctx.currentTime * 1000 : performance.now());
    for (const t = now(); now() - t < ms && now() >= t;) await new Promise((ok) => setTimeout(ok, 40));
  }, ms);
const check = (name, ok, more = '') => (ok ? console.log('ok', name, more) : fail(`${name} ${more}`));

// ---- before anybody has touched anything ----
await p.evaluate(() => {
  const G = window.diapason;
  G.draw = () => {}; // nobody is looking, and drawing in software starves the sound
  const w = (window.watch = { ticks: [], errors: [], cost: 0, most: 0, frames: 0 });
  const M = G.music;
  G.events.on('beat-tick', (n) => w.ticks.push([M.t, n, M.beat.bpm, M.name]));
  const up = M.update.bind(M);
  M.update = (dt) => {
    const t = performance.now();
    up(dt);
    const ms = performance.now() - t;
    w.cost += ms;
    w.frames++;
    if (ms > w.most) w.most = ms;
  };
});
const look = () =>
  p.evaluate(() => {
    const G = window.diapason;
    const M = G.music;
    let level = 0;
    if (window.ear) {
      const x = new Float32Array(window.ear.fftSize);
      window.ear.getFloatTimeDomainData(x);
      level = Math.sqrt(x.reduce((q, v) => q + v * v, 0) / x.length);
    }
    const now = M.ctx ? M.ctx.currentTime : 0;
    return {
      name: M.name,
      state: G.state,
      live: M.live,
      held: M.held,
      t: +M.t.toFixed(3),
      n: M.beat.n,
      bpm: +M.beat.bpm.toFixed(1),
      phase: +M.beat.phase.toFixed(2),
      sounding: M.voices.at(now),
      listed: M.voices.list.length,
      lost: M.voices.lost,
      decks: M.decks.length,
      db: +(20 * Math.log10(level + 1e-9)).toFixed(1),
      heat: +M.heat.toFixed(2),
      ctx: M.ctx?.state,
    };
  });
await wait(1500);
let r = await look();
check('silent but counting before the first click', !r.live && r.n > 0, JSON.stringify(r));

// ---- the first click ----
await p.mouse.click(470, 5);
await wait(300);
await p.evaluate(() => {
  const G = window.diapason;
  const ear = (window.ear = G.audio.ctx.createAnalyser());
  ear.fftSize = 8192;
  G.audio.musicBus.connect(ear);
});
await wait(3500);
r = await look();
check('the title plays after a click', r.live && r.sounding > 0 && r.db > -60, JSON.stringify(r));

// ---- a level ----
await p.evaluate(async (id) => {
  const G = window.diapason;
  await G.goto(id);
  window.watch.ticks.length = 0;
}, id);
const slow = await p.evaluate(async () => {
  const M = window.diapason.music;
  const t = performance.now();
  while (!M.tones.has(M.deck.score.needs) && performance.now() - t < 30000) await new Promise((ok) => setTimeout(ok, 50));
  return Math.round(performance.now() - t);
});
await wait(sec * 1000);
r = await look();
console.log(`   its instruments were ready ${slow} ms after the level was`);
check(`${id} plays`, r.live && r.sounding > 0 && r.db > -70, JSON.stringify(r));

const states = quick ? [] : ['fight', 'calm', 'boss', 'tense', 'dead', 'calm', 'silence'];
for (const name of states) {
  const from = r.name;
  const n0 = r.n;
  const took = await p.evaluate(async (name) => {
    const M = window.diapason.music;
    M.intensity = name === 'boss' || name === 'fight' ? 1 : null;
    const t = M.t;
    M.set(name);
    const at = (M.next || M.deck).start;
    return +(at - t).toFixed(2);
  }, name);
  await wait(Math.max(3200, took * 1000 + 1400));
  r = await look();
  const quiet = ['silence', 'dead', 'stealth'].includes(name);
  check(`${from} to ${name}`, r.name === name && r.n > n0 && (quiet || r.db > -75) && r.decks <= 3, `after ${took} s ${JSON.stringify(r)}`);
}

// ---- the page freezes, as it does while a level is built ----
// Asks the score which held notes ought to be sounding at each look, because a piece has written silences of its own.
// `bare` switches the cure off, to prove that this test can fail.
const frozen = (name, bar, bare) =>
  p.evaluate(
    async ([name, bar, bare]) => {
      const M = window.diapason.music;
      const { STOPS } = await import('/src/audio/score/tones.js');
      const nap = (ms) => new Promise((ok) => setTimeout(ok, ms));
      const proto = Object.getPrototypeOf(M.deck);
      const cure = proto._missed;
      if (bare) proto._missed = () => {};
      M.prepare(name);
      for (const t = performance.now(); performance.now() - t < 20000 && !M.tones.has(M._score(name).needs);) await nap(40);
      M.set('silence', { now: true });
      await nap(1200);
      M.set(name, { now: true, bar });
      for (const t = performance.now(); performance.now() - t < 5000;);
      const looks = [];
      for (let k = 0; k < 24; k++) {
        await nap(90);
        const d = M.deck;
        if (d.name !== name) continue;
        const { pass, x } = d.place(M.t);
        const due = d.score.ev.filter((e) => {
          const { tr, here } = d.seats[e.k];
          const plays = here && !(tr.heat ?? tr.layer) && (!tr.pass || tr.pass[pass % tr.pass.length] === 'x');
          return plays && e.t < x - 0.35 && e.t + e.d > x + 0.5 && [].concat(tr.i).every((stop) => STOPS[stop].loop);
        }).length;
        const now = M.ctx.currentTime;
        const have = M.voices.list.filter((v) => v.owner === d && v.t0 <= now && v.end > now).length;
        looks.push([due, have]);
      }
      proto._missed = cure;
      return looks;
    },
    [name, bar, !!bare],
  );
const cases = [
  ['calm', 1],
  ['calm', 3],
  ['calm', 18],
  ['hub', 1],
  ['tense', 1],
  ['bridge', 2],
];
for (const bare of [true, false]) {
  let asked = 0;
  let missing = 0;
  const told = [];
  for (const [name, bar] of bare ? cases.slice(0, 3) : cases) {
    const due = (await frozen(name, bar, bare)).filter(([n]) => n > 0);
    const gone = due.filter(([n, have]) => have < n).length;
    asked += due.length;
    missing += gone;
    told.push(`${name} ${bar}: ${gone} of ${due.length}`);
  }
  const text = `looks with a held note missing: ${told.join(', ')}`;
  if (bare) check('control: without the cure a freeze does lose notes', missing > 0, text);
  else check('after a freeze of five seconds every held note is there', asked > 20 && !missing, text);
}

if (a.includes('--freeze')) {
  await b.close();
  s.close();
  console.log(bad ? `${bad} things wrong` : 'all well');
  process.exit(bad ? 1 : 0);
}

// ---- somebody plays the organ; a card waits its turn ----
const keys = await p.evaluate(async () => {
  const M = window.diapason.music;
  const nap = (ms) => new Promise((ok) => setTimeout(ok, ms));
  M.prepare('stop/flute');
  for (const t = performance.now(); performance.now() - t < 20000 && !M.tones.has(['flute/69', 'flute/72']);) await nap(40);
  const speed = () => [...M.keys.values()].at(-1)?.voice?.src.playbackRate.value;
  const took = M.noteOn(69, 'flute', 0.8);
  await nap(300);
  const plain = speed();
  M.noteOff(69, 'flute');
  M.noteOn(69, 'flute', 0.8, 50);
  await nap(300);
  const sour = speed();
  const down = M.keys.size;
  M.noteOff(69, 'flute');
  return { took, plain, cents: Math.round(1200 * Math.log2(sour / plain)), down, up: M.keys.size, unknown: M.noteOn(69, 'kazoo') };
});
const played = keys.took && keys.cents === 50 && keys.down === 1 && !keys.up && !keys.unknown;
check('the organ answers its keys, and can be out of tune', played, JSON.stringify(keys));
const card = await p.evaluate(async () => {
  const G = window.diapason;
  const M = G.music;
  const nap = (ms) => new Promise((ok) => setTimeout(ok, ms));
  const on = () => M.decks.some((d) => d.overlay && d.name === 'card/1');
  let speaking = { who: 'test' };
  const real = G.talk;
  G.talk = new Proxy(real, { get: (o, k) => (k === 'now' ? speaking : typeof o[k] === 'function' ? o[k].bind(o) : o[k]) });
  M.card(1);
  const t = M.t;
  while (M.t - t < 3) await nap(50);
  const early = on();
  speaking = null;
  const quiet = M.t;
  while (!on() && M.t - quiet < 6) await nap(20);
  G.talk = real;
  return { early, after: +(M.t - quiet).toFixed(2), on: on() };
});
check('a card waits until nobody is talking', !card.early && card.on && card.after > 1.4 && card.after < 3, JSON.stringify(card));

// ---- pause, and hiding the tab ----
await p.evaluate(() => ((window.diapason.music.intensity = null), window.diapason.music.set('work')));
await wait(4200);
const before = await look();
await p.evaluate(() => window.diapason.pause());
await wait(1300);
const held = await look();
await wait(700);
const still = await look();
check(
  'pause: silent, nothing left running, place kept',
  held.sounding === 0 && held.listed === 0 && held.db < -70 && still.t === held.t && still.n === held.n,
  JSON.stringify(held),
);
await p.evaluate(() => window.diapason.resume());
await wait(900);
const back = await look();
check(
  'resume: goes on from there',
  back.sounding > 0 && back.t > held.t && back.t - held.t < 1.4,
  `held at ${held.t}, now ${back.t}, before ${before.t} ${JSON.stringify(back)}`,
);
const hide = (h) =>
  p.evaluate((h) => {
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => h });
    document.dispatchEvent(new Event('visibilitychange'));
  }, h);
await hide(true);
await wait(1200);
const away = await look();
await hide(false);
await wait(300);
await p.evaluate(() => window.diapason.state === 'pause' && window.diapason.resume());
await wait(1000);
const home = await look();
check(
  'hiding the tab: stops, then goes on',
  away.held && home.live && !home.held && home.sounding > 0 && home.t - away.t < 1.6,
  `${JSON.stringify(away)} ${JSON.stringify(home)}`,
);

// ---- does it keep time, and what does it cost ----
await p.evaluate(() => {
  const G = window.diapason;
  const w = window.watch;
  G.music.intensity = 1;
  G.music.set('fight', { now: true });
  Object.assign(w, { ticks: [], cost: 0, most: 0, frames: 0 });
  G.music.voices.peak = G.music.voices.lost = 0;
  window.gc();
  w.heap = performance.memory.usedJSHeapSize;
});
await wait(15000);
const cost = await p.evaluate(() => {
  const w = window.watch;
  const M = window.diapason.music;
  const late = [];
  let skipped = 0;
  for (let i = 3; i < w.ticks.length; i++) {
    late.push(Math.abs(w.ticks[i][0] - w.ticks[i - 1][0] - 60 / 140));
    if (w.ticks[i][1] !== w.ticks[i - 1][1] + 1) skipped++;
  }
  window.gc();
  return {
    ticks: w.ticks.length,
    skipped,
    fps: +(w.frames / 15).toFixed(1),
    msPerFrame: +(w.cost / w.frames).toFixed(3),
    worst: +w.most.toFixed(1),
    voices: M.voices.peak,
    lost: M.voices.lost,
    tones: +(M.tones.bytes / 1e6).toFixed(1),
    heapGrew: +((performance.memory.usedJSHeapSize - w.heap) / 1e6).toFixed(2),
    beatError: +(1000 * (late.reduce((q, v) => q + v, 0) / late.length)).toFixed(1),
  };
});
check('fifteen seconds of the full fight', !cost.skipped && cost.voices <= 60 && !cost.lost, JSON.stringify(cost));
await b.close();
s.close();
console.log(bad ? `${bad} things wrong` : 'all well');
process.exit(bad ? 1 : 0);

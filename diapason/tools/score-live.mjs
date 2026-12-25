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

// ---- the page freezes, as it does while a level is built: whatever should still be sounding must be there afterwards ----
for (const [name, bar] of [
  ['calm', 1],
  ['hub', 1],
  ['tense', 1],
]) {
  await p.evaluate(() => (window.diapason.music.set('silence', { now: true }), null));
  await wait(2500);
  await p.evaluate(
    async ([name, bar]) => {
      const M = window.diapason.music;
      M.set(name, { now: true, bar });
      for (const t = performance.now(); performance.now() - t < 20000 && !M.tones.has(M._score(name).needs);)
        await new Promise((ok) => setTimeout(ok, 40));
      for (const t = performance.now(); performance.now() - t < 5000;);
    },
    [name, bar],
  );
  await wait(500);
  const heard = []; // one bar's worth: a dance tune is silent between its notes
  for (let k = 0; k < 13; k++) {
    r = await look();
    heard.push(r.db);
    await wait(100);
  }
  const loud = heard.filter((v) => v > -50).length;
  check(`${name} is still there after a freeze of five seconds`, loud >= 9, `loud in ${loud} of 13 looks: ${heard.join(' ')}`);
}

if (a.includes('--freeze')) {
  await b.close();
  s.close();
  console.log(bad ? `${bad} things wrong` : 'all well');
  process.exit(bad ? 1 : 0);
}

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

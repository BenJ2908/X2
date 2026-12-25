// Plays the real game headless.
//   node tools/play.mjs --level w1 [--beat id] [--sec 120] [--mortal] [--pick 0|1|id,id] [--shots dir] [--every 20] [--tier low] [--size 1280x720]
//   --sheet f.png   a contact sheet of the whole run: the start of every beat and every --every seconds (default 10), labelled
//   --perf          time every step, draw twice a second (small), and report the slowest moments, the heaviest views and what was left in memory
//   --until id      stop when that beat starts          --eval js     run before starting (G, bot in scope)
//   --title         just open the title screen and photograph it
//   --die 3         knock the player out 3 s into every beat, to prove that each one restarts cleanly
//   --tour          visit the level with the visitor's pass (no mission)
//   --roam          with --tour: blunder about for --sec seconds and list every place you can fall out of the world or get stuck
//   --listen        let everybody finish what they are saying, as a person would (the bot is otherwise in a hurry)
//   --path loyal    start with this campaign path already chosen     --chapter 5   ... and this many Watches finished
//   --job name      run a side job instead of the story
//   --fine          load everything the eye would need although no pictures are asked for (without --shots, --sheet or --perf a
//                   run is blind: tiny surfaces, no reflections, no shaders made ready, and light kept from earlier runs)
//   --mod ../../tools/arena.js   play a level definition that is not in the campaign (path relative to src/levels)
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { serve } from './serve.mjs';
import { check } from './loads.mjs';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const a = process.argv.slice(2);
const get = (k, d) => {
  const i = a.indexOf('--' + k);
  return i < 0 ? d : a[i + 1];
};
const has = (k) => a.includes('--' + k);
const [W, H] = get('size', has('perf') ? '480x270' : '1280x720').split('x').map(Number);
const out = get('shots', null);
if (out) mkdirSync(out, { recursive: true });
const s = await serve();
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: W, height: H }, hasTouch: has('touch'), isMobile: has('touch') });
let bad = 0;
const seen = new Map();
p.on('console', (m) => {
  if (m.type() !== 'error' && m.type() !== 'warning' && !m.text().startsWith('[')) return;
  const t = m.text().slice(0, 1200);
  const n = (seen.get(t) || 0) + 1;
  seen.set(t, n);
  if (n === 1) console.log(m.type().toUpperCase(), t);
  if (m.type() === 'error') bad++;
});
p.on('response', (r) => r.status() >= 400 && console.log('MISSING', r.status(), r.url().replace(/^https?:..[^/]*/, '')));
p.on('pageerror', (e) => {
  bad++;
  console.log('PAGE ERROR', (e.stack || e.message).slice(0, 1500));
});
await p.addInitScript((t) => localStorage.setItem('diapason.v1', JSON.stringify({ settings: { quality: t } })), get('tier', 'low'));
await p.goto(`http://127.0.0.1:${s.port}/index.html`);
await p.waitForFunction("window.diapason?.ready===true || document.getElementById('boot')?.className === 'failed'", null, { timeout: 60000 });
if (!(await p.evaluate('window.diapason?.ready===true'))) {
  console.log('THE GAME DOES NOT LOAD:', await p.evaluate("document.getElementById('boot').innerText"));
  console.log(check(['src/main.js', ...(get('mod', null) ? [`src/levels/${get('mod')}`] : [])]).bad.join('\n') || 'every file is there and parses; look at the errors above');
  await b.close();
  s.close();
  process.exit(1);
}
const shot = async (n) => out && (await p.screenshot({ path: `${out}/${n}.png` }));
if (has('title')) {
  await p.waitForTimeout(+get('wait', 1500));
  await shot('title');
} else {
  const lvl = get('level', get('mod', null) ? 'dev' : 'w1');
  await p.evaluate(
    async ([lvl, beat, o, code]) => {
      await import('/tools/bot.js');
      const G = window.diapason;
      G.manual = true;
      G.engine.adaptive = false;
      // nobody is going to look, so do not spend most of the loading time on fine surfaces and reflections
      if (o.blind) (G.engine.blind = true), (G.engine.mats.gen.size = 64);
      else if (o.small) (G.engine.mats.gen.size = 256), (G.engine.scale = 0.5), G.engine.resize(); // plenty for a contact sheet
      const picks = (o.pick || '0').split(',');
      let k = 0;
      const pick = (opts) => {
        const w = picks[Math.min(k++, picks.length - 1)];
        const i = opts.findIndex((x) => x.id === w);
        return i >= 0 ? i : Math.min(+w || 0, opts.length - 1);
      };
      const bot = (window.bot = new window.Bot(G, { god: !o.mortal, pick, die: +o.die || 0, roam: o.roam, hurry: !o.listen }));
      if (o.path) G.save.data.path = o.path;
      if (o.chapter) G.save.data.unlocked = 1 + (G.save.data.chapter = +o.chapter);
      if (code) await new (Object.getPrototypeOf(async function () {}).constructor)('G', 'bot', code)(G, bot);
      if (o.mod) {
        const { LEVELS } = await import('/src/levels/index.js');
        const url = new URL(o.mod, location.origin + '/src/levels/').href;
        LEVELS[lvl] = { title: lvl, sub: 'dev', load: () => import(url) };
      }
      const t0 = performance.now();
      await (o.tour ? G.tour(lvl) : o.job ? G.sideJob(lvl, o.job) : G.goto(lvl, beat || null));
      console.log(
        `[load] ${lvl} ${Math.round(performance.now() - t0)}ms bake ${Math.round(G.level.bakeMs)}ms ${JSON.stringify(G.level.stats)} nav ${G.level.nav?.nodes.length}`,
      );
      window.finished = false;
      G.events.on('state', (e) => {
        if (e.now === 'slip') window.finished = window.slipped = true;
      });
      if (o.until) G.events.on('beat', (id) => id === o.until && (window.finished = true));
      G.events.on('script-error', () => (window.finished = true));
    },
    [
      lvl,
      get('beat', null),
      {
        blind: !out && !has('sheet') && !has('perf') && !has('fine'),
        small: !out && !has('fine') && get('tier', 'low') === 'low',
        mortal: has('mortal'),
        tour: has('tour'),
        roam: has('roam'), listen: has('listen'),
        die: get('die', 0),
        path: get('path', null),
        chapter: get('chapter', null),
        job: get('job', null),
        mod: get('mod', null),
        pick: get('pick', '0'),
        until: get('until', null),
      },
      get('eval', null),
    ],
  );
  const sec = +get('sec', 120);
  const sheet = get('sheet', null);
  const every = +get('every', sheet ? 10 : 20);
  const cells = [];
  /** A picture for the contact sheet, with when, which beat and what the player was being asked to do. */
  const snap = async () => {
    if (!sheet || cells.length >= 60) return;
    await p.evaluate('diapason.draw()');
    const label = await p.evaluate(() => {
      const G = window.diapason;
      return `${G.time.toFixed(0)} s · ${G.mode?.name || G.script?.beat || ''} · ${G.script?.goal?.text || G.state}`;
    });
    cells.push([label, (await p.screenshot({ type: 'jpeg', quality: 82 })).toString('base64')]);
  };
  if (sheet)
    await p.evaluate(() => {
      const G = window.diapason;
      window.snapAt = G.time + 0.8;
      for (const e of ['beat', 'mode']) G.events.on(e, () => (window.snapAt = G.time + 1.4));
    });
  if (has('perf'))
    await p.evaluate(() => {
      const G = window.diapason;
      const info = G.engine.renderer.info;
      const P = (window.perf = { steps: [], views: [], start: { ...info.memory, programs: info.programs.length } });
      const tick = G.tick.bind(G);
      const where = () => `${G.time.toFixed(1)}s ${G.mode?.name || G.script?.beat || ''} ${G.level?.cellAt?.(...G.engine.camera.position.toArray())?.id ?? ''} at ${G.engine.camera.position.toArray().map((v) => v.toFixed(1))}`;
      let next = 0;
      G.tick = (dt) => {
        const a = performance.now();
        tick(dt);
        P.steps.push([performance.now() - a, G.time]);
        if (P.steps.at(-1)[0] > 12) P.steps.at(-1)[2] = where();
        if (G.time >= next && G.state === 'play') {
          next = G.time + 0.5;
          const c = performance.now();
          G.draw();
          P.views.push([info.render.calls, info.render.triangles, performance.now() - c, where()]);
        }
      };
    });
  let n = 0;
  const t0 = Date.now();
  if (out) await p.evaluate('diapason.draw()');
  await shot(`${lvl}-00`);
  for (let t = 0; t < sec; ) {
    t += await p.evaluate(async (e) => {
      const G = window.diapason;
      const t0 = G.time;
      let early = false;
      await G.sim(e, 1 / 30, (dt) => {
        if (window.finished) return true;
        if (window.snapAt && G.time >= window.snapAt) {
          window.snapAt = 0;
          return (early = true);
        }
        return bot.step(dt);
      });
      return early ? Math.max(0.05, G.time - t0) : e;
    }, every);
    await snap();
    if (out) {
      await p.evaluate('diapason.draw()');
      await shot(`${lvl}-${String(++n).padStart(2, '0')}`);
    }
    if (await p.evaluate('window.finished')) break;
  }
  if (has('perf')) {
    const r = await p.evaluate(() => {
      const G = window.diapason;
      const info = G.engine.renderer.info;
      const { steps, views, start } = window.perf;
      const ms = steps.map((x) => x[0]).sort((x, y) => x - y);
      const at = (k) => ms[Math.min(ms.length - 1, Math.floor(ms.length * k))]?.toFixed(2);
      const top = (i, n = 4) => [...views].sort((x, y) => y[i] - x[i]).filter((v, j, l) => l.findIndex((w) => w[3].split(' at ')[0].split(' ').slice(1).join() === v[3].split(' at ')[0].split(' ').slice(1).join()) === j).slice(0, n);
      return {
        steps: `${ms.length} steps: median ${at(0.5)} ms, 95th ${at(0.95)}, 99th ${at(0.99)}, worst ${at(1)}`,
        slow: steps.filter((x) => x[2]).sort((x, y) => y[0] - x[0]).slice(0, 6).map((x) => `${x[0].toFixed(0)} ms ${x[2]}`),
        calls: top(0).map((v) => `${v[0]} calls ${Math.round(v[1] / 1000)}k tris, ${v[3]}`),
        tris: top(1).map((v) => `${Math.round(v[1] / 1000)}k tris ${v[0]} calls, ${v[3]}`),
        draw: `picture, processor side: median ${views.map((v) => v[2]).sort((x, y) => x - y)[views.length >> 1]?.toFixed(1)} ms`,
        memory: `geometries ${start.geometries} to ${info.memory.geometries}, textures ${start.textures} to ${info.memory.textures}, shaders ${start.programs} to ${info.programs.length}`,
      };
    });
    console.log(`PERF ${r.steps}\n  ${r.draw}\n  ${r.memory}`);
    console.log(`  slowest steps:\n    ${r.slow.join('\n    ') || 'none over 12 ms'}\n  most draw calls:\n    ${r.calls.join('\n    ')}\n  most triangles:\n    ${r.tris.join('\n    ')}`);
  }
  if (cells.length) {
    const q = await b.newPage({ viewport: { width: 1960, height: 120 } });
    const w = W > H ? 480 : 235;
    await q.setContent(
      `<style>body{margin:8px;background:#17130f;color:#f3ead6;font:15px/1.25 sans-serif;display:flex;flex-wrap:wrap;gap:8px}` +
        `figure{margin:0;width:${w}px}img{width:100%;display:block}figcaption{height:2.5em;overflow:hidden}</style>` +
        cells.map(([t, d]) => `<figure><img src="data:image/jpeg;base64,${d}"><figcaption>${t.replace(/</g, '&lt;')}</figcaption></figure>`).join(''),
    );
    await q.screenshot({ path: sheet, fullPage: true });
    await q.close();
    console.log(`SHEET ${sheet} (${cells.length} pictures)`);
  }
  const r = await p.evaluate(() => {
    const G = window.diapason;
    return {
      state: G.state,
      paid: !!window.slipped,
      time: G.time,
      beat: G.script?.beat,
      goal: G.script?.goal?.text,
      at: bot.where(),
      hp: G.player.hp,
      deaths: G.save.data.stats.deaths,
      log: bot.log,
      foes: G.level?.actors.filter((a) => !a.down && G.combat.hostile('player', a.team)).length,
      missing: [...(G.audio.missing || [])],
      leaks: bot.r ? [...bot.r.leaks].map(([k, n]) => `${k} (x${n})`) : null,
    };
  });
  console.log(r.log.join('\n'));
  delete r.log;
  if (r.missing.length) console.log('SOUNDS NOBODY HAS MADE', r.missing.join(' '));
  delete r.missing;
  if (r.leaks) {
    console.log(r.leaks.length ? `LEAKS\n  ${r.leaks.join('\n  ')}` : 'NO LEAKS');
    if (r.leaks.length) bad++;
  }
  const ok = has('tour') || window_ok(r);
  console.log(ok ? 'FINISHED' : 'NOT FINISHED', JSON.stringify(r), `${((Date.now() - t0) / 1000).toFixed(1)}s real`);
  if (!ok) bad++;
}
function window_ok(r) {
  return r.paid || (get('until', null) && r.beat === get('until', null));
}
for (const [t, n] of seen) if (n > 1) console.log(`(x${n}) ${t.slice(0, 160)}`);
await b.close();
s.close();
process.exit(bad ? 1 : 0);

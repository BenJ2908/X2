// Does moving from place to place leave anything behind? Visits levels in turn, round after round, and compares what is held
// on the graphics card and in memory after each round.
//   node tools/soak.mjs w1 w2 hub [--rounds 3] [--sec 4]      ("room:../../tools/testroom.js" loads a test room)
import { createRequire } from 'node:module';
import { serve } from './serve.mjs';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const a = process.argv.slice(2);
const take = (k, d) => {
  const i = a.indexOf('--' + k);
  return i < 0 ? d : +a.splice(i, 2)[1];
};
const rounds = take('rounds', 3);
const sec = take('sec', 4);
const ids = a.length ? a : ['w1', 'room:../../tools/testroom.js'];
const s = await serve();
const b = await chromium.launch({ args: ['--js-flags=--expose-gc', '--enable-precise-memory-info'] });
const p = await b.newPage({ viewport: { width: 480, height: 270 } });
let bad = 0;
p.on('pageerror', (e) => (bad++, console.log('PAGE ERROR', (e.stack || e.message).slice(0, 700))));
await p.addInitScript(() => localStorage.setItem('diapason.v1', JSON.stringify({ settings: { quality: 'low' } })));
await p.goto(`http://127.0.0.1:${s.port}/index.html`);
await p.waitForFunction('window.diapason?.ready===true', null, { timeout: 60000 });
await p.evaluate(async (list) => {
  await import('/tools/bot.js');
  const G = window.diapason;
  const LEVELS = G.levels; // from the game itself, so that a packed copy will do
  G.manual = true;
  G.engine.adaptive = false;
  window.bot = new window.Bot(G, { god: true, pick: () => 0 });
  for (const id of list)
    if (id.startsWith('room:')) {
      const url = new URL(id.slice(5), location.origin + '/src/levels/').href;
      LEVELS[id] = { title: id, sub: 'dev', load: () => import(url) };
    }
}, ids);
const rows = [];
for (let r = 0; r < rounds; r++)
  for (const id of ids) {
    const row = await p.evaluate(
      async ([id, sec]) => {
        const G = window.diapason;
        const t = performance.now();
        await G.goto(id);
        const load = performance.now() - t;
        await G.sim(sec, 1 / 30, (dt) => G.state !== 'play' || window.bot.step(dt));
        G.state === 'play' && G.draw();
        for (let i = 0; i < 3; i++) {
          window.gc();
          await new Promise((ok) => setTimeout(ok, 60));
        }
        const { memory, programs } = G.engine.renderer.info;
        let nodes = 0;
        for (const x of [G.engine.scene, G.engine.vmScene]) x.traverse(() => nodes++);
        return {
          id,
          load: Math.round(load),
          geometries: memory.geometries,
          textures: memory.textures,
          shaders: programs.length,
          heap: Math.round(performance.memory.usedJSHeapSize / 1e5) / 10,
          objects: nodes,
          page: document.getElementsByTagName('*').length,
          sounds: G.audio.live?.size ?? G.audio.voices?.length ?? null,
        };
      },
      [id, sec],
    );
    rows.push({ round: r + 1, ...row });
    console.log(JSON.stringify(rows.at(-1)));
  }
// the first round fills caches that are meant to stay; after that, nothing may keep growing
for (const id of ids) {
  const mine = rows.filter((x) => x.id === id);
  const first = mine[Math.min(1, mine.length - 1)];
  const last = mine.at(-1);
  for (const [k, slack] of [['geometries', 6], ['textures', 4], ['shaders', 4], ['heap', 12], ['objects', 20], ['page', 20]])
    if (last[k] - first[k] > slack) {
      bad++;
      console.log(`GROWS ${id}: ${k} ${first[k]} to ${last[k]} between round 2 and round ${last.round}`);
    }
}
console.log(bad ? 'NOT CLEAN' : 'CLEAN');
await b.close();
s.close();
process.exit(bad ? 1 : 0);

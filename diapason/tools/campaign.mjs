// The whole story in one sitting: a new shift from the title, every Watch, the hub between them, pay slips pressed through,
// an ending, credits, title. The bot plays; the save, the kit and everything remembered carry over as they do for a person.
//   node tools/campaign.mjs [--road dissent|loyal] [--ending strike|mute|turn] [--cards 8] [--from w4] [--to w6] [--mortal]
//                           [--sheets dir] [--each 900 (most game seconds in one place)] [--size 640x360]
//                           [--open (go into decks that are still shut to players; otherwise it ends at the notice, as they do)]
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { serve } from './serve.mjs';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const a = process.argv.slice(2);
const get = (k, d) => {
  const i = a.indexOf('--' + k);
  return i < 0 ? d : a[i + 1];
};
const has = (k) => a.includes('--' + k);
const [W, H] = get('size', '640x360').split('x').map(Number);
const road = get('road', 'dissent');
const ending = get('ending', 'mute');
const from = get('from', null);
const to = get('to', null);
const dir = get('sheets', null);
if (dir) mkdirSync(dir, { recursive: true });
const s = await serve();
const b = await chromium.launch({ args: ['--enable-precise-memory-info'] });
const p = await b.newPage({ viewport: { width: W, height: H } });
const errors = [];
// if the walk ends here, was it the page that fell over, or did somebody close the browser?
p.on('crash', () => console.log('THE PAGE FELL OVER'));
b.on('disconnected', () => console.log('THE BROWSER WENT AWAY'));
p.on('pageerror', (e) => errors.push((e.stack || e.message).slice(0, 700)));
p.on('console', (m) => {
  const t = m.text();
  if (m.type() === 'error' && !t.includes('GPU stall') && !t.startsWith('Failed to load resource')) errors.push(t.slice(0, 500));
});
p.on('response', (r) => r.status() >= 400 && errors.push(`MISSING ${r.status()} ${r.url().replace(/^https?:..[^/]*/, '')}`));
await p.addInitScript(() => localStorage.setItem('diapason.v1', JSON.stringify({ settings: { quality: 'low' } })));
await p.goto(`http://127.0.0.1:${s.port}/index.html`);
await p.waitForFunction('window.diapason?.ready===true', null, { timeout: 60000 });
await p.evaluate(
  async (o) => {
    await import('/tools/bot.js');
    const G = window.diapason;
    const WATCHES = Object.keys(G.levels).filter((id) => G.levels[id].watch); // from the game itself, so that a packed copy will do
    G.manual = true;
    if (!o.sheets) (G.engine.blind = true), (G.engine.mats.gen.size = 64); // nobody looks: spend nothing on looks
    G.engine.adaptive = false;
    // answers that mean something are given on purpose; the rest take the first
    const wants = [o.road, o.ending, 'go', 'next', 'work'];
    const pick = (opts) => Math.max(0, opts.findIndex((x) => wants.includes(x.id)));
    window.bot = new window.Bot(G, { god: !o.mortal, pick, closed: !o.open });
    window.trail = [];
    G.events.on('beat', (id) => {
      window.trail.push([G.level?.id || G.next?.id, id, G.time]);
      // the two answers in Watch Six are two things in the room: this says which one to go to
      if (G.level?.id === 'w6' && id === 'cell') G.save.data.path = o.road;
    });
    G.events.on('script-error', (e) => window.trail.push(['script-error', String(e?.message || e), G.time]));
    const d = G.save.data;
    if (o.from) {
      const n = WATCHES.indexOf(o.from);
      Object.assign(d, { chapter: n, unlocked: n + 1, path: n > 5 ? o.road : null, difficulty: 1 });
    }
    const go = o.from ? G.goto(o.from) : G.newGame(1);
    const { tones } = G.save.data; // a new game has none
    for (const id of WATCHES.slice(0, o.cards)) if (!tones.includes(id)) tones.push(id);
    await go;
  },
  { road, ending, from, sheets: !!dir, mortal: has('mortal'), open: has('open'), cards: +get('cards', 0) },
);

const each = +get('each', 900);
const t0 = Date.now();
let done = false;
let shut = '';
for (let leg = 0; leg < 24 && !done; leg++) {
  // the next place loads, or a notice says that it is not open yet
  await p.waitForFunction("diapason.state !== 'loading' || document.querySelector('.ticket.off')", null, { timeout: 120000 }).catch(() => {});
  shut = await p.evaluate("document.querySelector('.ticket.off h2')?.innerText || ''");
  if (shut) {
    console.log(`"${shut}" is not open yet, and a notice says so`);
    if (dir) await p.screenshot({ path: `${dir}/${String(leg).padStart(2, '0')}-notice.png` });
    const on = await p.evaluate(() => {
      const e = [...document.querySelectorAll('.ticket.off .stub')].find((x) => /^Skip/.test(x.innerText));
      e?.click();
      return e?.innerText.replace(/\s*\n\s*/g, ': ');
    });
    if (!on) break;
    console.log(`  "${on}"`);
    await p.waitForFunction("!document.querySelector('.ticket.off')", null, { timeout: 30000 }).catch(() => errors.push('the notice does not let you past'));
    continue;
  }
  const id = await p.evaluate('diapason.level?.id');
  const start = await p.evaluate(() => ({ t: diapason.time, deaths: diapason.save.data.stats.deaths }));
  const real = Date.now();
  let spent = 0;
  let state = 'play';
  while (spent < each) {
    state = await p.evaluate(async () => {
      const G = window.diapason;
      const n = G.level?.id;
      // a notice stands where the next place would have been, and nothing goes on behind it
      let seen;
      const notice = new Promise((ok) => (seen = setInterval(() => document.querySelector('.ticket.off') && ok(), 200)));
      await Promise.race([G.sim(20, 1 / 30, (dt) => G.state === 'slip' || G.state === 'title' || G.level?.id !== n || window.bot.step(dt)), notice]);
      clearInterval(seen);
      return { s: G.state, id: G.level?.id };
    });
    spent += 20;
    if (state.s === 'slip' || state.s === 'title' || state.id !== id) break;
    if (state.s === 'loading') await p.waitForTimeout(200);
  }
  const end = await p.evaluate(() => ({ t: diapason.time, deaths: diapason.save.data.stats.deaths, beat: diapason.script?.beat, goal: diapason.script?.goal?.text, at: window.bot.where(), d: diapason.save.data }));
  const beats = await p.evaluate(() => window.trail.splice(0).map((x) => `${x[1]}@${Math.round(x[2])}`).join(' '));
  const stuck = state.s !== 'slip' && state.s !== 'title' && state.id === id;
  const held = await p.evaluate(() => {
    const { memory } = diapason.engine.renderer.info;
    return `${Math.round(performance.memory.usedJSHeapSize / 1e6)} MB, ${memory.geometries} shapes, ${memory.textures} surfaces`;
  });
  console.log(`${stuck ? 'STUCK ' : ''}${id} ${Math.round(end.t - start.t)} s of play, ${end.deaths - start.deaths} deaths, ${((Date.now() - real) / 1000).toFixed(0)} s real, ${held}. ${beats}`);
  if (dir) {
    await p.evaluate('diapason.draw()');
    await p.screenshot({ path: `${dir}/${String(leg).padStart(2, '0')}-${id}.png` });
  }
  if (stuck) {
    console.log(`  in "${end.beat}", asked to "${end.goal}", at ${end.at}`);
    errors.push(`stuck in ${id}`);
    break;
  }
  if (id === to) break;
  if (state.s === 'slip') {
    // press through the slip, and the credits if that was the end
    for (let i = 0; i < 40; i++) {
      const now = await p.evaluate(async () => {
        const G = window.diapason;
        await G.sim(0.5, 1 / 30);
        if (G.state !== 'slip') return G.state;
        const e = [...document.querySelectorAll('.menu button')].filter((x) => x.checkVisibility() && !/title|again|leave/i.test(x.innerText));
        (e.find((x) => x === document.activeElement) || e[0])?.click();
        return G.state;
      });
      if (now !== 'slip') break;
      await p.waitForTimeout(250);
    }
    await p.waitForFunction("['play','title'].includes(diapason.state) || document.querySelector('.ticket.off')", null, { timeout: 60000 }).catch(() => errors.push(`nothing after the slip of ${id}`));
  }
  const now = await p.evaluate(() => ({ s: diapason.state, d: diapason.save.data }));
  if (now.s === 'title') {
    done = true;
    console.log(`THE END: ${now.d.ending}, rank ${now.d.rank}, ${now.d.scrip} scrip, ${now.d.tones.length} tone cards, ${Math.round(now.d.stats.time / 60)} minutes, ${now.d.stats.deaths} deaths`);
    if (now.d.ending !== ending) errors.push(`wanted the ending "${ending}", got "${now.d.ending}"`);
  }
}
console.log(done || to || shut ? 'FINISHED' : 'NOT FINISHED', `${((Date.now() - t0) / 1000).toFixed(0)} s real`);
if (errors.length) console.log(`ERRORS (${errors.length})\n${[...new Set(errors)].slice(0, 12).join('\n')}`);
await b.close();
s.close();
process.exit(errors.length || !(done || to || shut) ? 1 : 0);

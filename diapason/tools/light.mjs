// Works out the light of every finished deck and puts it in light/, so that players do not have to (src/gfx/light.js).
//   node tools/light.mjs                  every deck players can enter; what is up to date is left alone
//   node tools/light.mjs w1 hub           only these, open to players or not
//   node tools/light.mjs --check          only say what is out of date; the exit code is 1 if anything is
//   node tools/light.mjs --luck 8         average this many bakes (default 6): more is smoother, smaller and slower
//   node tools/light.mjs --force          even if it is up to date
// Run it after changing what a deck is built of or lit by, or src/gfx/bake-core.js. Forgetting to is not a fault: the game
// notices that the light does not fit, and works it out on the spot, which players will notice too.
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, unlinkSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { constants, crc32, deflateSync } from 'node:zlib';
import { serve } from './serve.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const DIR = join(ROOT, 'light');
const LIST = join(ROOT, 'src/gfx/light-list.js');
const args = process.argv.slice(2);
const opt = (k, d) => (args.includes('--' + k) ? args[args.indexOf('--' + k) + 1] : d);
const [check, force, luck] = [args.includes('--check'), args.includes('--force'), +opt('luck', 6)];
const wanted = args.filter((a, i) => !a.startsWith('--') && args[i - 1] !== '--luck');
const how = createHash('sha1').update(readFileSync(join(ROOT, 'src/gfx/bake-core.js'))).digest('hex').slice(0, 10);
const { LIGHT } = await import(LIST);
const { FORMAT, WIDTH } = await import('../src/gfx/light.js');

function png(bytes) {
  const h = Math.ceil(bytes.length / WIDTH);
  const rows = Buffer.alloc(h * (WIDTH + 1));
  for (let y = 0; y < h; y++) rows.set(bytes.subarray(y * WIDTH, (y + 1) * WIDTH), y * (WIDTH + 1) + 1);
  const press = (strategy) => deflateSync(rows, { level: 9, memLevel: 9, strategy });
  const [a, b] = [press(constants.Z_DEFAULT_STRATEGY), press(constants.Z_FILTERED)];
  const chunk = (type, data) => {
    const c = Buffer.concat([Buffer.alloc(4), Buffer.from(type), data, Buffer.alloc(4)]);
    c.writeUInt32BE(data.length, 0);
    c.writeUInt32BE(crc32(c.subarray(4, -4)), c.length - 4);
    return c;
  };
  const head = Buffer.alloc(13);
  head.writeUInt32BE(WIDTH, 0);
  head.writeUInt32BE(h, 4);
  head[8] = 8; // bits; the rest being 0 means shades of grey
  const parts = [chunk('IHDR', head), chunk('IDAT', a.length < b.length ? a : b), chunk('IEND', Buffer.alloc(0))];
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), ...parts]);
}

const { chromium } = createRequire(import.meta.url)('playwright');
mkdirSync(DIR, { recursive: true });
const s = await serve();
const b = await chromium.launch();
const list = { ...LIGHT };
let late = 0;
let bad = 0;
try {
  // one tier for each kind of finished light
  for (const tier of ['low', 'medium']) {
    const p = await b.newPage({ viewport: { width: 320, height: 180 } });
    p.on('pageerror', (e) => console.log('  page error', e.message.slice(0, 200)));
    await p.addInitScript((q) => localStorage.setItem('diapason.v1', JSON.stringify({ settings: { quality: q } })), tier);
    await p.goto(`http://127.0.0.1:${s.port}/index.html`);
    await p.waitForFunction('window.diapason?.ready===true', null, { timeout: 90000 });
    const jobs = await p.evaluate(async (wanted) => {
      const G = window.diapason;
      G.manual = G.engine.blind = true;
      G.engine.mats.gen.size = 64;
      const out = [];
      for (const [id, info] of Object.entries(G.levels)) {
        if (wanted.length ? !wanted.includes(id) : info.soon) continue;
        delete info.soon;
        // some places are several: every version of them a player can come to
        const ways = info.ways?.() || [{}];
        for (const w of ways) out.push({ id, ...w });
      }
      return out;
    }, wanted);
    for (const w of wanted) if (!jobs.some((j) => j.id === w)) (bad++, console.log(`There is no deck called ${w}`));
    for (const j of jobs) {
      const old = {};
      const t0 = Date.now();
      const r = await p.evaluate(
        async ([j, how, luck, check, force, format]) => {
          const G = window.diapason;
          const [{ work }, L, { Average, text }] = await Promise.all([
            import('/src/gfx/bake.js'), import('/src/gfx/light.js'), import('/tools/light-page.js')]);
          const save = JSON.stringify(G.save.data);
          Object.assign(G.save.data, j.save);
          const visiting = G.menus.visiting;
          G.menus.visiting = j.visiting || visiting;
          const r = {};
          const STOP = new Error('that is all that was wanted');
          globalThis.keptBakes = {
            afresh: true,
            async find(job) {
              r.name = L.lightName(j.id, G.next.part, G.engine.tier);
              const file = window.lights?.[r.name];
              const now = JSON.parse(JSON.stringify(L.gist(job)));
              // what stands in light/ under this name at the moment
              const was = await fetch(`./light/${r.name}.png`).then((x) => (x.ok ? x.arrayBuffer() : null)).then((x) => x && L.open(x)).catch(() => null);
              r.why = !was ? 'new' : was.head.v !== format ? 'another format' : L.misfit(was.head.gist, now) || (was.head.how !== how ? 'the sums have changed' : '');
              r.points = now.n.reduce((a, b) => a + b, 0);
              r.lamps = job.lights.length;
              if ((r.why || force) && !check) {
                const sum = new Average(job);
                for (let i = 0; i < luck; i++) sum.add(await work({ ...job, luck: i }));
                r.bytes = text(sum.bytes({ how, luck }));
              }
              throw STOP;
            },
            keep() {},
          };
          try {
            await G.goto(j.id, j.beat || null);
          } catch (e) {
            if (e !== STOP) r.error = String(e.stack || e).slice(0, 400);
          }
          G.next?.dispose();
          G._leave();
          G.save.data = JSON.parse(save);
          G.menus.visiting = visiting;
          return r;
        },
        [j, how, luck, check, force, FORMAT],
      );
      const sec = ((Date.now() - t0) / 1000).toFixed(0);
      if (!r.name) {
        bad++;
        console.log(`${j.id} could not be built: ${r.error || 'no reason given'}`);
        continue;
      }
      if (r.error) (bad++, console.log(`${r.name}: ${r.error}`));
      if (check) {
        if (r.why || !LIGHT[r.name]) late++;
        console.log(`${r.name}: ${r.why ? 'OUT OF DATE, ' + r.why : LIGHT[r.name] ? 'up to date' : 'NOT ON THE LIST'}`);
        continue;
      }
      if (r.bytes) {
        const f = png(Buffer.from(r.bytes, 'base64'));
        writeFileSync(join(DIR, r.name + '.png'), f);
        console.log(`${r.name}: ${r.why || 'again'}; ${r.points} points, ${r.lamps} lamps, ${Math.round(f.length / 1000)} kB, ${sec} s`);
      } else console.log(`${r.name}: up to date`);
      list[r.name] = r.name;
    }
    await p.close();
  }
} finally {
  await b.close();
  s.close();
}
if (!check) {
  for (const k of Object.keys(list)) if (!existsSync(join(DIR, list[k] + '.png'))) delete list[k];
  const used = new Set(Object.values(list));
  for (const f of readdirSync(DIR)) if (f.endsWith('.png') && !used.has(f.slice(0, -4))) unlinkSync(join(DIR, f));
  const rows = Object.keys(list).sort().map((k) => `  '${k}': '${list[k]}',`);
  const top = readFileSync(LIST, 'utf8').split('export const')[0];
  const text = `${top}export const LIGHT = {${rows.length ? '\n' + rows.join('\n') + '\n' : ''}};\n`;
  if (text !== readFileSync(LIST, 'utf8')) writeFileSync(LIST, text);
}
if (check) console.log(late ? `${late} to do: node tools/light.mjs` : 'All the light is up to date.');
process.exit(bad || (check && late) ? 1 : 0);

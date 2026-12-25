// Works out the light of every finished deck and puts it in light/, so that players do not have to (src/gfx/light.js).
//   node tools/light.mjs                  every deck players can enter, and the cast's photographs (tools/faces.mjs); what is up to
//                                         date is left alone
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
import { faces } from './faces.mjs';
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
const { FORMAT, WIDTH, misfit, open } = await import('../src/gfx/light.js');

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

/** What a finished file says it was made for, or null. */
async function head(file) {
  try {
    const { buffer, byteOffset, length } = readFileSync(join(DIR, file + '.png'));
    return (await open(buffer.slice(byteOffset, byteOffset + length))).head;
  } catch {
    return null;
  }
}
/** Why a file is no good for this deck, or ''. */
function wrong(h, gist) {
  if (!h) return 'new';
  if (h.v !== FORMAT) return 'another format';
  return misfit(h.gist, gist) || (h.how !== how ? 'the sums have changed' : '');
}

const { chromium } = createRequire(import.meta.url)('playwright');
mkdirSync(DIR, { recursive: true });
const s = await serve();
const b = await chromium.launch();
const list = { ...LIGHT };
let late = 0;
let bad = 0;
const fault = (line) => (bad++, console.log(line));
try {
  // one tier for each kind of finished light
  for (const tier of ['low', 'medium']) {
    const p = await b.newPage({ viewport: { width: 320, height: 180 } });
    p.on('pageerror', (e) => console.log('  page error', e.message.slice(0, 200)));
    await p.addInitScript((q) => localStorage.setItem('diapason.v1', JSON.stringify({ settings: { quality: q } })), tier);
    await p.goto(`http://127.0.0.1:${s.port}/index.html`);
    await p.waitForFunction('window.diapason?.ready===true', null, { timeout: 90000 });
    const ways = await p.evaluate(async (wanted) => {
      const { Lamps } = await import('/tools/light-page.js');
      window.lamps = new Lamps(window.diapason);
      return window.lamps.ways(wanted);
    }, wanted);
    for (const w of wanted) if (!ways.some((j) => j.id === w)) fault(`There is no deck called ${w}`);
    const good = {}; // the files known to be right so far, by deck
    for (const way of ways) {
      const t0 = Date.now();
      const build = () => p.evaluate((way) => window.lamps.build(way), way);
      const r = await build();
      if (r.error) {
        fault(`${way.id}${way.beat ? ` (${way.beat})` : ''} could not be built: ${r.error}`);
        continue;
      }
      const { name, gist } = r;
      // versions of a place that come out alike share a file: whichever was seen first
      const same = (good[way.id] ||= []);
      const twin = same.find((f) => !misfit(f.gist, gist))?.file;
      const why = twin ? '' : wrong(await head(name), gist);
      if (twin) {
        if (check && LIGHT[name] !== twin) (late++, console.log(`${name}: OUT OF DATE, the same as ${twin} now`));
        else console.log(`${name}: the same as ${twin}`);
        list[name] = twin;
        continue;
      }
      same.push({ file: name, gist });
      if (check) {
        if (why || LIGHT[name] !== name) late++;
        console.log(`${name}: ${why ? 'OUT OF DATE, ' + why : LIGHT[name] === name ? 'up to date' : 'NOT ON THE LIST'}`);
        continue;
      }
      list[name] = name;
      if (!why && !force) {
        console.log(`${name}: up to date`);
        continue;
      }
      const f = png(Buffer.from(await p.evaluate(([luck, note]) => window.lamps.bake(luck, note), [luck, { how, luck }]), 'base64'));
      writeFileSync(join(DIR, name + '.png'), f);
      const n = gist.n.reduce((a, b) => a + b, 0);
      const sec = Math.round((Date.now() - t0) / 1000);
      console.log(`${name}: ${why || 'again'}; ${n} points, ${r.lamps} lamps, ${Math.round(f.length / 1000)} kB, ${sec} s`);
      // once more, only to see that it comes out alike: light for a deck with dice in it would never fit
      const again = await build();
      const odd = again.error || misfit(gist, again.gist);
      if (odd) fault(`${name}: NOT ALIKE TWICE, so its light will never be used (${odd}). Is there a Math.random in what it is built of?`);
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
if (!wanted.length) late += await faces({ check });
if (check) console.log(late ? `${late} to do: node tools/light.mjs` : 'Everything is up to date.');
process.exit(bad || (check && late) ? 1 : 0);

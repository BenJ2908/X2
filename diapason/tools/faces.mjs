// Photographs everybody in the cast (src/ui/portraits.js) once, so that players' machines do not have to: src/ui/faces.jpg and
// the list that says who is where on it.
//   node tools/faces.mjs            only if somebody's looks have changed since          --force  in any case
//   node tools/faces.mjs --check    only say so; the exit code is 1 if they have
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { serve } from './serve.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const LIST = join(ROOT, 'src/ui/faces-list.js');
const COLS = 6;
/** What a face is made of. */
const SOURCES = ['actors/looks.js', 'actors/looks', 'actors/body/rig.js', 'actors/body/pose.js', 'ui/portraits.js', 'story/cast.js'];

function fingerprint() {
  const h = createHash('sha1');
  for (const s of SOURCES) {
    const f = join(ROOT, 'src', s);
    for (const g of s.endsWith('.js') ? [f] : readdirSync(f).sort().map((x) => join(f, x))) h.update(readFileSync(g));
  }
  return h.digest('hex').slice(0, 10);
}

/** Returns 1 if they are out of date and were only to be checked, else 0. */
export async function faces({ check = false, force = false } = {}) {
  const from = fingerprint();
  const was = (await import(LIST)).FROM;
  if (was === from && !force) return (console.log('faces: up to date'), 0);
  if (check) return (console.log('faces: OUT OF DATE, somebody looks different now'), 1);
  const { chromium } = createRequire(import.meta.url)('playwright');
  const s = await serve();
  const b = await chromium.launch();
  try {
    const p = await b.newPage({ viewport: { width: 480, height: 270 } });
    p.on('pageerror', (e) => console.log('  page error', e.message.slice(0, 200)));
    await p.addInitScript(() => localStorage.setItem('diapason.v1', JSON.stringify({ settings: { quality: 'high' } })));
    await p.goto(`http://127.0.0.1:${s.port}/index.html`);
    await p.waitForFunction('window.diapason?.ready===true', null, { timeout: 90000 });
    const r = await p.evaluate(async (COLS) => {
      const G = window.diapason;
      G.manual = true;
      const [{ portrait, sitters }, { FACES }] = await Promise.all([import('/src/ui/portraits.js'), import('/src/ui/faces-list.js')]);
      for (const k of Object.keys(FACES)) delete FACES[k];
      const all = new Map(sitters(G).map(([who, key]) => [key, who]));
      const n = 192;
      const c = document.createElement('canvas');
      c.width = COLS * n;
      c.height = Math.ceil(all.size / COLS) * n;
      const g = c.getContext('2d');
      let clear = 0;
      [...all.values()].forEach((who, i) => {
        // the same dice for everybody and every time: nobody is to be caught scratching their nose
        let a = 5;
        Math.random = () => (a = (Math.imul(a, 1664525) + 1013904223) >>> 0) / 4294967296;
        const f = portrait(G, who);
        const d = f.getContext('2d').getImageData(0, 0, n, n).data;
        for (let k = 3; k < d.length; k += 4) clear += d[k] < 255;
        g.drawImage(f, (i % COLS) * n, Math.floor(i / COLS) * n);
      });
      return { keys: [...all.keys()], names: [...all.values()], clear, jpg: c.toDataURL('image/jpeg', 0.9).split(',')[1] };
    }, COLS);
    if (r.clear) console.log(`  ${r.clear} points can be seen through, which a photograph cannot keep`);
    const jpg = Buffer.from(r.jpg, 'base64');
    writeFileSync(join(ROOT, 'src/ui/faces.jpg'), jpg);
    const top = readFileSync(LIST, 'utf8').split('export const')[0];
    const rows = r.keys.map((k, i) => `  '${k}': ${i}, // ${r.names[i]}`).join('\n');
    writeFileSync(LIST, `${top}export const FROM = '${from}';\nexport const COLS = ${COLS};\nexport const FACES = {\n${rows}\n};\n`);
    console.log(`faces: ${r.keys.length} taken, ${Math.round(jpg.length / 1000)} kB`);
  } finally {
    await b.close();
    s.close();
  }
  return 0;
}
if (resolve(process.argv[1]) === fileURLToPath(import.meta.url))
  process.exit(await faces({ check: process.argv.includes('--check'), force: process.argv.includes('--force') }));

// Joins the game's several hundred modules into a few dozen files for places that only take so many (a claude.ai page may hold
// 512). Nothing is shortened: the joined files are the same code with the same comments, one module after another.
// The game itself needs no build step; index.html runs straight from src/. This is only for publishing.
//   npm install --no-save rollup        once, anywhere above this folder (or give its folder with --rollup)
//   node tools/pack.mjs [--out dist]
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { LIGHT } from '../src/gfx/light-list.js';
import { LEVELS } from '../src/levels/index.js';

const ROOT = resolve(fileURLToPath(new URL('..', import.meta.url)));
const opt = (k, d) => (process.argv.includes('--' + k) ? process.argv[process.argv.indexOf('--' + k) + 1] : d);
const OUT = resolve(ROOT, opt('out', 'dist'));
if (OUT === ROOT || ROOT.startsWith(OUT + '/')) throw new Error('That would overwrite the game itself');
const { rollup } = createRequire(resolve(opt('rollup', ROOT), 'x.js'))('rollup');

/** Workers are started by address, which a joiner does not follow by itself: hand it each one as an entry of its own. */
const workers = {
  name: 'workers',
  transform(code, id) {
    const out = code.replace(/new URL\('(\.[^']+\.js)', import\.meta\.url\)/g, (_, rel) => {
      const ref = this.emitFile({ type: 'chunk', id: resolve(dirname(id), rel) });
      return `import.meta.ROLLUP_FILE_URL_${ref}`;
    });
    return out === code ? null : { code: out, map: null };
  },
};

/** Decks nobody can enter yet (`soon` in src/levels/index.js) stay at home: their files may be half written. */
const closed = Object.keys(LEVELS).filter((id) => LEVELS[id].soon);
const shut = {
  name: 'shut',
  load(id) {
    const deck = closed.find((d) => id === resolve(ROOT, `src/levels/${d}.js`));
    return deck ? `// Still being built.\nexport default { id: '${deck}' };\n` : null;
  },
};

const walk = (d) => readdirSync(d).flatMap((f) => (statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : [join(d, f)]));

const bundle = await rollup({
  input: { main: resolve(ROOT, 'src/main.js') },
  external: ['three'],
  plugins: [shut, workers],
  treeshake: 'safest',
  onwarn(w, say) {
    if (w.code !== 'CIRCULAR_DEPENDENCY') say(w);
  },
});
rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });
const { output } = await bundle.write({
  dir: OUT,
  format: 'es',
  entryFileNames: 'src/[name].js',
  chunkFileNames: 'src/[name].js',
  generatedCode: 'es2015',
  // named after the folder they come from, which says more than "index2"
  minifyInternalExports: false,
});
await bundle.close();

// everything that is not a module goes along as it is, in the same place
for (const f of walk(join(ROOT, 'src')).filter((f) => !f.endsWith('.js'))) cpSync(f, join(OUT, relative(ROOT, f)));
for (const f of ['style.css', 'fonts', 'vendor', 'light']) cpSync(join(ROOT, f), join(OUT, f), { recursive: true });
// the light worked out in advance (tools/light.mjs), for the decks that are open
const lit = Object.values(LIGHT).filter((f) => !closed.some((id) => f.split('-')[0] === id) && existsSync(join(ROOT, 'light', `${f}.png`)));
for (const f of lit) cpSync(join(ROOT, 'light', `${f}.png`), join(OUT, 'light', `${f}.png`));

// the list of files to fetch before the title: main, what the poster asks for, and all they import
const chunk = new Map(output.filter((o) => o.type === 'chunk').map((o) => [o.fileName, o]));
const main = output.find((o) => o.type === 'chunk' && o.isEntry && o.name === 'main');
const first = new Set();
const add = (f) => {
  if (first.has(f) || !chunk.has(f)) return;
  first.add(f);
  chunk.get(f).imports.forEach(add);
};
add(main.fileName);
main.dynamicImports.forEach(add);
const page = readFileSync(join(ROOT, 'index.html'), 'utf8');
const block = ['./vendor/three.module.min.js', ...[...first].map((f) => './' + f)].map((f) => `    <link rel="modulepreload" href="${f}" />`);
const [a, z] = [page.indexOf('<!-- preload:'), page.indexOf('<!-- /preload -->')];
if (a < 0 || z < 0) throw new Error('index.html has no preload block');
writeFileSync(join(OUT, 'index.html'), page.slice(0, a) + '<!-- preload: written by tools/pack.mjs -->\n' + block.join('\n') + '\n    ' + page.slice(z));

const files = walk(OUT);
const mb = (list) => (list.reduce((n, f) => n + statSync(f).size, 0) / 1e6).toFixed(2);
console.log(`${files.length} files, ${mb(files)} MB in ${relative(ROOT, OUT) || OUT}`);
if (closed.length) console.log(`left out because still being built: ${closed.join(', ')}`);
console.log(`light worked out in advance: ${lit.join(', ') || 'none'}`);
console.log(`${first.size + 1} of them before the title, ${mb([...first].map((f) => join(OUT, f)))} MB`);
if (process.argv.includes('--list'))
  for (const o of [...chunk.values()].sort((x, y) => y.code.length - x.code.length))
    console.log(String(Math.round(o.code.length / 1000)).padStart(6), 'kB', o.fileName, Object.keys(o.modules).length, 'modules', first.has(o.fileName) ? '(before the title)' : '');
if (!existsSync(join(OUT, 'index.html'))) process.exit(1);

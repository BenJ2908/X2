// Writes the list of files the title screen needs into index.html, so a browser asks for all of them at once instead of
// finding them one import at a time (the game is a few hundred small modules, up to a dozen imports deep).
//   node tools/preload.mjs           rewrites the block between the two "preload" comments in index.html
//   node tools/preload.mjs --check   only says whether the list is up to date
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(fileURLToPath(new URL('..', import.meta.url)));
const PAGE = resolve(ROOT, 'index.html');
const START = '<!-- preload: written by tools/preload.mjs -->';
const END = '<!-- /preload -->';
const STATIC = /(?:^|[;\n}])\s*(?:import|export)\s[^'"`;]*?from\s*['"]([^'"]+)['"]|(?:^|[;\n}])\s*import\s*['"]([^'"]+)['"]/g;
const LATER = /import\(\s*['"]([^'"]+)['"]\s*\)/g;

const code = (f) => readFileSync(f, 'utf8').replace(/^\s*(\/\/|\*|\/\*).*$/gm, '');

/** Every file reached from the entries by plain imports, nearest first, with how many imports deep each one is. */
export function graph(entries) {
  const deep = new Map();
  let row = entries.map((e) => resolve(ROOT, e));
  for (let n = 0; row.length; n++) {
    const next = [];
    for (const f of row) {
      if (deep.has(f) || !existsSync(f)) continue;
      deep.set(f, n);
      for (const m of code(f).matchAll(STATIC)) {
        const s = m[1] || m[2];
        next.push(s === 'three' ? resolve(ROOT, 'vendor/three.module.min.js') : s.startsWith('.') ? resolve(dirname(f), s) : f);
      }
    }
    row = next;
  }
  return deep;
}

/** What src/main.js fetches before the title screen: its own imports and the ones it asks for while the poster is up. */
export function firstFiles() {
  const main = resolve(ROOT, 'src/main.js');
  const asked = [...code(main).matchAll(LATER)].map((m) => m[1]).filter((s) => s.startsWith('.'));
  return graph(['vendor/three.module.min.js', 'src/main.js', ...asked.map((s) => resolve(dirname(main), s))]);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const files = firstFiles();
  const rel = [...files.keys()].map((f) => relative(ROOT, f));
  const size = [...files.keys()].reduce((n, f) => n + readFileSync(f).length, 0);
  const block = [START, ...rel.map((f) => `    <link rel="modulepreload" href="./${f}" />`), `    ${END}`].join('\n');
  const page = readFileSync(PAGE, 'utf8');
  const at = page.indexOf(START);
  const old = at < 0 ? '' : page.slice(at, page.indexOf(END) + END.length);
  console.log(`${rel.length} files before the title, ${(size / 1e6).toFixed(2)} MB, ${Math.max(...files.values()) + 1} imports deep`);
  if (process.argv.includes('--check')) {
    const ok = old === block;
    console.log(ok ? 'index.html is up to date' : 'index.html is out of date: run node tools/preload.mjs');
    process.exit(ok ? 0 : 1);
  }
  const next = old ? page.replace(old, () => block) : page.replace(/(\n\s*)<\/head>/, (m, gap) => `${gap}  ${block}${m}`);
  if (next === page && !old) throw new Error('no </head> in index.html');
  writeFileSync(PAGE, next);
  console.log(old === block ? 'nothing to change' : 'index.html written');
}

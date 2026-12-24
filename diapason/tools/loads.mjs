// Which file stops the game from loading? Walks the import graph and names missing files, missing exports and syntax errors.
//   node tools/loads.mjs [entry.js ...]      (default: the whole game, every level and every mode)
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, relative, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(fileURLToPath(new URL('..', import.meta.url)));
const IMPORT = /(?:import|export)\s[^'"`;]*?from\s*['"](\.[^'"]+)['"]|import\s*['"](\.[^'"]+)['"]|import\(\s*['"](\.[^'"]+)['"]\s*\)/g;
const NAMES = /import\s+(?:([\w$]+)\s*,?\s*)?(?:\{([^}]*)\})?\s*from\s*['"](\.[^'"]+)['"]/g;

/** The names a module exports; '*' when it passes on somebody else's. */
function exportsOf(s) {
  const x = new Set();
  for (const m of s.matchAll(/export\s+(?:async\s+)?(?:const|let|var|function\*?|class)\s+([\w$]+)/g)) x.add(m[1]);
  for (const m of s.matchAll(/export\s+(?:const|let|var)\s+[^;]*?;/g)) for (const n of m[0].matchAll(/([\w$]+)\s*=(?!=)/g)) x.add(n[1]);
  for (const m of s.matchAll(/export\s+(?:const|let|var)\s+\{([^}]*)\}/g)) for (const p of m[1].split(',')) x.add(p.split(':').pop().trim());
  for (const m of s.matchAll(/export\s*\{([^}]*)\}/g))
    for (const p of m[1].split(',')) {
      const n = p.trim().split(/\s+as\s+/).pop();
      if (n) x.add(n.trim());
    }
  if (/export\s+default/.test(s)) x.add('default');
  if (/export\s*\*/.test(s)) x.add('*');
  return x;
}

export function check(entries) {
  const seen = new Map();
  const bad = [];
  const name = (f) => relative(ROOT, f);
  const visit = (f, from) => {
    if (seen.has(f)) return;
    if (!existsSync(f)) return bad.push(`${name(from)} imports ${name(f)}, which does not exist`);
    const s = readFileSync(f, 'utf8');
    seen.set(f, { s, x: exportsOf(s) });
    const code = s.replace(/^\s*(\/\/|\*).*$/gm, '');
    for (const m of code.matchAll(IMPORT)) visit(resolve(dirname(f), m[1] || m[2] || m[3]), f);
  };
  for (const e of entries) visit(resolve(ROOT, e), ROOT);
  for (const [f, { s }] of seen)
    for (const [, def, list, from] of s.matchAll(NAMES)) {
      const t = seen.get(resolve(dirname(f), from));
      if (!t || t.x.has('*')) continue;
      if (def && !t.x.has('default')) bad.push(`${name(f)}: ${from} has no default export`);
      for (const p of (list || '').split(',')) {
        const n = p.trim().split(/\s+as\s+/)[0].trim();
        if (n && !n.startsWith('//') && !t.x.has(n)) bad.push(`${name(f)}: ${from} does not export ${n}`);
      }
    }
  for (const [f, { s }] of seen) {
    const r = spawnSync('node', ['--input-type=module', '--check'], { input: s, encoding: 'utf8' });
    if (r.status) bad.push(`${name(f)}: ${r.stderr.split('\n').slice(0, 5).join(' | ')}`);
  }
  return { count: seen.size, bad };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const own = process.argv.slice(2);
  const all = ['src/main.js', ...['levels', 'modes'].flatMap((d) => readdirSync(resolve(ROOT, 'src', d)).filter((f) => f.endsWith('.js')).map((f) => `src/${d}/${f}`))];
  const { count, bad } = check(own.length ? own : all);
  console.log(`${count} files`, bad.length ? `\n${bad.join('\n')}` : 'all load');
  process.exitCode = bad.length ? 1 : 0;
}

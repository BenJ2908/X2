// The longest things the game really says, read from the source, for the tools that check whether they fit.
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

const SRC = fileURLToPath(new URL('../src/', import.meta.url));

/** Every script under a folder of src. */
function* scripts(dir) {
  for (const e of readdirSync(join(SRC, dir), { withFileTypes: true })) {
    if (e.isDirectory()) yield* scripts(join(dir, e.name));
    else if (e.name.endsWith('.js')) yield join(SRC, dir, e.name);
  }
}
const longest = (list, size = (x) => x.length) => list.reduce((a, b) => (a && size(a) >= size(b) ? a : b), null);

/** Spoken lines are [who, text]; a question is { prompt, options: [{ id, text }] }. Both can lie anywhere in a lines file. */
function sift(v, lines, asks) {
  if (!v || typeof v !== 'object') return;
  if (Array.isArray(v) && typeof v[0] === 'string' && typeof v[1] === 'string' && !v[0].includes(' ')) lines.push(v);
  if (Array.isArray(v.options)) asks.push(v);
  for (const x of Object.values(v)) sift(x, lines, asks);
}

export async function realTexts() {
  const lines = [];
  const asks = [];
  for (const f of scripts('story/lines')) sift((await import(f)).default, lines, asks);
  const code = ['levels', 'modes', 'world', 'actors'].flatMap((d) => [...scripts(d)].map((f) => readFileSync(f, 'utf8'))).join('\n');
  const STR = String.raw`'((?:[^'\\\n]|\\.)*)'`;
  const said = (before) => longest([...code.matchAll(new RegExp(before + STR, 'g'))].map((m) => m[1].replace(/\\(.)/g, '$1')));
  // the Simulator's trolley makes its answers from two strings each
  const goods = [...code.matchAll(new RegExp(`name: ${STR},\\s*line: ${STR}`, 'g'))].map((m) => `${m[1]}. ${m[2]}`);
  const three = goods.sort((a, b) => b.length - a.length).slice(0, 3);
  asks.push({ prompt: 'One of these. To borrow.', options: three.map((text, i) => ({ id: String(i), text })) });
  return {
    line: longest(lines, (l) => l[1].length),
    ask: longest(asks, (a) => a.options.reduce((n, o) => n + Math.ceil((o.text || '').length / 40) * 40, 0)),
    duty: said(String.raw`\bobjective\(\s*`),
    note: said(String.raw`\bnote: `),
    notice: said(String.raw`\bhint(?:\?\.)?\(\s*`),
    hint: said(String.raw`(?:\bprompt\(\s*|\blabel: )`),
    toast: said(String.raw`\btoast\(\s*`),
  };
}

// alone, it shows what it found
if (process.argv[1] === fileURLToPath(import.meta.url)) console.log(JSON.stringify(await realTexts(), null, 1));

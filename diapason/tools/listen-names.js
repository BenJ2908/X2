// Which sounds does the game ask for that nobody has made? Reads the source, so it finds them before a player does.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SFX, stand } from '../src/audio/sfx.js';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const WORD = /'([a-z][a-z0-9_]*)'/g;
// the ways people ask: G.audio.play('x'), this.sound(a ? 'x' : 'y'), S.sound('x'), [0.2, 'snd', 'x'], { sound: 'x' }, audio.need(['x', 'y'])
const ASKS = [
  /(?:audio|\bA)\??\.(?:play|at|loop)\??\.?\(([^)\n]{0,120})/g,
  /(?:\.|\b)(?:sound|sfx|snd|_sound|_snd)\??\.?\(([^)\n]{0,120})/g,
  /'snd', ('[a-z_]+')/g,
  /\b(?:sound|downSound|openSound|sfx): ([^,}\n]{0,80})/g,
  /\.need\??\.?\(\[([^\]]{0,900})\]/g,
  /('(?:step|impact|shot|ready|reload|breach)_[a-z_]+')/g, // wherever it is written down, nobody uses these words for anything else
];

function* files(dir) {
  for (const f of readdirSync(dir)) {
    const p = join(dir, f);
    if (statSync(p).isDirectory()) {
      if (!/^(audio|vendor|node_modules)$/.test(f)) yield* files(p);
    } else if (/\.js$/.test(f) && !/^(listen|score)/.test(f)) yield p;
  }
}

/** { missing: Map(name -> places), second: Map(name -> what it plays), used: Set } */
export function names() {
  const missing = new Map();
  const second = new Map();
  const used = new Set();
  for (const dir of ['src', 'tools'])
    for (const f of files(join(ROOT, dir))) {
      const text = readFileSync(f, 'utf8').replace(/^\s*(\/\/|\*).*$/gm, '');
      for (const rx of ASKS)
        for (const m of text.matchAll(rx)) {
          const loop = /\.loop\??\.?\($/.test(m[0].slice(0, m[0].indexOf('(') + 1));
          const all = [...plain(m[1], loop, rx === ASKS[4]).matchAll(WORD)].map((x) => x[1]);
          for (const n of all) {
            if (SFX[n] || SFX['shot_' + n])
              used.add(n); // a gun says only which family it belongs to
            else {
              const [like, known] = stand(n);
              if (known) second.set(n, like);
              else push(missing, n, `${relative(ROOT, f)}:${text.slice(0, m.index).split('\n').length}`);
            }
          }
        }
    }
  return { missing, second, used };
}
/** Only the part that can be a name: not the options, not the id of a loop, not what a condition compares with. */
function plain(s, loop, list) {
  const args = s.replace(/[=!]==?\s*'[^']*'/g, '').split(',');
  const t = list ? s : args[loop ? 1 : 0] || '';
  return /`|'\s*\+/.test(t) ? '' : t; // names put together on the spot cannot be read
}
const push = (map, k, v) => (map.get(k) || map.set(k, []).get(k)).push(v);

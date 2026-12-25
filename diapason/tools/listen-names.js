// Which sounds does the game ask for that nobody has made? Reads the source, so it finds them before a player does.
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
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
/** Every file that comes along when this one is loaded, itself included. */
function reach(file, seen = new Set()) {
  if (seen.has(file) || !existsSync(file)) return seen;
  seen.add(file);
  const text = readFileSync(file, 'utf8');
  for (const m of text.matchAll(/(?:^|\n)\s*(?:import|export)\b[^'"\n;]*(?:\{[^}]*\}[^'"\n;]*)?['"](\.[^'"]+)['"]/g))
    reach(join(dirname(file), m[1]), seen);
  return seen;
}
const QUOTED = /['"`]([a-z][a-z0-9_]*)['"`]/g;
/** Sounds with somebody's name in them: only where that somebody turns up. The rest of the staff can be anywhere. */
const KINDS = {
  verger: /verger/,
  officer: /officer|baton/,
  timpanist: /mortar|timpanist/,
  metronome: /metronome/,
  tick: /(^|_)tick_|ready_tick/,
  damper: /damper/,
  muffler: /muffler|stamp_wind|^stomp$/,
  stopper: /stopper/,
  grand: /grand/,
  rest: /^rest_|^seal_break/,
  shutter: /^(shot|reload)_shutter|^pump$|^shell_in$/,
  bell: /^(shot|reload)_bell/,
  reed: /^(shot|reload)_reed/,
  chorus: /^(shot|reload)_chorus|^charge$/,
};
const kindOf = (n) => Object.keys(KINDS).find((k) => KINDS[k].test(n));
/** Names that are put together on the spot, from a kind of floor or the family of a gun. */
const FAMILY = /^(step|impact)_|^(shot|reload|ready)_(carbine|hush)/;
const SHOP = 'src/audio/needs.js';

/** Any word in quotes that is the name of a sound. A few are only words, which costs a sound nobody plays; none is forgotten. */
function mentions(files) {
  const names = new Set();
  const words = new Set();
  const modes = new Set();
  let open = false; // a desk that is chosen on the spot: any of those it speaks of
  for (const f of files) {
    if (/\/(audio|vendor)\/|index\.js$/.test(f)) continue;
    const text = readFileSync(f, 'utf8').replace(/^\s*(\/\/|\*).*$/gm, '');
    for (const m of text.matchAll(QUOTED)) (words.add(m[1]), SFX[m[1]] && names.add(m[1]));
    for (const m of text.matchAll(/\.mode\((?:'([a-z]+)')?/g)) m[1] ? modes.add(m[1]) : (open = true);
  }
  return { names, words, modes: open ? words : modes };
}
/** { all: what the game itself can play, w1: what else this level can, with the desks and the people in it, … } */
export async function needs() {
  const src = (p) => join(ROOT, 'src', p);
  const { LEVELS, MODES } = await import('../src/levels/index.js');
  const common = new Set();
  for (const f of ['game.js', 'ui/menus.js', 'ui/keys.js', 'ui/titlescene.js']) reach(src(f), common);
  const mine = mentions(common).names;
  for (const n in SFX) if (FAMILY.test(n)) mine.add(n);
  const out = { all: [...mine].filter((n) => !kindOf(n)) };
  const inside = (path) => mentions([...reach(src(path))].filter((f) => !common.has(f)));
  const mode = {};
  for (const m in MODES) mode[m] = inside(`modes/${m}.js`).names;
  for (const id in LEVELS) {
    const { names, words, modes } = inside(`levels/${id}.js`);
    for (const m in MODES) if (modes.has(m)) for (const n of mode[m]) names.add(n);
    for (const g of LEVELS[id].issue || []) words.add(g);
    for (const n in SFX) if (words.has(kindOf(n))) names.add(n);
    out[id] = [...names].filter((n) => !out.all.includes(n));
  }
  return out;
}
const lines = (names) => {
  const out = [''];
  for (const n of names.sort()) {
    if (out.at(-1).length + n.length > 134) out.push('');
    out[out.length - 1] += (out.at(-1) ? ' ' : '') + n;
  }
  return out.map((l) => '    ' + l).join('\n');
};
/** Writes src/audio/needs.js, or with look = true only says whether it is still right. */
export async function writeNeeds(look = false) {
  const list = await needs();
  const text = `// Which sounds each place can ask for, read from the source by \`node tools/listen.mjs --needs\`. Do not edit: run it again.
// Only these are made ahead of time. A name that is missing here still plays, a little late the first time.
export const NEEDS = {
${Object.keys(list)
  .map((k) => `  ${k}: \`\n${lines(list[k])}\`,`)
  .join('\n')}
};
`;
  const at = join(ROOT, SHOP);
  const same = existsSync(at) && readFileSync(at, 'utf8') === text;
  if (!same && !look) writeFileSync(at, text);
  return { same, list };
}
/** Only the part that can be a name: not the options, not the id of a loop, not what a condition compares with. */
function plain(s, loop, list) {
  const args = s.replace(/[=!]==?\s*'[^']*'/g, '').split(',');
  const t = list ? s : args[loop ? 1 : 0] || '';
  return /`|'\s*\+/.test(t) ? '' : t; // names put together on the spot cannot be read
}
const push = (map, k, v) => (map.get(k) || map.set(k, []).get(k)).push(v);

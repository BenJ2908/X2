// Plays the real game with no browser at all: its rules, its people, its levels and the test pilot, but nobody draws anything.
// A whole Watch takes half a minute and no turn in the line. Use it for everything that needs no picture:
//   node tools/dry.mjs --level w1 [--beat id] [--sec 600] [--mortal] [--aim 0.5] [--die 3] [--pick 0|1|id,id] [--until beat]
//                      [--path loyal] [--chapter 5] [--job name] [--tour] [--roam] [--listen] [--mod ../../tools/arena.js]
//   --eval js       run before starting (G, bot in scope)      --run file.js   instead of the pilot: your own script, see scene() below
//   --seed 7        chance, the same every time. Every run says which seed it had, so that a rare fault can be had again
//   --seeds 6       six runs after another with different chances: a line for each
//   --quiet         only the last line
//   --campaign      the whole story in one sitting, from the first tram to the credits: [--road dissent|loyal] [--ending strike|mute|turn]
//                   [--from w5] [--cards 8 (tone cards already found)] [--each 900 (most seconds in one place)] [--mortal] [--kit (what they carry at every checkpoint)]
//   --step 0.0069   seconds in one tick (1/30): 0.0069 is a screen of 144 pictures a second, 0.05 the coarsest the game ever takes
// The words mean what they mean for tools/play.mjs. What it cannot tell you: how anything looks or sounds, whether shaders work,
// how fast it is on a graphics card, and whatever depends on real elements on a real page (menus, touch).
import { register } from 'node:module';
import { readFileSync } from 'node:fs';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { spawnSync } from 'node:child_process';
import { turn } from './turns.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const a = process.argv.slice(2);
const get = (k, d) => (a.includes('--' + k) ? a[a.indexOf('--' + k) + 1] : d);
const has = (k) => a.includes('--' + k);
const AsyncFunction = Object.getPrototypeOf(async function () {}).constructor;
const STEP = +get('step', 1 / 30);

if (has('seeds')) {
  const rest = a.filter((x, i) => x !== '--seeds' && a[i - 1] !== '--seeds' && x !== '--quiet');
  let bad = 0;
  for (let s = 1; s <= +get('seeds'); s++) {
    const r = spawnSync(process.execPath, ['--no-warnings', fileURLToPath(import.meta.url), ...rest, '--quiet', '--seed', String(s)], { encoding: 'utf8' });
    if (r.status) bad++;
    console.log((r.stdout + r.stderr).trim().split('\n').slice(-(r.status ? 6 : 1)).join('\n'));
  }
  process.exit(bad ? 1 : 0);
}
await turn('dry', 3);

// ---- chance that can be had again -----------------------------------------------------------------------------
const seed = +get('seed', 1 + Math.floor(Math.random() * 99999));
let r = (seed * 2654435761) >>> 0;
Math.random = () => {
  r = (r + 0x6d2b79f5) | 0;
  let t = Math.imul(r ^ (r >>> 15), 1 | r);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

// ---- the page and its files -----------------------------------------------------------------------------------
register(
  'data:text/javascript,' +
    encodeURIComponent(`export async function resolve(s, c, next) {
  if (s === 'three') return { url: ${JSON.stringify(pathToFileURL(join(ROOT, 'tools/dry/three.mjs')).href)}, format: 'module', shortCircuit: true };
  const r = await next(s, c);
  if (r.url.startsWith(${JSON.stringify(pathToFileURL(ROOT).href)}) && r.url.endsWith('.js')) r.format = 'module';
  return r;
}`),
);
await import('./dry/page.mjs');
const SHELF = join(tmpdir(), 'diapason-kept'); // the same shelf as tools/serve.mjs
globalThis.fetch = async (url, o = {}) => {
  const p = decodeURIComponent(new URL(url, 'http://dry.run/').pathname);
  const kept = /^\/kept\/([0-9a-f]{40})$/.exec(p);
  if (kept && o.method === 'PUT') {
    await mkdir(SHELF, { recursive: true });
    await writeFile(`${join(SHELF, kept[1])}.${process.pid}`, o.body);
    await rename(`${join(SHELF, kept[1])}.${process.pid}`, join(SHELF, kept[1]));
    return new Response(null, { status: 204 });
  }
  const data = await readFile(kept ? join(SHELF, kept[1]) : join(ROOT, p)).catch(() => null);
  if (!data) return new Response(null, { status: kept ? 204 : 404 });
  return new Response(data, { headers: { 'content-type': p.endsWith('.js') ? 'text/javascript' : 'application/octet-stream' } });
};

// ---- what goes wrong ----------------------------------------------------------------------------------------
let errors = 0;
const short = (x, n) => String(x?.stack || x).slice(0, n);
const say = console.log;
const fault = (...x) => (errors++, say('ERROR', ...x.map((v) => short(v, 900))));
console.error = fault;
console.warn = (...x) => /THREE|KHR_/.test(String(x[0])) || say('WARNING', ...x.map((v) => short(v, 400)));
process.on('unhandledRejection', fault);
process.on('uncaughtException', (e) => {
  fault(e);
  process.exit(1);
});

// ---- the game --------------------------------------------------------------------------------------------------
localStorage.setItem('diapason.v1', JSON.stringify({ settings: { quality: get('tier', 'low') } }));
const { Game } = await import('../src/game.js');
const G = (window.diapason = new Game(document.createElement('canvas'), document.createElement('div')));
for (const n of ['loading', 'progress', 'show', '_add', 'hide', 'close', 'toast']) if (typeof G.menus[n] === 'function') G.menus[n] = () => {};
G.menus.slip = () => new Promise(() => {}); // the pay slip stays on the table: the run is over
await import('./bot.js');
const { feet } = await import('./dry/feet.mjs');
const walk = feet(G);
G.manual = true;
G.engine.adaptive = false;
G.engine.blind = true;
G.engine.mats.gen.size = 64;
const picks = get('pick', '0').split(',');
let k = 0;
const pick = (list) => {
  const w = picks[Math.min(k++, picks.length - 1)];
  const i = list.findIndex((x) => x.id === w);
  return i >= 0 ? i : Math.min(+w || 0, list.length - 1);
};
const bot = (window.bot = new window.Bot(G, { god: !has('mortal'), pick, die: +get('die', 0), roam: has('roam'), hurry: !has('listen'), ...(has('aim') && { aim: +get('aim') }) }));
if (has('path')) G.save.data.path = get('path');
if (has('chapter')) G.save.data.unlocked = 1 + (G.save.data.chapter = +get('chapter'));
if (has('eval')) await new AsyncFunction('G', 'bot', get('eval'))(G, bot);
if (has('campaign')) await campaign();
const lvl = get('level', has('mod') ? 'dev' : 'w1');
if (has('mod')) {
  const { LEVELS } = await import('../src/levels/index.js');
  LEVELS[lvl] = { title: lvl, sub: 'dev', load: () => import(new URL(get('mod'), new URL('../src/levels/', import.meta.url)).href) };
}
let done = false;
let paid = false;
const beats = [];
G.events.on('beat', (id) => (beats.push(`${id} ${G.time.toFixed(0)}`), id === get('until') && (done = true)));
G.events.on('state', (e) => e.now === 'slip' && (done = paid = true));
G.events.on('script-error', (e) => (fault('SCRIPT', e), (done = true)));
let t0 = performance.now();
await (has('tour') ? G.tour(lvl) : has('job') ? G.sideJob(lvl, get('job')) : G.goto(lvl, get('beat', null)));
if (!has('quiet')) say(`loaded in ${((performance.now() - t0) / 1000).toFixed(1)} s, light ${Math.round(G.level.bakeMs)} ms, ${JSON.stringify(G.level.stats)}, nav ${G.level.nav?.nodes.length}`);
t0 = performance.now();
if (has('run')) await scene(readFileSync(get('run'), 'utf8'));
else {
  const sec = +get('sec', has('tour') ? 60 : 900);
  while (G.time < sec && !done) await G.sim(5, STEP, (dt) => done || (walk.step(dt), bot.step(dt)));
  if (!has('quiet')) say(bot.log.join('\n'));
}
const leaks = bot.r ? [...bot.r.leaks].map(([q, n]) => `${q} (x${n})`) : [];
if (G.audio.missing?.size) say('SOUNDS NOBODY HAS MADE', [...G.audio.missing].join(' '));
if (bot.r) say(leaks.length ? `LEAKS\n  ${leaks.join('\n  ')}` : 'NO LEAKS');
const held = walk.tell();
if (held.length) say(`HELD BACK\n  ${held.join('\n  ')}`);
const ok = has('tour') || has('run') || paid || (has('until') && beats.at(-1)?.startsWith(get('until')));
say(
  `${ok ? 'FINISHED' : 'NOT FINISHED'} ${lvl} seed ${seed}: ${G.time.toFixed(0)} s of play in ${((performance.now() - t0) / 1000).toFixed(0)} s | ${beats.join(', ')} | ` +
    `${G.state}${ok ? '' : `, wants "${G.script?.goal?.text}", stands at ${bot.where()}`}, hp ${Math.round(G.player.hp)}, knocked out ${G.save.data.stats?.deaths ?? 0} times, errors ${errors}`,
);
process.exit(ok && !errors && !leaks.length ? 0 : 1);

/** From one place to the next, as a person would, with everything they carry and remember. */
async function campaign() {
  const { reckon } = await import('../src/ui/menu/slip.js');
  const d = () => G.save.data;
  const watches = Object.keys(G.levels).filter((id) => G.levels[id].watch);
  const [road, ending] = [get('road', 'dissent'), get('ending', 'mute')];
  const wants = [road, ending, 'go', 'next', 'work']; // answers that mean something are given on purpose; the rest take the first
  bot.o.pick = (list) => Math.max(0, list.findIndex((x) => wants.includes(x.id)));
  let at = null;
  let trail = [];
  let faults = 0;
  const leave = (how) => {
    if (at) say(`${how}${at.id} ${(G.time - at.t).toFixed(0)} s of play, ${(d().stats.deaths || 0) - at.deaths} knock-outs. ${trail.join(' ')}`);
    at = null;
    trail = [];
  };
  G.events.on('beat', (id) => {
    const here = G.level?.id;
    if (at?.id !== here) (leave(''), (at = { id: here, t: G.time, deaths: d().stats.deaths || 0 }));
    trail.push(`${id}@${(G.time - at.t).toFixed(0)}`);
    if (here === 'w6' && id === 'cell') d().path = road; // the two answers in there are two things in the room: this says which one to go to
    if (has('kit')) say(`   ${here} ${id}: hp ${Math.round(G.player.hp)} vest ${Math.round(G.player.shield)}, ${JSON.stringify(G.weapons.snapshot())}`);
  });
  G.menus.slip = async (o) => {
    const pay = reckon(G, o);
    if (!o.ending) d().scrip += pay.total;
    leave('');
    return o.ending || o.credits ? 'title' : 'next';
  };
  if (has('from')) {
    const n = watches.indexOf(get('from'));
    Object.assign(d(), { chapter: n, unlocked: n + 1, path: n > 5 ? road : null, difficulty: 1 });
  }
  const t0 = performance.now();
  const go = has('from') ? G.goto(get('from')) : G.newGame(1);
  for (const id of watches.slice(0, +get('cards', 0))) if (!d().tones.includes(id)) d().tones.push(id); // a new game has none
  go.catch((e) => fault(e));
  let stuck = false;
  for (let quiet = 0; G.state !== 'title' && !stuck && quiet < 600; ) {
    if (G.state === 'loading') {
      quiet++;
      await new Promise((ok) => setTimeout(ok, 50));
      continue;
    }
    quiet = 0;
    await G.sim(5, 1 / 30, (dt) => G.state === 'title' || G.state === 'loading' || (walk.step(dt), bot.step(dt)));
    stuck = !!at && G.time - at.t > +get('each', 900);
    if (errors > faults) (say(`  (in ${G.level?.id} ${G.script?.beat})`), (faults = errors));
  }
  if (stuck) (say(`STUCK in ${at.id} "${G.script?.beat}", asked to "${G.script?.goal?.text}", at ${bot.where()}`), leave('STUCK '));
  const held = walk.tell();
  if (held.length) say(`HELD BACK\n  ${held.join('\n  ')}`);
  const s = d();
  const end = G.state === 'title';
  if (end) say(`THE END: ${s.ending}, rank ${s.rank}, ${s.scrip} scrip, ${s.tones.length} tone cards, ${Math.round(s.stats.time / 60)} minutes, ${s.stats.deaths} knock-outs`);
  if (end && s.ending !== ending) fault(`wanted the ending "${ending}", got "${s.ending}"`);
  say(`${end ? 'FINISHED' : 'NOT FINISHED'} the ${road} road, seed ${seed}, in ${((performance.now() - t0) / 1000).toFixed(0)} s, errors ${errors}`);
  process.exit(end && !errors ? 0 : 1);
}

/**
 * --run: a file of plain statements, run in the level once it has started. In scope: G, L (level), S (script), P (player), bot, and T:
 *   T.play(sec, stop?)  let the pilot play until stop() is true     T.sim(sec, each?)  let time pass with nobody at the controls
 *   T.tp(x, y, z, yaw)  put the player somewhere                    T.look({x,y,z})    turn their head to it
 *   T.hold('use', sec)  hold a control                              T.label()          what they could use from here
 *   T.log(...)          with the time in front
 */
async function scene(code) {
  const T = {
    log: (...x) => say(`[${G.time.toFixed(1)}]`, ...x),
    sim: (sec, each) => G.sim(sec, STEP, each),
    async play(sec, stop = () => false) {
      const t = G.time;
      await G.sim(sec, STEP, (dt) => stop() || (bot.step(dt), false));
      return G.time - t;
    },
    tp: (x, y, z, yaw = 0, pitch = 0) => (G.player.spawn({ x, y, z, yaw }), (G.player.pitch = pitch)),
    look(p) {
      const e = G.player.eye;
      G.player.yaw = Math.atan2(e.x - p.x, e.z - p.z);
      G.player.pitch = Math.atan2(p.y - e.y, Math.hypot(p.x - e.x, p.z - e.z));
    },
    async hold(act, sec) {
      await G.sim(sec, STEP, () => void G.input.press(act, true, 'bot'));
      G.input.press(act, false, 'bot');
      await G.sim(Math.max(0.1, STEP * 3), STEP);
    },
    label: () => {
      const f = G.player.focus;
      return f ? (typeof f.label === 'function' ? f.label() : f.label) : null;
    },
  };
  await new AsyncFunction('T', 'G', 'L', 'S', 'P', 'bot', code)(T, G, G.level, G.script, G.player, bot);
}

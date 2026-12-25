// Things to listen to that are more than one sound: a voice, a room, a fight. They run the real mixer on an
// OfflineAudioContext that is stopped sixty times a second so that the game can have its turn.
import { Audio } from '../src/audio/audio.js';
import { BEDS } from '../src/audio/beds.js';
import { renderTake } from '../src/audio/bank.js';
import { impulse } from '../src/audio/space.js';
import { plan } from '../src/audio/voice.js';
import { Emitter, makeRng } from '../src/core/util.js';

const SR = 44100;
const FPS = 60;

/** A game with nothing in it but a pair of ears. */
function stub(cell = {}) {
  const box = [-40, -2, -40, 40, 12, 40];
  const c = { name: 'here', box, reverb: 'room', _p: 1, ambience: null, ...cell };
  return {
    state: 'play',
    speed: 1,
    events: new Emitter(),
    engine: { camera: { position: { x: 0, y: 1.6, z: 0 }, quaternion: { x: 0, y: 0, z: 0, w: 1 } } },
    level: { time: 0, alert: 'green', def: {}, cells: new Map([['here', c]]), cellAt: () => c, phys: { sees: () => true } },
  };
}
async function takes(bank, names) {
  for (const n of names) {
    const e = bank.entry(n);
    if (!e) throw new Error(`no sound "${n}"`);
    for (let i = 0; i < (e.def.n || 1); i++) if (!e.takes[i]) await bank._render(e, i);
  }
}
/** Run `each(t, A, G)` sixty times a second for `sec` seconds and return what came out of the loudspeakers. */
async function run(sec, G, each, prepare = () => {}, watch = null) {
  const ctx = new OfflineAudioContext(2, Math.ceil(sec * SR), SR);
  const A = new Audio(G);
  G.audio = A;
  A.unlock(ctx);
  await A.mix_.fitted;
  for (const c of G.level.cells.values()) if (c.reverb !== 'echo') A.mix_.space.force(c.reverb);
  await prepare(A);
  const step = 1 / FPS;
  for (let i = 1; i < sec * FPS - 1; i++)
    ctx.suspend(i * step).then(async () => {
      try {
        G.level.time += step;
        each(i * step, A, G);
        A.update(step);
        watch?.(i * step, A);
      } catch (e) {
        console.error('scene', e.stack || e);
      }
      ctx.resume();
    });
  each(0, A, G);
  A.update(step);
  return ctx.startRendering();
}

function say(kind, rest) {
  const i = rest.indexOf(':');
  const who = i < 0 ? rest : rest.slice(0, i);
  const text = i < 0 ? 'Good evening. Is this the bridge?' : rest.slice(i + 1);
  const o = { bark: kind === 'bark', radio: kind === 'radio' };
  const p = plan(who, text, o.bark);
  const G = stub({ reverb: 'echo', ambience: 'silence' });
  if (kind !== 'radio') o.at = null;
  let said = null;
  return run(p.dur + (who === 'caesura' ? 1.6 : 0.7), G, (t, A) => {
    said ??= A.voice(who, text, o);
  }, (A) => (kind === 'radio' ? takes(A.bank, ['radio_on', 'radio_off']) : 0)); // prettier-ignore
}
async function room(rest) {
  const [name, sec = '16'] = rest.split(':');
  const G = stub({ reverb: ['echo', 'hull', 'cabin', 'booth', 'corridor', 'hangar', 'vast', 'hall'].includes(name) ? name : 'room', ambience: name });
  return run(+sec, G, () => {}, async (A) => {
    A.update(0);
    const m = A.ambient._choose(G.level, A.cell);
    for (const k in m) if (A.ambient.bank.defs[k]) await A.ambient.bank.want(k);
    await takes(A.bank, (m.far || []).map((f) => f[0]));
    A.ambient.wait = 4;
  }); // prettier-ignore
}

/** A bad half minute in the String Hall. */
async function fight(rest) {
  const [sec = '14', reverb = 'hall', solo = ''] = rest.split(':');
  const G = stub({ reverb });
  const r = makeRng('fight');
  const foes = Array.from({ length: 7 }, (_, i) => ({
    who: 'quiet',
    pos: { x: (i - 3) * 5 + r.range(-2, 2), y: 0, z: -7 - r() * 22 },
    next: r() * 1.4,
    kind: r.pick(['hush', 'hush', 'verger', 'officer']),
  }));
  G.level.phys.sees = (ax, ay, az, bx, by, bz) => Math.abs(bx * 7.3 + bz * 3.1) % 5 > 1.2;
  const names = [
    'shot_carbine',
    'shot_shutter',
    'pump',
    'shot_hush',
    'shot_verger',
    'shot_officer',
    'whiz',
    'impact_metal',
    'impact_stone',
    'impact_cloth',
    'step_metal',
    'blast',
    'ring',
    'suit_down',
    'verger_down',
    'shield_hit',
    'hurt',
    'shot_bell',
    'alarm',
    'ready_hush',
    'ready_verger',
    'tick_scuttle',
    'shot_chorus',
    'reload_carbine_out',
    'reload_carbine_in',
    'string_snap',
    'damper_hum',
  ];
  let t0 = -1;
  let shot = 0;
  let step = 0;
  let done = {};
  const once = (k, t, at, fn) => t >= at && !done[k] && ((done[k] = 1), fn());
  const mean = { n: 0, busy: 0, top: 0, cut: 0, deep: 0, log: [] };
  const out = await run(+sec, G, (t, A) => {
    const dt = t - t0;
    t0 = t;
    const P = G.engine.camera;
    P.position.x = Math.sin(t * 0.5) * 4;
    P.quaternion.y = Math.sin(Math.sin(t * 0.7) * 0.6);
    P.quaternion.w = Math.cos(Math.sin(t * 0.7) * 0.6);
    // the player: bursts of seven, a shotgun in between
    if ((shot -= dt) < 0) {
      const k = Math.floor(t / 1.6) % 4;
      if (k === 3) A.play('shot_shutter'), A.play('pump', { vol: 0.8 }), (shot = 0.8);
      else A.play('shot_carbine'), (shot = t % 1.6 > 0.95 ? 0.7 : 0.105);
      const at = { x: r.range(-9, 9), y: r() * 3, z: -9 - r() * 9 };
      A.at('impact_' + r.pick(['metal', 'stone', 'cloth']), at, { vol: 0.7 });
    }
    if ((step -= dt) < 0) A.step('metal', { vol: 1, pan: r.range(-0.1, 0.1) }), (step = 0.31);
    for (const f of foes) {
      if ((f.next -= dt) > 0) continue;
      f.next = r.range(0.5, 1.7);
      A.at('ready_' + (f.kind === 'officer' ? 'verger' : f.kind), f.pos, { range: 34 });
      for (let i = 0; i < 3; i++) A.at('shot_' + f.kind, f.pos, { range: 60, rate: 0.97 + r() * 0.06 });
      A.at('whiz', { x: P.position.x + r.range(-1, 1), y: 1.6, z: r.range(-1, 1) }, { vol: r() });
      A.at('impact_metal', { x: r.range(-3, 3), y: 1, z: 3 }, { vol: 0.7 });
    }
    once('alarm', t, 1, () => A.loop('alarm', 'alarm', { x: 14, y: 6, z: -20 }, { range: 90 }));
    once('hum', t, 2, () => A.loop('damper', 'damper_hum', { x: -8, y: 1, z: -9 }));
    once('blast', t, 3.2, () => A.at('blast', { x: 3, y: 0, z: -8 }));
    once('down', t, 3.4, () => A.at('suit_down', foes[2].pos));
    once('ring', t, 4.4, () => A.play('ring'));
    once('say', t, 5, () => A.voice('dunnock', 'Behind you! There are more of them on the gantry, and I do not have a gun!', { at: { x: -4, y: 1.6, z: 3 } }));
    once('hurt', t, 5.6, () => A.play('hurt'));
    once('bell', t, 6, () => A.play('shot_bell'));
    once('bell2', t, 6.4, () => A.at('blast', { x: -6, y: 0, z: -12 }));
    once('chorus', t, 7.5, () => A.loop('chorus', 'shot_chorus', null));
    once('chorus2', t, 9.4, () => A.loops.get('chorus').stop(0.3));
    once('bark', t, 10, () => A.voice('verger', 'Man down!', { at: foes[5].pos, bark: true }));
    once('blast3', t, 10.4, () => A.at('blast', { x: 2, y: 0, z: -4 }));
    once('snap', t, 11, () => A.play('string_snap'));
  }, async (A) => {
    await takes(A.bank, names);
    if (solo) hearOnly(A.mix_, solo);
    A.update(0);
    for (const k in A.ambient._choose(G.level, A.cell)) if (A.ambient.bank.defs[k]) await A.ambient.bank.want(k);
  }, (t, A) => {
    if (t < 1) return; // a compressor takes a moment to wake up
    const n = A.strips.all.filter((s) => !s.free).length;
    mean.n++;
    mean.busy += n;
    mean.top = Math.max(mean.top, n);
    mean.cut = Math.min(mean.cut, A.mix_.limit.reduction);
    if (mean.n % 30 === 0) mean.log.push(A.mix_.limit.reduction.toFixed(0));
    if (A.mix_.limit.reduction < -3) mean.deep++;
  }); // prettier-ignore
  console.log(`[fight] limiter every half second: ${mean.log.join(' ')}`);
  console.log(
    `[fight] channels in use: mean ${(mean.busy / mean.n).toFixed(1)}, most ${mean.top}; limiter: deepest ${mean.cut.toFixed(1)} dB, working hard (over 3 dB) ${((100 * mean.deep) / mean.n).toFixed(1)}% of the time`,
  );
  return out;
}
/** Mute everything but one bus, and take the limiter off, to see who is making the noise. */
function hearOnly(m, bus) {
  for (const b in m.scene) if (b !== bus) m.scene[b].f.disconnect();
  if (bus !== 'ui') m.ui.disconnect();
  if (bus !== 'inner') m.inner.disconnect();
  m.master.disconnect();
  m.master.connect(m.out);
}
/** ir:hall - what a room answers to a single tap. */
function tap(name) {
  const it = impulse(name, SR);
  let r = it.next();
  while (!r.done) r = it.next();
  return r.value;
}
/** move:hull - the carbine fired in one kind of space. */
async function shots(reverb) {
  const G = stub({ reverb, ambience: 'silence' });
  let next = 0.05;
  return run(4.5, G, (t, A) => {
    if (t < next || t > 1.2) return;
    next += 0.12;
    A.play('shot_carbine');
  }, (A) => takes(A.bank, ['shot_carbine'])); // prettier-ignore
}

export async function scene(kind, rest) {
  if (kind === 'voice' || kind === 'bark' || kind === 'radio') return say(kind, rest);
  if (kind === 'amb') return room(rest);
  if (kind === 'ir') return tap(rest);
  if (kind === 'bed') return renderTake(rest, BEDS[rest]);
  if (kind === 'in') return shots(rest);
  if (kind === 'fight') return fight(rest);
  throw new Error(`cannot stage "${kind}"`);
}

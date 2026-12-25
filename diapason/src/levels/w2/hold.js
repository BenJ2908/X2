// The heart of it: three cranks, three ways in, and one of you.
import T from '../../story/lines/w2.js';
import { teller } from '../../story/say.js';
import { spawnPickup } from '../../actors/pickups.js';
import { Siege } from './siege.js';
import { CRANKS, NAMES, STORES } from './map.js';

/** How far Shutter Two comes down before it is sitting on the tender. */
export const STUCK = 0.52;

export const hold = {
  id: 'hold',
  at: 'counter',
  async run(S, L) {
    const W = L.w2;
    W.T = T;
    const G = S.G;
    G.weapons.stow(false);
    S.alert('red');
    S.music('fight');
    supplies(S);
    const kept = keep(S, L, W);
    const siege = (W.siege = new Siege(S, L, W));
    siege.pulled = W.wheels[0].k > 0.42; // from before you were knocked over
    const goal = cranks(S, L, W, siege);
    S.talk(T.hold);
    chatter(S, L, W, siege);
    siege.ramp((n) => RAMP[siege.shut > 0 ? 1 : 0][n % 3], 9);
    // one new thing at a time: the ramp, then the rails, then the gallery
    S.wait(17).then(async () => {
      await siege.queue();
      if (W.home[0] || siege.pulled) return;
      siege.extend();
      siege.gallery(
        (n) =>
          [
            ['hush', 'hush'],
            ['hush', 'stopper'],
            ['hush', 'hush'],
            ['hush', 'stopper'],
          ][n % 4],
        20,
      );
    });
    S.wait(13).then(() => siege.rails((n) => [1, 2, 3][n % 3], 14));
    await goal;
    kept();
    S.done();
    await siege.recall();
  },
  skip(S, L) {
    const W = L.w2;
    for (const i of [0, 2]) {
      W.shutters[i].put(0, 0);
      W.home[i] = true;
    }
    W.shutters[1].crank(STUCK);
  },
};

const M = ['muffler'];
/** What comes down the ramp: three waves over and over, heavier once a shutter is home. */
const RAMP = [
  [
    ['hush', 'hush', 'hush'],
    ['hush', 'hush', 'stopper'],
    ['hush', 'hush', 'hush'],
  ],
  [
    [M, 'hush'],
    ['hush', 'hush', 'stopper'],
    [M, 'hush', 'hush'],
  ],
];

/** Wicks's idea of a well-stocked fight. */
function supplies(S) {
  const { G } = S;
  spawnPickup(G, { x: STORES.x - 0.7, y: 0, z: STORES.z - 1.2 }, 'tea', { every: 50 });
  spawnPickup(G, { x: STORES.x - 0.7, y: 0, z: STORES.z + 1.2 }, 'carbine', { every: 30 });
  spawnPickup(G, { x: STORES.x - 0.7, y: 0, z: STORES.z }, 'shutter', { every: 30 });
  spawnPickup(G, { x: STORES.x - 0.8, y: 0, z: STORES.z + 2.2 }, 'clapper', { n: 3, every: 40 });
  for (const [x, z] of [[-27, -40.4], [25.6, -40]]) spawnPickup(G, { x, y: 0, z }, 'shutter', { every: 40 }); // prettier-ignore
  for (const [x, z] of [[-20, 0.4], [18.6, -21]]) spawnPickup(G, { x, y: 0, z }, 'tea', { every: 60 }); // prettier-ignore
  // and somebody has left a mug in the lee of every screen
  CRANKS.forEach(([x, z], i) => spawnPickup(G, { x: x + (i ? 1.55 : -1.55), y: 0, z: z + 1.5 }, 'tea', { every: 45 }));
  spawnPickup(G, { x: -18.6, y: 1.62, z: -10 }, 'clapper', { n: 2, every: 45 });
}

/** The wheels, their markers, and what happens as each one is wound. Resolves when two of the shutters are home. */
function cranks(S, L, W, siege) {
  const { G } = S;
  const P = G.player;
  let last = -1;
  const left = () => CRANKS.map((c, i) => i).filter((i) => !W.home[i] && !(i === 1 && W.stuck));
  W.onCrank = (i, k, s) => {
    if (W.stuck && i === 1) return;
    s.crank(k);
    if (i === 1 && k > 0.2) return runaway(S, W);
    last = i;
    if (i === 0 && k > 0.42) siege.pull();
  };
  W.onHome = (i) => {
    const s = W.shutters[i];
    s.put(0, 0);
    W.home[i] = true;
    const at = { x: CRANKS[i][0], y: 6, z: -49 };
    S.sound('shutter_big', at, { vol: 1, range: 140 });
    G.fx?.burst?.('dust', { x: s.root.position.x, y: 0.1, z: -48.6 }, { r: 3 });
    S.shake(0.22);
    W.coats.rock(0.6);
    G.music?.sting?.('goal');
    G.hud.marker(`crank${i}`, null);
    if (i === 0) siege.pull();
    S.objective('Crank the three shutters shut.', pick, { kind: 'use', up: 1.7, note: `${siege.shut} of 3`, sound: false });
  };
  // where to stand: on the floor, where paths can find it
  const spots = CRANKS.map(([x], i) => ({ x, y: 0, z: W.wheels[i].use.pos.z + 0.4 }));
  const pick = () => {
    const l = left();
    if (!l.length) return null;
    // the one you were on, or the nearest
    const i = l.includes(last) && W.wheels[last].k > 0 ? last : l.sort((a, b) => far(a) - far(b))[0];
    return spots[i];
  };
  const far = (i) => Math.hypot(P.pos.x - CRANKS[i][0], P.pos.z - CRANKS[i][1]) + (i === 1 ? 30 : 0);
  for (const i of left()) {
    W.wheels[i].use.off = false;
    G.hud.marker(`crank${i}`, () => (!W.home[i] && !(i === 1 && W.stuck) && pick() !== spots[i] ? { ...spots[i], y: 1.9 } : null), {
      label: NAMES[i],
      minor: true,
    });
  }
  S.objective('Crank the three shutters shut.', pick, { kind: 'use', up: 1.7, note: `${siege.shut} of 3` });
  S.nag(T.hold_idle, 30);
  S.hint('{use} Hold to turn a crank. It stays where you leave it.', 9);
  return S.until(() => W.home[0] && W.home[2]).then(() => {
    for (let i = 0; i < 3; i++) G.hud.marker(`crank${i}`, null);
    for (const w of W.wheels) w.use.off = true;
    W.onCrank = W.onHome = null;
  });
}

/** Shutter Two gets away from you, and there is something in the way. */
async function runaway(S, W) {
  W.stuck = true;
  const w = W.wheels[1];
  w.use.off = true;
  S.sound('crane_drop', { x: 0, y: 14, z: -49 }, { vol: 0.7, range: 90, rate: 1.4 });
  const t0 = S.time;
  await S.until(() => {
    const t = Math.min(1, (S.time - t0) / 0.75);
    const k = 0.2 + (STUCK - 0.2) * t * t;
    W.shutters[1].crank(k);
    w.reset(k);
    w.use.off = true;
    return t >= 1;
  });
  const at = { x: 0, y: 6, z: -49 };
  S.sound('impact_felt', at, { vol: 1, range: 120, rate: 0.5 });
  S.sound('breach_drag', at, { vol: 1, range: 90 });
  S.G.fx?.burst?.('dust', { x: 0, y: 6, z: -48.6 }, { r: 3 });
  W.whale.nod.v += 1.1;
  S.shake(0.2);
  S.hush();
  S.talk(T.hold_stuck);
}

/** A crank stays where you leave it, even if you do not stay up yourself. Answers with a function that ends the arrangement. */
function keep(S, L, W) {
  const was = L.w2kept;
  L.w2kept = null;
  W.wheels.forEach((w, i) => {
    const k = was?.k[i] || 0;
    if (!k) return;
    w.reset(k);
    W.shutters[i].crank(k);
    if (i === 1) W.stuck = k > 0.2;
    else if ((W.home[i] = was.home[i])) W.shutters[i].put(0, 0);
    w.use.off = w.done = W.home[i] || (i === 1 && W.stuck);
  });
  const off = S.G.events.on('state', (e) => {
    if (e.now === 'dead' && !S.dead) L.w2kept = { home: W.home.slice(), k: W.wheels.map((w) => w.k) };
    if (S.dead || e.now === 'dead') off();
  });
  return off;
}

/** Everybody has something to say about it. */
function chatter(S, L, W, siege) {
  const { G } = S;
  const P = G.player;
  S.until(() => siege.shut === 1).then(async () => {
    S.hush();
    S.talk(T.hold_one);
    // Wicks has been through the bottom drawer
    S.give('clapper', 3);
    await S.wait(3);
    if (!siege.deaf) S.hint('{grenade} throws a clapper. That ship has had its mouth open since it got here.', 9);
  });
  S.until(() => siege.shut === 2).then(() => (S.hush(), S.talk(T.hold_two)));
  // shot off a crank with some of it done
  let was = 0;
  S.until(() => {
    const on = W.wheels.some((w) => w.held > 0 && w.k > 0.08 && w.k < 0.95);
    const hit = on && P.hp < was;
    was = P.hp;
    return hit;
  }).then(() => S.talk(T.hold_kept));
  S.wait(38).then(() => S.talk(T.hold_shells));
  const from = S.time;
  S.until(() => S.time > from + 50 && !siege.alive && !G.talk.now).then(() => S.talk(T.hold_live));
  const good = teller(S, T.hold_good, 14);
  siege.onDeaf = () => good();
  const bad = teller(S, T.hold_bad, 18);
  let downs = [];
  const off = G.events.on('down', (e) => {
    if (S.dead) return off();
    if (e.actor.team !== 'quiet') return;
    downs = [...downs.filter((t) => S.time - t < 2.2), S.time];
    if (downs.length >= 3) good();
  });
  S.until(() => {
    if (P.hp < 32 && !P.dead) bad();
    return siege.shut === 2;
  });
}

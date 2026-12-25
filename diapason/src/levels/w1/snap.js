// The sixth beat. Two of them where nothing can touch them, one string that has had enough, and a tuning key.
import * as THREE from 'three';
import T from '../../story/lines/w1.js';
import { addUse } from '../../world/script.js';
import { angleDelta, clamp, smooth } from '../../core/util.js';
import { Bolt, Fray, Screens } from './fray.js';
import { CLAMP } from './things.js';
import { GANTRY, stringAt } from './map.js';
import { TIGHT, Whip } from './whip.js';

const [, NX, NZ, NR] = stringAt(9);
const SWING = new Set(['melee', 'swing0', 'swing1']); // what the hands are doing when they hit something with the key
const PAIR = [
  ['muffler', -2.6],
  ['stopper', 2.9],
];

/** Hangs what the end of the Watch needs. Called from setup, so that nothing has to be made while time stands still. */
export function hangSnap(L, W) {
  W.whip = new Whip(L);
  W.fray = new Fray(L);
  W.screens = new Screens(L);
  W.bolt = new Bolt(L);
}

export const snap = {
  id: 'snap',
  at: 'snap',
  async run(S, L) {
    const W = L.w1;
    W.fighting = true;
    S.alert('red');
    S.music('tense');
    const pair = arrive(S, L, W);
    const hit = struck(S, L, W);
    patience(S, W, pair[1]);
    cries(S, L, W);
    await hit;
    // nobody speaks while it goes
    S.hush();
    S.G.talk.fast = true;
    await letGo(S, L, W, pair);
    S.G.talk.fast = false;
    await quiet(S, L, W);
  },
  skip(S, L) {
    const W = L.w1;
    W.breach.set('sealed');
    W.far.set(1);
    gone(W);
    W.fighting = false;
    S.alert('green');
  },
};

/** Out of a door in the wall, thirty feet up, with a wall of felt in front of them. Nothing you own reaches that. */
function arrive(S, L, W) {
  W.far.to(1, 1.4);
  S.sound('shutter_big', L.marks.get('gantrydoor'), { range: 90 });
  W.screens.raise();
  const pair = S.spawn(
    'gantry',
    PAIR.map(([kind, x]) => [kind, { x, y: GANTRY.y, z: GANTRY.z - 0.1, yaw: Math.PI }, { from: 'gantrydoor', hold: 1.6, drops: false, keep: true }]),
  );
  for (const e of pair)
    e.armor = (_, hit) => {
      if (hit.kind === 'ring') return 0;
      W.screens.swallow({ x: hit.at?.x ?? e.pos.x, y: hit.at?.y ?? e.pos.y + 1.4, z: hit.at?.z ?? e.pos.z + 0.4 });
      return 0;
    };
  return pair;
}

/** Strand by strand, and a note that climbs. */
function fraying(S, W) {
  const nine = W.strings[9];
  W.clamp.lit = true;
  let next = 0;
  let n = 0;
  const t0 = S.time;
  S.until(() => {
    const k = clamp((S.time - t0) / 26);
    nine.sing(0.3 + 0.6 * k);
    W.fray.pull = k;
    if (S.time > next && n < 9) {
      next = S.time + 2.7 - 1.3 * k;
      n++;
      W.fray.pop();
    }
    return W.gone;
  });
}

/** The long gun waits until Dunnock has said what a teal line is, and takes its time over the next one until they know what to do. */
function patience(S, W, gun) {
  let last = 0; // when it last drew a bead on anybody
  S.until(() => {
    if (gun.token) last = S.time;
    if (!W.warned || (last && S.time - last < 7.5)) gun.restUntil = gun.mind.time + 0.3;
    return W.told || W.gone;
  });
}

const away = (P) => Math.hypot(P.pos.x - NX, P.pos.z - NZ, P.pos.y); // from the foot of string Nine

/** Everything that is said, and written on the glass, until somebody hits it. */
async function cries(S, L, W) {
  const P = S.G.player;
  const { talk } = S.G;
  const unless = () => W.gone;
  const plate = L.marks.get('string9'); // where they stood to tune it, an hour ago
  await S.wait(1.2);
  const about = S.talk(T.snap_gantry, { unless });
  S.objective('Get to string Nine.', 'string9', { up: 1.6 });
  await S.wait(3.4);
  W.frays = true;
  fraying(S, W);
  await about;
  W.warned = true;
  S.talk(T.snap_fray, { unless }); // goes on while they run
  const from = (i) => () => W.gone || !talk.now || T.snap_fray.slice(i).some((l) => l[1] === talk.now.text);
  await S.until(from(3)); // 'Hit it!'
  W.cried = true;
  await S.until(from(5)); // 'The key!'
  if (W.gone) return;
  W.told = true;
  // from across the hall the mark is over the plate they have to stand on; as they come up to it, it moves on to the string itself
  const mark = () => ({ x: NX + (plate.x - NX) * clamp(away(P) - 3), y: 0, z: NZ });
  S.objective('Hit string Nine with the key.', mark, { kind: 'use', up: 2.1 });
  S.nag(T.snap_idle, 13);
  // where to stand, then what to press, and both again for as long as it takes
  let said = '';
  let until = 0;
  S.until(() => {
    if (W.gone) return true;
    const near = away(P) < 3.4;
    const tip = near ? `${S.G.weapons.cur === 'key' ? '{fire}' : '{melee}'} Hit the string` : 'Stand on the plate by string Nine, where you tuned it';
    if (tip !== said || S.time > until) {
      if (tip !== said || near) S.hint(tip, 14);
      said = tip;
      until = S.time + 20;
    }
    return false;
  });
}

/** The first swing that meets the string, from the moment it begins to give: there are those who have been here before. */
async function struck(S, L, W) {
  const P = S.G.player;
  const guns = S.G.weapons;
  await new Promise((ok) => {
    let done = false;
    const go = () => !done && W.frays && ((done = true), ok());
    // no team: then everybody's swing can meet it. And a swing that only comes near it will do, because nobody aims at a time like this
    const t = L.addTarget({ pos: { x: NX + 0.35, y: 1.3, z: NZ }, r: NR + 0.62, hp: 1e9, surf: 'metal', onHit: (h) => h?.kind === 'key' && go() });
    S.until(() => {
      t.off = done || !W.frays || away(P) > 3.4; // out of the way of everything else that flies about
      if (!W.frays || !SWING.has(guns.doing) || away(P) > 3.1) return done;
      const [dx, dz] = [NX - P.pos.x, NZ - P.pos.z];
      if ((dx * P.dir.x + dz * P.dir.z) / (Math.hypot(dx, dz) || 1) > 0.3) S.wait(0.17).then(go);
      return done;
    });
    const u = addUse(L, {
      pos: { x: NX, y: 1.25, z: NZ },
      label: 'Hit it',
      reach: 2.9,
      cone: 0.35,
      thru: true,
      when: () => W.cried,
      fn: () => {
        guns.act('melee');
        S.wait(0.17).then(go);
      },
    });
    S.until(() => done).then(() => (u.remove(), (t.off = true)));
  });
  W.gone = true;
  S.hint('', 0);
  S.done();
}

// ---- nine seconds ---------------------------------------------------------------------------------------------------------

/** What happens when, by the string's own clock. */
function letGo(S, L, W, pair) {
  const { G } = S;
  const P = G.player;
  const { whip, breach: br, screens } = W;
  const was = P.god;
  const calm = !!G.settings.reduce;
  P.god = true;
  S.music('silence');
  G.audio.mix?.('muffled');
  S.sound('string_snap');
  if (!calm) {
    G.freeze(0.16);
    S.shake(1);
  }
  G.fx.flashScreen?.(0.55);
  L.flash(NX + 1, 2, NZ, 0xffe2b0, 120, 22, 0.5);
  const foot = { x: NX, y: 1.3, z: NZ };
  G.fx.sparks?.(foot, new THREE.Vector3(0.6, 0.8, 0.2), 60, 0xffd090);
  G.fx.debris?.({ x: NX, y: CLAMP[1], z: NZ }, { n: 18, mat: 'brass', size: 0.16, speed: 7 });
  W.strings[9].root.visible = false;
  W.strobes[9].root.visible = false;
  G.fx.debris?.({ x: NX + 1.4, y: 1.3, z: NZ }, { n: 16, mat: 'brass', size: 0.12, speed: 5 });
  W.clamp.away();
  W.fray.away();
  G.weapons.holster(true);
  whip.go((what) => CUES[what]?.(S, L, W));

  return new Promise((ok) => {
    let dragging = false;
    let sealed = false;
    let ends = 0;
    whip.each = (t, dt) => {
      G.speed = pace(t);
      look(P, whip, t, dt, calm);
      sweep(S, W, pair, t);
      if (t > 6.2 && br.state === 'open') br.petals = 1 - smooth(clamp((t - 6.2) / 0.6)) * 0.97;
      if (t > TIGHT && !dragging) {
        dragging = true;
        br.drag({ sec: 1.25 });
      }
      if (dragging) whip.haul(br.gone < 14 ? br.gone : whip.pull + dt * (30 + (t - TIGHT) * 8));
      if (!sealed && (whip.gone || t > 11)) {
        sealed = true;
        ends = t + 1.1;
        whip.root.visible = false;
        br.seal();
      }
      if (!sealed || t < ends) return;
      whip.each = null;
      whip.away();
      G.speed = 1;
      P.god = was;
      ok();
    };
  });
}
/** Slow while it is in the air, and back to full speed by the time it pulls. */
const pace = (t) => (t < 0.1 ? 0.55 : t < 5.2 ? 0.3 : 0.3 + 0.7 * smooth(clamp((t - 5.2) / 1.3)));

const CUES = {
  crack(S, L, W) {
    const p = W.whip.tip;
    S.sound('metal_crash', { x: p.x, y: p.y, z: p.z }, { vol: 1, rate: 0.7, range: 120 });
    W.mood.dip = 0.6;
    S.G.fx.smoke?.(p, { n: 8, r: 1.6, life: 3, color: 0xcdbfa6 });
    S.G.fx.sparks?.(p, new THREE.Vector3(0, -0.4, -1), 40, 0xffd090);
    if (!S.G.settings.reduce) S.shake(0.5);
  },
  over(S) {
    S.sound('cable_whip', null, { vol: 1 });
  },
  gantry(S) {
    S.sound('metal_crash', { x: 9, y: 10, z: -28 }, { vol: 1, rate: 0.8, range: 120 });
  },
  caught(S, L, W) {
    S.sound('metal_crash', { x: 0, y: 2, z: -34 }, { vol: 1, rate: 0.55, range: 120 });
    W.breach._thump(0.6, 60);
  },
  tight(S) {
    S.sound('string_fray', { x: 0, y: 2, z: -34 }, { vol: 1, rate: 0.5, range: 90 });
  },
};

/** Along the rail from the east end: whatever stands there does not stand there any more. The far corner is a good place to hide,
 * and the end of the cable only just gets there, so whoever is left at the last moment goes as well: nobody may come out of this. */
function sweep(S, W, pair, t) {
  if (t < 3.95 || W.swept) return;
  const { fx } = S.G;
  W.swept = t > 4.82;
  const x = W.swept ? -99 : W.whip.tip.x;
  for (const s of W.screens.list) if (x < s.x + 1) W.screens.tear(s);
  for (const e of pair) {
    if (e.down || x > e.pos.x + 0.6) continue;
    e.armor = null;
    e.shield = 0;
    e.hurt({ dmg: 1e5, kind: 'blast', dir: new THREE.Vector3(-0.8, 0.3, 0.5), at: e.pos.clone().setY(e.pos.y + 1.2), push: 9 });
    e.vel.set(-7, 7.5, 9.5);
    e.grounded = false;
    fx.debris?.(e.pos, { n: 14, mat: 'cloth', size: 0.2, speed: 6 });
  }
  if (!W.swept) fx.sparks?.({ x, y: GANTRY.y + 0.9, z: GANTRY.z + 1.1 }, new THREE.Vector3(-0.6, 0.5, 0.8), 10, 0xffd090);
}

/** Where anybody would look. Only a hand on the shoulder: it stops as soon as they are looking about right. */
const _to = new THREE.Vector3();
function look(P, whip, t, dt, calm) {
  if (t < 0.45) _to.set(NX, 4.5, NZ);
  else if (t < 1.9) _to.set(NX - 0.5, 13, NZ + 1);
  else if (t < 3.5) _to.set(0, 8, -28);
  else if (t < 5.2) _to.set(clamp(whip.tip.x, -8, 8), 9.4, GANTRY.z);
  else _to.set(0, 2.6, -34);
  const [dx, dy, dz] = [_to.x - P.eye.x, _to.y - P.eye.y, _to.z - P.eye.z];
  const yaw = angleDelta(P.yaw, Math.atan2(-dx, -dz));
  const pitch = clamp(Math.atan2(dy, Math.hypot(dx, dz)), -0.6, 0.85) - P.pitch;
  const off = Math.hypot(yaw, pitch);
  const slack = 0.16;
  if (off < slack) return;
  const v = Math.min((off - slack) * 3.2, calm ? 1.2 : 2.3) * dt;
  P.yaw += (yaw / off) * v;
  P.pitch += (pitch / off) * v;
}

// ---- and after ------------------------------------------------------------------------------------------------------------

/** Dust, a noise in the ears, one bolt. Nobody says anything for a while. */
async function quiet(S, L, W) {
  const { G } = S;
  const P = G.player;
  gone(W);
  G.weapons.holster(false);
  S.alert('amber');
  for (let i = 0; i < 9; i++)
    G.fx.smoke?.({ x: (i - 4) * 1.6, y: 0.6 + (i % 3), z: -30 + (i % 4) }, { n: 3, r: 1.8, life: 7, rise: 0.15, color: 0xcdbfa6, alpha: 0.5 });
  await S.wait(1.1);
  const to = { x: P.pos.x + (P.pos.x > 6.4 ? -0.6 : 0.6), z: P.pos.z - 1.3 };
  if (P.pos.y < 0.6 && P.pos.x > 5) W.bolt.roll(to);
  else W.bolt.roll({ x: 6.6, z: -17.5 });
  await S.wait(4.6);
  G.audio.mix?.('play');
  S.music('calm');
  await S.talk(T.snap_after);
  S.alert('green');
  S.talk(T.snap_tannoy);
  W.fighting = false;
}

/** String Nine is not there any more. */
function gone(W) {
  W.gone = true;
  W.strings[9].root.visible = false;
  W.strobes[9].root.visible = false;
  W.clamp.away();
  W.fray.away();
  W.whip.away();
  W.screens.away();
}

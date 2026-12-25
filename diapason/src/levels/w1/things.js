// Everything in Watch One that moves or can be used. hang() puts it all there, as it stands before anybody has clocked in,
// and returns it: the beats, their skips and the tour only ever talk to this.
import * as THREE from 'three';
import { ModelBuilder } from '../../gfx/builder.js';
import * as D from '../../gfx/decks/works.js';
import { GUNS } from '../../gfx/guns.js';
import { placeString, placeStrobe } from '../../modes/tuning.js';
import { spawnPickup } from '../../actors/pickups.js';
import { Breach } from '../../world/breach.js';
import { placeCard } from '../../world/card.js';
import { Mover } from '../../world/mover.js';
import { clamp } from '../../core/util.js';
import { BELL, CAN, KETTLE, LOCKERS, RACK } from './arrival.js';
import { Far, into } from './far.js';
import { Mood, Shafts } from './light.js';
import { people } from './people.js';
import { Ride } from './ride.js';
import { CRIB, F, H, HIGH, PUNCH, TRAM_AT, YOKE, stringAt } from './map.js';

const E = -Math.PI / 2;
export const CLAMP = [stringAt(9)[1], 9.2, stringAt(9)[2]];

export function hang(S, L) {
  const W = (L.w1 = { S, L, strobes: {}, strings: {} });
  for (const n of [4, 7, 9]) {
    const [, x, z, r] = stringAt(n);
    W.strings[n] = placeString(L, { at: [x, 0, z], r, n, up: H, ry: n === 7 ? E : -E, waves: n === 9 ? 5 : undefined });
    W.strobes[n] = placeStrobe(L, { at: `string${n}`, string: n });
  }
  W.clamp = new Clamp(L);
  W.crib = new D.Shutter(L, { at: [PUNCH.x[1] - 0.04, F, CRIB.door], ry: E, w: 2.2, h: 2.4, look: 'crib', id: 'crib' });
  W.bell = new Bell(L, W);
  W.kettle = new Kettle(L);
  W.locker = locker(L, W);
  W.clock = new D.PunchClock(L, { at: [YOKE.x[1] - 0.04, F, YOKE.clock], ry: E, time: '05:56', when: () => W.clockOn, name: 'FORTY' });
  W.top = new D.Shutter(L, { at: [HIGH.east.x, HIGH.east.y, HIGH.east.z], ry: E, w: 1.7, h: 2.4, look: 'crib' });
  W.far = new D.Shutter(L, { at: [HIGH.west.x, HIGH.west.y, HIGH.west.z], ry: -E, w: 1.7, h: 2.4, look: 'crib' });
  W.breach = new Breach(S, L, 'north');
  W.gun = carbine(L);
  W.tram = { doors: new D.TramDoors(L, { at: TRAM_AT, id: 'tram' }), straps: new D.TramStraps(L, { at: TRAM_AT }), can: oilCan(L) };
  W.ride = new Ride(L, W);
  people(S, L, W);
  W.net = new Net(L);
  W.shafts = new Shafts(L);
  W.mood = new Mood(L, W);
  // each in the cell it belongs to, so that it is not drawn from behind a shut door
  for (const n of [4, 7, 9]) into(L, n === 4 ? 'hall' : 'north', W.strings[n]);
  into(L, 'north', W.clamp, W.breach, W.far);
  into(L, 'hall', W.top);
  into(L, 'punch', W.bell, W.kettle, W.locker, W.locker.key);
  into(L, 'crib', W.gun);
  into(L, 'tram', W.tram.straps, W.tram.can);
  W.distance = new Far(L, W);
  W.card = placeCard(S, L, [3.14, 0.8, -1.05], { ry: 0.5, onFound: () => W.onCard?.() });
  return W;
}

/** The pits are deep, and there is a net a little way down. It hurts, and then you are standing where you were. */
class Net {
  constructor(L) {
    this.L = L;
    this.G = L.G;
    this.safe = null;
    this.t = 0;
    L.add(this);
  }
  update(dt) {
    const P = this.G.player;
    if (P.dead || this.G.state !== 'play') return;
    const { x, y, z } = P.pos;
    const out = !this.L.cellAt(x, y + 0.5, z);
    // off the platform on to the track, or over the edge of everything there is. The holes they come out of are no rooms
    // either, but they have a floor, and one may look into them
    const lost = out && ((x < -13 && z > 36) || (!P.grounded && this.L.phys.floor(x, z, y + 0.5, 30) === null));
    if (!lost && P.grounded && y > -1.7 && (this.t -= dt) < 0) {
      this.t = 0.25;
      this.last = this.safe;
      this.safe = P.pos.clone();
    }
    if ((!lost && y > (P.grounded ? -2 : -6)) || !this.safe) return;
    const back = this.last || this.safe;
    P.pos.copy(back);
    P.vel.set(0, 0, 0);
    this.t = 0.6;
    this.G.fx?.flashScreen?.(0.5);
    P.hurt({ dmg: 25, kind: 'fall' });
  }
}

/** Felt, two brass straps and a small teal lamp. It has been eating String Nine since Tuesday. */
class Clamp {
  constructor(L) {
    const r = stringAt(9)[3];
    this.mover = new Mover(L, {
      at: CLAMP,
      ry: 0.5,
      build(b) {
        const [R, h] = [r + 0.1, 0.62];
        b.lathe('felt', { at: [0, -h / 2, 0], profile: [[r * 0.96, 0], [R, 0.02], [R + 0.06, 0.1], [R + 0.075, h / 2], [R + 0.06, h - 0.1], [R, h - 0.02], [r * 0.96, h]], seg: 18, tint: 0x4a4668 }); // prettier-ignore
        for (const y of [-0.2, 0.2]) b.lathe('iron', { at: [0, y - 0.03, 0], profile: [[R + 0.07, 0], [R + 0.095, 0.01], [R + 0.095, 0.05], [R + 0.07, 0.06]], seg: 18, tint: 'ink' }); // prettier-ignore
        b.box('felt', { at: [0, -0.13, R + 0.1], size: [0.24, 0.26, 0.12], tint: 0x3b3959, bevel: 0.03 });
        b.sphere('glowing', { at: [0, 0.02, R + 0.17], r: 0.035, seg: 10, rings: 6, tint: 0x3ff0d0, power: 5 });
        for (const s of [-1, 1]) b.box('steel', { at: [s * (R + 0.09), -0.06, 0], size: [0.07, 0.12, 0.1], bevel: 0.01 });
      },
    });
    this.L = L;
    this.blink = 0;
    this.on = true;
    L.add(this);
  }
  update(dt) {
    // the lamp breathes; from the floor it is one teal point where no lamp should be
    this.blink += dt;
    if (!this.on) return;
    const k = 0.5 + 0.5 * Math.sin(this.blink * 2.2);
    if (!this.glow || this.glow.life <= 0) this.glow = null;
    if (this.lit) {
      this.glow ||= this.L.flash(CLAMP[0] + 0.5, CLAMP[1], CLAMP[2] + 0.9, 0x3ff0d0, 6, 5, 0.3);
      this.glow.life = this.glow.max = 0.3;
      this.glow.power = 3 + 5 * k;
    }
  }
  /** Gone with the string. */
  away() {
    this.on = false;
    this.mover.root.visible = false;
  }
}

/** The plate by the crib. It hangs on two chains; the Ring sets it swinging and, if it has been told to, the shutter goes up. */
class Bell {
  constructor(L, W) {
    this.L = L;
    this.W = W;
    this.pos = new THREE.Vector3(BELL[0] - 0.12, BELL[1] + 1.62, BELL[2]);
    this.r = 0.5;
    this.a = this.v = 0;
    this.reach = 5.2;
    this.root = new THREE.Group();
    this.root.position.set(BELL[0] - 0.1, BELL[1] + 2.24, BELL[2]);
    this.root.rotation.y = E;
    const b = new ModelBuilder();
    D.bellDisc(b, {});
    const { mats } = L.G.engine;
    this.u = mats.actorUniforms();
    this.disc = new THREE.Mesh(b.geometry(), mats.actor(this.u, {}));
    this.root.add(this.disc);
    L.light(this.u, this.pos.x - 0.4, this.pos.y, this.pos.z);
    L.add(this);
  }
  onRing(player) {
    const { G } = this.L;
    const d = Math.hypot(player.pos.x - this.pos.x, player.pos.z - this.pos.z);
    this.v += 7 / Math.max(1, d * 0.6);
    G.audio?.at?.('bell_plate', this.pos, { vol: d < this.reach ? 1 : 0.35, range: 40 });
    if (d > this.reach) return this.onFar?.();
    G.fx?.wave?.(this.pos, { r: 1.6 });
    this.onRung?.();
  }
  update(dt) {
    this.v += (-this.a * 46 - this.v * 1.1) * dt;
    this.a += this.v * dt;
    this.disc.rotation.x = clamp(this.a, -0.7, 0.7);
  }
  dispose() {
    this.disc.geometry.dispose();
    this.disc.material.dispose();
  }
}

/** Dunnock's kettle. boil: 0 cold, 1 whistling. It was a C when he bought it. */
class Kettle {
  constructor(L) {
    this.L = L;
    this.boil = 0.35;
    this.k = 0.35;
    this.mover = new Mover(L, {
      at: KETTLE,
      ry: 0.7,
      build(b) {
        b.lathe('brass', { profile: [[0, 0], [0.11, 0], [0.135, 0.02], [0.14, 0.06], [0.12, 0.13], [0.07, 0.165], [0.03, 0.175], [0, 0.176]], seg: 18, crease: 0.7 }); // prettier-ignore
        b.sphere('walnut', { at: [0, 0.195, 0], r: 0.018, seg: 8, rings: 6 });
        b.tube('brass', { path: [[0.12, 0.06, 0], [0.19, 0.1, 0], [0.22, 0.17, 0]], r: 0.016, radial: 7, bend: 0.03 }); // prettier-ignore
        b.tube('iron', { path: [[-0.09, 0.14, 0], [-0.08, 0.28, 0], [0.08, 0.28, 0], [0.09, 0.14, 0]], r: 0.009, radial: 6, bend: 0.05, tint: 'ink' }); // prettier-ignore
      },
    });
    this.spout = { x: KETTLE[0] + 0.17, y: KETTLE[1] + 0.2, z: KETTLE[2] - 0.14 };
    L.add(this);
  }
  update(dt) {
    this.k += (this.boil - this.k) * Math.min(1, dt * 0.7);
    this.t = (this.t || 0) - dt;
    const { fx, audio } = this.L.G;
    if (this.t <= 0 && this.k > 0.2) {
      this.t = 0.16;
      fx?.smoke?.(this.spout, { n: 1, size: 0.07 + this.k * 0.12, life: 1.1, rise: 0.5 + this.k * 0.8, color: 0xe8eef0, alpha: 0.16 + this.k * 0.3 });
    }
    if (this.k > 0.72 && !this.loop) this.loop = audio?.loop?.('w1:kettle', 'kettle_sing', this.spout, { vol: 0.1, range: 16 });
    this.loop?.set?.({ vol: clamp((this.k - 0.7) * 2.4) * 0.55, rate: 0.9 + this.k * 0.08 });
    if (this.k < 0.62 && this.loop) this.quiet();
  }
  quiet() {
    this.loop?.stop?.(0.5);
    this.loop = null;
  }
  dispose() {
    this.quiet();
  }
}

/** Number forty: no name on it, a coat that is not yours yet, and the pitch key on the hook. */
function locker(L, W) {
  const i = 40 - LOCKERS.first;
  const [lx, ly, lz] = D.lockerAt(i, LOCKERS.n);
  const [x, y, z] = LOCKERS.at;
  const at = [x - lx, y + ly, z - lz];
  const door = new D.Hinged(L, {
    at,
    ry: Math.PI,
    w: 0.45,
    h: 1.84,
    hinge: 'left',
    angle: 1.8,
    build: (b) => D.lockerDoor(b, {}),
    label: 'Open your locker',
    locked: () => !W.lockerOn,
    onUse: () => W.onLocker?.(),
  });
  door.at = at;
  door.key = new Mover(L, {
    at: [at[0], y + 1.42, z - 0.36],
    ry: Math.PI,
    build: (b) => b.at({ s: 1.2, rx: -Math.PI / 2 }, () => GUNS.key.build(b)),
  });
  return door;
}

/** The first gun in the game, on the only lit thing in the crib. */
function carbine(L) {
  const g = D.gunRackSlot(RACK.slot).at;
  const at = [RACK.at[0] - g[2] - 0.02, RACK.at[1] + g[1] + 0.02, RACK.at[2] + g[0] + 0.12];
  const m = new Mover(L, { at, ry: 0, build: (b) => GUNS.carbine.build(b) });
  m.take = () => (m.root.visible = false);
  m.point = { x: at[0] - 0.1, y: at[1], z: at[2] - 0.15 };
  return m;
}

/** Long-spouted, brass, and marked TRAM ONLY. */
function oilCan(L) {
  const m = new Mover(L, {
    at: [CAN[0] + 0.08, CAN[1] - 0.1, CAN[2]],
    ry: 0,
    build(b) {
      b.lathe('brass', { profile: [[0, 0], [0.062, 0], [0.066, 0.012], [0.06, 0.06], [0.02, 0.1], [0.012, 0.115], [0, 0.116]], seg: 16, crease: 0.7 }); // prettier-ignore
      b.tube('brass', { path: [[0, 0.1, 0], [0, 0.17, 0.02], [0, 0.23, 0.13]], r: 0.0075, radial: 6, bend: 0.04 }); // prettier-ignore
      b.tube('iron', { path: [[0, 0.085, -0.02], [0, 0.1, -0.09], [0, 0.03, -0.085], [0, 0.02, -0.06]], r: 0.006, radial: 5, bend: 0.03, tint: 'ink' }); // prettier-ignore
    },
  });
  m.home = [...m.pos.toArray()];
  return m;
}

/** What is lying about for the people who look. [kind, x, y, z] */
const STOCK = [
  ['tea', -14, 0, 17.5], ['clapper', 7.0, 10, 13], ['tea', -6.9, 10, 17], ['clapper', -6.9, 5, 28.6], ['tea', 13.6, 0, -13.2],
  ['carbine', 6.9, 5, 20.4], ['carbine', -13, 0, -5.2], ['carbine', 13.3, 0, 10.6], ['clapper', -10.4, 0, 4.2], ['tea', -9.8, 0, 26.6],
  ['carbine', 9.6, 0, -21.6], ['clapper', 0.2, 0, 1.5], ['tea', 7, 5, -20.2],
]; // prettier-ignore
export function stock(G) {
  for (const [kind, x, y, z] of STOCK) spawnPickup(G, { x, y, z }, kind);
}

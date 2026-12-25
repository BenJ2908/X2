// Everything in Battery Six that moves or can be used. hang() puts it all there, as it stands before anybody has come up
// the hill, and returns it: the beats, their skips and the tour only ever talk to this.
import * as D from '../../gfx/decks/works.js';
import { layGun, spawnPickup } from '../../actors/pickups.js';
import { Battery } from '../../modes/turret/battery.js';
import { placeCard } from '../../world/card.js';
import { Lever, Toy } from '../../world/toys.js';
import { Spring, clamp, smooth } from '../../core/util.js';
import { Mover } from '../../world/mover.js';
import { addUse } from '../../world/script.js';
import { BAY, BELL, CAR, GUN, HOIST, LEDGE, LEN, LOW, MESS, SHAFT, SLATE, STAND, STOVE, TABLE, TOP } from './map.js';
import { CHIMNEY } from './outside.js';
import { people } from './people.js';
import { Seat } from './seat.js';

export function hang(S, L) {
  const W = (L.w3 = { S, L });
  W.six = L.six = new Battery(L, { rest: true });
  W.car = new D.Funicular(L, { at: CAR, len: LEN, open: 'bottom' });
  W.hoist = new D.Hoist(L, HOIST);
  W.lever = new Lever(L, {
    at: [STAND.at[0] - 0.16, STAND.at[1] + 1.05, STAND.at[2]],
    ry: STAND.ry,
    label: 'Pull the lever',
    locked: () => !W.freeable,
    onThrow: () => W.onLever?.(),
  });
  W.locker = locker(L, W);
  W.kettle = new Kettle(L);
  W.bell = new Bell(L);
  W.siege = new Siege(S, L, W);
  W.day = new Daylight(L);
  W.net = new Net(L);
  /** The chain runs again. now: as if it had been running for a while. */
  W.freed = (now) => {
    W.freeable = true;
    W.hoist.free();
    W.siege.on = false;
    if (now) return;
    S.sound('chain_free', W.lever.use.pos, { vol: 1 });
    S.sound('power_up', W.lever.use.pos, { vol: 0.5 });
  };
  W.tally = tally(L);
  W.seat = new Seat(S, L, W);
  people(S, L, W);
  for (const [kind, x, y, z] of STOCK) spawnPickup(S.G, { x, y, z }, kind);
  W.card = placeCard(S, L, LEDGE, { ry: Math.PI / 2 });
  into(L, 'mess', W.coat, W.tally);
  into(L, 'top', W.bell);
  into(L, 'shaft', W.locker, W.lever);
  return W;
}

/** What is lying about for the people who look. */
const STOCK = [
  ['tea', TABLE.at[0] - 0.1, 0.78, TABLE.at[2] - 0.75],
  ['tea', 7.0, SHAFT.y, 15.0],
  ['clapper', 5.4, 0, 15.6],
  ['clapper', 9.0, SHAFT.y, 8.6],
];

/** Things that never leave a room are drawn with it, and not from behind a shut door. */
export function into(L, cell, ...things) {
  const { group } = L.cells.get(cell);
  for (const t of things) {
    const root = t?.root || t?.m?.root || t?.body?.root;
    if (root) group.add(root);
  }
}

/** The green one, with the big brass thing in it. */
function locker(L, W) {
  const [lx, ly, lz] = D.lockerAt(BAY.green, BAY.n);
  const [x, y, z] = BAY.at;
  const door = new D.Hinged(L, {
    at: [x - lx, y + ly, z - lz],
    ry: BAY.ry,
    w: 0.45,
    h: 1.84,
    build: (b) => D.lockerDoor(b, { tint: 'bottle', n: 6 }),
    label: 'Open the green locker',
    locked: () => !W.lockerOn,
    onUse: () => W.onLocker?.(),
  });
  door.inside = { x: x - lx, y: y + 1.02, z: z - lz + 0.22, yaw: Math.PI / 2, pitch: 0.9 };
  return door;
}
/** What is in it. */
export const caster = (S, L, W, onTake) => layGun(S.G, 'bell', W.locker.inside, { n: 14, label: 'Take the bell-caster', onTake });

/** What is chalked on the slate by the stove once the tea is made. Until then there is nothing on it (place.js). */
function tally(L) {
  const t = new Toy(L, { at: SLATE.at, ry: -Math.PI / 2 });
  const words = t.face('TODAY: 21.\nNOT BAD\nFOR A GUESS.', { w: SLATE.w, h: SLATE.h, d: 0.036, ink: '#e4e0d0', paper: '#191b1b' });
  words.position.y = SLATE.h / 2;
  t.root.visible = false;
  return t;
}

/** The only kettle. It is on the stove, which is part of the building; this is what it does. */
class Kettle {
  constructor(L) {
    this.L = L;
    this.boil = this.k = 0.3;
    this.t = 0;
    this.flue = { x: CHIMNEY[0], y: CHIMNEY[1] + 0.3, z: CHIMNEY[2] };
    this.spout = { x: STOVE[0] - 0.12, y: 1.12, z: STOVE[2] + 0.16 };
    L.add(this);
  }
  update(dt) {
    this.k += (this.boil - this.k) * Math.min(1, dt * 0.5);
    const { fx, audio } = this.L.G;
    if ((this.t -= dt) <= 0) {
      this.t = 0.18;
      if (this.L.G.mode) fx?.smoke?.(this.flue, { n: 1, size: 0.5, life: 2.4, rise: 0.9, color: 0x6a5c54, alpha: 0.3 });
      fx?.smoke?.(this.spout, { n: 1, size: 0.06 + this.k * 0.14, life: 1.1, rise: 0.5 + this.k * 0.8, color: 0xe8eef0, alpha: 0.14 + this.k * 0.3 });
    }
    // an E, a bit sharp, and it wobbles at the end
    if (this.k > 0.72 && !this.loop) this.loop = audio?.loop?.('w3 kettle', 'kettle_e', this.spout, { vol: 0.1, range: 26 });
    this.loop?.set?.({ vol: clamp((this.k - 0.7) * 2.6) * 0.8, rate: 0.96 + this.k * 0.06 });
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

/** Very large. It rings when the car is in, and nobody up here has ever remarked on it. */
class Bell {
  constructor(L) {
    this.L = L;
    this.lean = new Spring(9, 0.55);
    this.m = new Mover(L, {
      at: BELL,
      build(b) {
        const p = [[0, 0.05], [0.16, 0.03], [0.21, -0.05], [0.24, -0.3], [0.3, -0.52], [0.42, -0.7], [0.45, -0.78], [0.4, -0.78], [0.27, -0.52], [0.2, -0.3], [0, -0.1]]; // prettier-ignore
        b.lathe('brass', { profile: p.reverse(), seg: 28, crease: 0.6 });
        b.cyl('iron', { at: [0, -0.86, 0], r: 0.03, h: 0.6, seg: 8, tint: 'ink' });
        b.sphere('iron', { at: [0, -0.86, 0], r: 0.075, seg: 10, rings: 8, tint: 'ink' });
        b.box('iron', { at: [0, 0.03, 0], size: [0.12, 0.14, 0.5], tint: 'ink', bevel: 0.02 });
      },
    });
    this.use = addUse(L, { pos: { x: BELL[0], y: 1.75, z: BELL[2] }, label: 'Ring it', reach: 2.1, cone: 0.5, fn: () => this.ring() });
    L.add(this);
  }
  get root() {
    return this.m.root;
  }
  ring() {
    const at = { x: BELL[0], y: BELL[1] - 0.6, z: BELL[2] };
    this.lean.v += 2.6;
    this.L.G.audio?.at?.('bell_great', at, { vol: 1, range: 40 });
    this.L.G.audio?.at?.('ring', at, { vol: 0.7, rate: 0.5, range: 40 });
  }
  update(dt) {
    this.m.root.rotation.z = this.lean.step(dt) * 0.5;
  }
  dispose() {}
}

/** While the gun has nothing in it, the moths have the glass to themselves: thuds from upstairs, and the lamps duck. */
class Siege {
  constructor(S, L, W) {
    Object.assign(this, { S, L, W, on: false, t: 2, k: 1 });
    this.want = 1;
    L.add(this);
  }
  update(dt) {
    const { S, L } = this;
    if (this.on && (this.t -= dt) <= 0) {
      this.t = 3.2 + L.rng() * 4.5;
      this.thud();
    }
    const goal = this.on ? 0.8 : 1;
    this.k += (goal - this.k) * Math.min(1, dt * 1.8);
    if (Math.abs(this.k - this.shown) < 0.004 && this.was === L.alert) return;
    this.was = L.alert;
    this.shown = this.k;
    // red alert turns every lamp down to a third. The shaft has work lamps, on a wire of their own: nobody fights what they
    // cannot see
    const own = L.alert === 'red' ? 1 : 0;
    S.power('shaft', this.k * (1 + own * 1.5));
    S.power('mess', (0.35 + 0.65 * this.k) * (1 + own * 0.5));
  }
  thud() {
    this.k = 0.4;
    this.S.sound('hull_hit', { x: 0, y: 3, z: 0 }, { vol: 0.9, rate: 0.7 + this.L.rng() * 0.25, range: 60 });
    this.S.shake(0.22);
  }
  dispose() {}
}

/** Nobody falls off Battery Six for long. */
class Net {
  constructor(L) {
    this.L = L;
    this.t = 0;
    L.add(this);
  }
  update(dt) {
    const { L } = this;
    const { player: P, state } = L.G;
    if (P.dead || state !== 'play') return;
    const cell = L.cellAt(P.pos.x, P.pos.y + 0.5, P.pos.z);
    if (P.grounded && cell && cell.name !== 'tine' && (this.t -= dt) < 0) {
      this.t = 0.25;
      this.last = this.safe;
      this.safe = P.pos.clone();
    }
    const [, cy, cz] = CAR;
    const room = cell?.name;
    const deep = room === 'tine' ? cy - 4.5 + Math.max(0, (cz - P.pos.z) / 2) : (room === 'low' ? LOW.y : SHAFT.y) - 1;
    if ((cell && P.pos.y > deep) || !this.safe) return;
    P.pos.copy(this.last || this.safe);
    P.vel.set(0, 0, 0);
    L.G.fx?.flashScreen?.(0.4);
  }
  dispose() {}
}

/**
 * There is one sun, and no roof stops it: without this it burns a white patch into every polished floor in the building. So it
 * goes in when the player does. Where nothing casts a shadow (the lowest tier) it stays low on the hill and on the gun-house
 * floor as well, until somebody sits down and has only sky in front of them.
 */
class Daylight {
  constructor(L) {
    this.L = L;
    this.full = L.sun?.intensity || 0;
    this.open = L.sun?.castShadow ? 1 : 0.12;
    this.warm = 4;
    L.add(this);
  }
  update() {
    const { sun, G } = this.L;
    if (!sun) return;
    const { z, x } = G.player.pos;
    const gun = x > MESS.x[1] ? 0 : 1 - smooth(clamp((z - GUN.r) / 2.4));
    const hill = smooth(clamp((z - TOP.z[1] + 1.6) / 1.6)) * (1 - smooth(clamp((z - LOW.z[0] + 1) / 1.4)));
    sun.intensity = this.full * (G.mode ? 1 : this.open * Math.max(gun, hill * 0.45)); // the car has a pale floor
    // a sun that has gone in casts no shadows, and drawing everything a second time to find that out is half the work. The
    // first frames do it all the same: they go by behind the loading card, and what they need is ready afterwards
    if (this.warm) this.warm--;
    if (sun.castShadow) sun.shadow.autoUpdate = this.warm > 0 || sun.intensity > 0;
  }
  dispose() {}
}

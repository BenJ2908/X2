// Everything in Battery Six that moves or can be used. hang() puts it all there, as it stands before anybody has come up
// the hill, and returns it: the beats, their skips and the tour only ever talk to this.
import * as D from '../../gfx/decks/works.js';
import { layGun } from '../../actors/pickups.js';
import { Battery } from '../../modes/turret/battery.js';
import { placeCard } from '../../world/card.js';
import { Lever } from '../../world/toys.js';
import { clamp } from '../../core/util.js';
import { BAY, CAR, HOIST, LEDGE, LEN, SHAFT, STAND, STOVE } from './map.js';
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
  W.seat = new Seat(S, L, W);
  people(S, L, W);
  W.card = placeCard(S, L, LEDGE, { ry: Math.PI / 2 });
  into(L, 'mess', W.kettle);
  into(L, 'shaft', W.locker, W.lever);
  return W;
}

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

/** The only kettle. It is on the stove, which is part of the building; this is what it does. */
class Kettle {
  constructor(L) {
    this.L = L;
    this.boil = this.k = 0.3;
    this.t = 0;
    this.spout = { x: STOVE[0] - 0.12, y: 1.12, z: STOVE[2] + 0.16 };
    L.add(this);
  }
  update(dt) {
    this.k += (this.boil - this.k) * Math.min(1, dt * 0.5);
    const { fx, audio } = this.L.G;
    if ((this.t -= dt) <= 0) {
      this.t = 0.18;
      fx?.smoke?.(this.spout, { n: 1, size: 0.06 + this.k * 0.14, life: 1.1, rise: 0.5 + this.k * 0.8, color: 0xe8eef0, alpha: 0.14 + this.k * 0.3 });
    }
    // an E, a bit sharp, and it wobbles at the end
    if (this.k > 0.72 && !this.loop) this.loop = audio?.loop?.('w3 kettle', 'kettle', this.spout, { vol: 0.1, range: 26 });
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

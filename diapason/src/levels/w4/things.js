// Everything in Watch Four that moves or can be used. hang() puts it all there as it stands before anybody has gone outside,
// and returns it: the beats, their skips and the tour only ever talk to this.
import * as THREE from 'three';
import * as D from '../../gfx/decks/works.js';
import { GUNS } from '../../gfx/guns.js';
import { placeCard } from '../../world/card.js';
import { addUse } from '../../world/script.js';
import { spawnPickup } from '../../actors/pickups.js';
import T from '../../story/lines/w4.js';
import { DoorLamp } from './bank.js';
import { AIR, CHAMBER, DECK, HUT, LOCK, MAST_AT, PLATE, ground, lean, point } from './map.js';
import { Mines } from './mines.js';
import { Part } from './part.js';
import { PEG } from './place.js';
import { hullSuit } from './props.js';
import { Pulse } from './pulse.js';
import { Scope } from './scope.js';
import { hinge } from './slates.js';
import { Suit } from './suit.js';

const { F } = LOCK;

export function hang(S, L) {
  hinge(L);
  const W = (L.w4 = { S, L, carrying: null, quiet: null, thrown: 0 });
  /** Can anybody be heard? Not in the field, until somebody has done something about it. */
  W.voice = () => !W.quiet?.in;
  W.outer = new D.Shutter(L, { at: [0, F, LOCK.z + 0.35], ry: Math.PI, w: 2.4, h: 2.5, n: 3, look: 'blast', id: 'outer' });
  for (const m of W.outer.leaves) m.mesh.castShadow = true; // or the sun comes in round people's knees
  W.inner = S.door('inner');
  W.suit = new Suit(S, L, W);
  W.peg = new Part(L, hullSuit, { at: PEG, ry: -Math.PI / 2, light: [-0.6, -0.9, 0] });
  W.mines = new Mines(S, L, W);
  W.pulse = new Pulse(S, L, W);
  W.pulse.onThrown = () => {
    if (!W.thrown++ && W.voice() && !L.G.touring) S.wait(1.8).then(() => S.talk(T.pulse_thrown));
  };
  W.lamp = new DoorLamp(L);
  W.plate = new Loose(L);
  W.reed = reed(L);
  W.scope = new Scope(S, L, W);
  W.mug = new Mug(S, L, W);
  kettle(S, L);
  flasks(L);
  const near = () => L.G.player.pos.distanceTo(W.mug.part.pos) < 3.2;
  // not on the run home: nobody stops to discuss a mug
  S.until(() => W.mug.going || (near() && W.voice() && !L.G.talk.now && S.beat !== 'back')).then(() => W.mug.going || S.talk(T.plain_hut));
  /** Suit on, lock gone through: as it is from the moment they are outside. */
  W.dressed = () => {
    W.peg.show(false);
    W.suit.wear(true);
    W.inner.set(0);
    W.inner.lock(true);
    W.outer.set(1);
  };
  /** Rounds left for the long reed. */
  W.rounds = () => {
    const a = L.G.weapons.ammo.reed;
    return a ? a.mag + a.spare : 0;
  };
  /** The long reed, and enough to put in it: they may have brought an empty one of their own. */
  W.arm = () => {
    W.reed.show(false);
    if (L.G.weapons.has('reed')) W.rounds() < 12 && L.G.weapons.give('reed', 24);
    else S.issue('reed', 24);
  };
  return W;
}

/** Air, and something hot: a flask stands beside every post but the first, and one by the rack at the top of the mast. */
function flasks(L) {
  for (const [x, z, ry] of AIR.slice(1)) {
    const [px, , pz] = point(x, z, ry, [0.62, 0, 0.45]);
    spawnPickup(L.G, { x: px, y: ground(px, pz) + 0.02, z: pz }, 'tea');
  }
  spawnPickup(L.G, { x: MAST_AT.x - 0.9, y: DECK + 0.02, z: MAST_AT.z - 2.3 }, 'tea');
}

/** The long reed on its rack at the top of the mast. */
function reed(L) {
  const [x, y, z] = D.MAST.rack;
  const at = [MAST_AT.x + x, DECK - 22 + y + 0.03, MAST_AT.z + z + 0.02];
  const p = new Part(L, (b) => GUNS.reed.build(b), { at, ry: Math.PI / 2, light: [0, 0.3, 0.6] });
  p.point = { x: at[0], y: at[1], z: at[2] + 0.1 };
  return p;
}

/** One plate that was never nailed down properly. It is a very good springboard. */
class Loose {
  constructor(L) {
    const [x, z, ry] = PLATE;
    Object.assign(this, { L, k: 0, v: 0, q: lean(x, z, new THREE.Quaternion()) });
    this.part = new Part(L, loosePlate, { at: point(x, z, ry, [0, 0.055, -WIDE[1] / 2]), q: this.q, ry });
    this.back = this.part.root.quaternion.clone().invert();
    L.add(this);
  }
  update(dt) {
    const P = this.L.G.player;
    const p = here.copy(P.pos).sub(this.part.pos).applyQuaternion(this.back);
    const on = P.grounded && Math.abs(p.x) < WIDE[0] / 2 && p.z > 0.1 && p.z < WIDE[1] && Math.abs(p.y) < 0.3;
    if (on && this.k < 0.05) {
      this.v = 7;
      P.vel.y = 5.6;
      P.grounded = false;
      this.L.G.audio?.at?.('metal_crash', this.part.pos, { vol: 0.45, rate: 0.8, range: 40 });
    }
    if (!this.v && !this.k) return;
    // up with you, and down again long before you are
    this.v -= dt * (this.k > 0 ? 13 : 0);
    this.k += this.v * dt;
    if (this.k <= 0) {
      this.k = 0;
      this.v = this.v < -1.2 ? -this.v * 0.35 : 0;
      this.L.G.audio?.at?.('land_soft', this.part.pos, { vol: 0.6, range: 24 });
    }
    this.part.mesh.rotation.x = -Math.min(1.1, this.k * 0.6);
  }
}
const WIDE = [2.3, 1.75];
const here = new THREE.Vector3();
/** Hinged along z = 0; the edge that jumps is the one toward you. */
function loosePlate(b) {
  const [w, d] = WIDE;
  b.box('hull', { at: [0, 0, d / 2], size: [w, 0.045, d], bevel: 0.014, tint: 'oxide' });
  for (const x of [-0.42, 0.42]) b.box('iron', { at: [x * w, -0.03, d / 2], size: [0.07, 0.05, d * 0.92], tint: 'ink' });
  // prettier-ignore
  for (const [x, z] of [[-1, 0.1], [1, 0.1], [-1, d - 0.12]]) b.cyl('brass', { at: [x * (w / 2 - 0.12), 0.02, z], r: 0.035,
    h: 0.022, seg: 6 });
}

const KETTLE = [-1.3, 1.02, -1.02]; // on the stove in the hut (works/hull-props.js)
/** Whoever was here last left it on. Seeing to it is the least you can do. */
function kettle(S, L) {
  const [x, y, z] = point(HUT.x, HUT.z, HUT.ry, KETTLE);
  const at = { x, y, z };
  addUse(L, {
    pos: at,
    label: 'See to the kettle',
    reach: 2.1,
    cone: 0.75,
    fn: () => {
      S.sound('kettle', at);
      S.wait(1.7).then(() => S.G.fx?.burst?.('steam_burst', { x, y: y + 0.12, z }, { r: 0.35, dir: { x: 0, y: 1, z: 0 } }));
    },
  });
}

/** A mug on the floor of the hut, the wrong way up. */
class Mug {
  constructor(S, L, W) {
    const q = lean(HUT.x, HUT.z, new THREE.Quaternion());
    const at = point(HUT.x, HUT.z, HUT.ry, [-0.55, 0.075, -0.35]);
    this.L = L;
    this.card = placeCard(S, L, at, { ry: HUT.ry, onFound: () => W.onCard?.() });
    this.card.root.visible = false;
    if (this.card.use) this.card.use.off = true;
    this.part = new Part(L, bucketMug, { at, q, ry: HUT.ry });
    this.lift = 0;
    const [x, y, z] = at;
    this.use = addUse(L, { pos: { x, y: y + 0.15, z }, label: 'Lift the mug', reach: 2.3, cone: 0.7, fn: () => this.up() });
    L.add(this);
  }
  up() {
    this.use.remove();
    this.going = true;
    this.L.G.audio?.play?.('cup');
    this.card.root.visible = true;
    if (this.card.use) this.card.use.off = false;
  }
  update(dt) {
    if (!this.going || this.lift >= 1) return;
    // up, and over on to its side beside the card; nothing falls very fast out here
    this.lift = Math.min(1, this.lift + dt / 1.1);
    const k = this.lift;
    const [x, y, z] = point(HUT.x, HUT.z, HUT.ry, [-0.55 - 0.42 * k, 0.075 + Math.sin(Math.PI * k) * 0.42 + 0.115 * k, -0.35 + 0.1 * k]);
    this.part.root.position.set(x, y, z);
    this.part.mesh.rotation.z = (k * Math.PI) / 2;
  }
}
/** The size of a mug that is meant to last a shift. Mouth down. */
function bucketMug(b) {
  // prettier-ignore
  b.lathe('enamel', { tint: 'cream', seg: 22, crease: 0.6, profile: [[0.128, 0], [0.136, 0.005], [0.13, 0.016], [0.122, 0.03],
    [0.117, 0.2], [0.104, 0.222], [0, 0.226]] });
  b.lathe('enamel', { tint: 'slate', seg: 22, profile: [[0.1365, 0.001], [0.1375, 0.008], [0.131, 0.018]] }); // prettier-ignore
  // prettier-ignore
  b.tube('enamel', { tint: 'cream', r: 0.012, radial: 8, path: [[0.116, 0.05, 0], [0.19, 0.06, 0], [0.2, 0.13, 0], [0.16, 0.18, 0],
    [0.112, 0.17, 0]] });
}

export const CHAMBER_MID = [0, F, (CHAMBER.z[0] + CHAMBER.z[1]) / 2];
export const feet = (x, z) => ({ x, y: ground(x, z), z });

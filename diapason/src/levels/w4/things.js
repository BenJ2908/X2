// Everything in Watch Four that moves or can be used. hang() puts it all there as it stands before anybody has gone outside,
// and returns it: the beats, their skips and the tour only ever talk to this.
import * as THREE from 'three';
import * as D from '../../gfx/decks/works.js';
import { GUNS } from '../../gfx/guns.js';
import { placeCard } from '../../world/card.js';
import { addUse } from '../../world/script.js';
import { CHAMBER, DECK, HUT, LOCK, MAST_AT, ground, lean, point } from './map.js';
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
  const W = (L.w4 = { S, L, carrying: null });
  W.outer = new D.Shutter(L, { at: [0, F, LOCK.z + 0.35], ry: Math.PI, w: 2.4, h: 2.5, n: 3, look: 'blast', id: 'outer' });
  W.inner = S.door('inner');
  W.suit = new Suit(S, L, W);
  W.peg = new Part(L, hullSuit, { at: PEG, ry: -Math.PI / 2, light: [-0.6, -0.9, 0] });
  W.mines = new Mines(S, L, W);
  W.pulse = new Pulse(S, L, W);
  W.reed = reed(L);
  W.scope = new Scope(S, L, W);
  W.mug = new Mug(S, L, W);
  /** Suit on, lock gone through: as it is from the moment they are outside. */
  W.dressed = () => {
    W.peg.show(false);
    W.suit.wear(true);
    W.inner.set(0);
    W.inner.lock(true);
    W.outer.set(1);
  };
  W.arm = () => {
    W.reed.show(false);
    S.issue('reed', 24);
  };
  return W;
}

/** The long reed on its rack at the top of the mast. */
function reed(L) {
  const [x, y, z] = D.MAST.rack;
  const at = [MAST_AT.x + x, DECK - 22 + y + 0.03, MAST_AT.z + z + 0.02];
  const p = new Part(L, (b) => GUNS.reed.build(b), { at, ry: Math.PI / 2, light: [0, 0.3, 0.6] });
  p.point = { x: at[0], y: at[1], z: at[2] + 0.1 };
  return p;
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
  b.lathe('enamel', { tint: 'cream', seg: 22, crease: 0.6, profile: [[0.128, 0], [0.136, 0.005], [0.13, 0.016], [0.122, 0.03], [0.117, 0.2], [0.104, 0.222], [0, 0.226]] }); // prettier-ignore
  b.lathe('enamel', { tint: 'slate', seg: 22, profile: [[0.1365, 0.001], [0.1375, 0.008], [0.131, 0.018]] }); // prettier-ignore
  b.tube('enamel', { tint: 'cream', r: 0.012, radial: 8, path: [[0.116, 0.05, 0], [0.19, 0.06, 0], [0.2, 0.13, 0], [0.16, 0.18, 0], [0.112, 0.17, 0]] }); // prettier-ignore
}

export const CHAMBER_MID = [0, F, (CHAMBER.z[0] + CHAMBER.z[1]) / 2];
export const feet = (x, z) => ({ x, y: ground(x, z), z });

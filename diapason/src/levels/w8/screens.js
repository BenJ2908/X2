// Folding screens: felt in an ivory frame, stood about the bridge so that people can hear themselves think. They stop a good deal, and then
// they do not. The Grand walks through them, stamps them flat and shoots them to pieces, so the room is barer at every movement.
import * as THREE from 'three';
import { ModelBuilder } from '../../gfx/builder.js';
import { DESK } from './map.js';

const H = 2.05;
/** Angle about the desk, distance from it, floor. Clear of the steps, the desks and the way down the middle. */
const SPOTS = [
  [-0.2, 15.7, 1.35], [0.2, 15.7, 1.35], [-1.13, 14.3, 1.35], [1.13, 14.3, 1.35], [-0.95, 21.4, 2.7], [0.95, 21.4, 2.7],
  [-0.22, 23.4, 2.7], [0.22, 23.4, 2.7], [-1.72, 7, 0], [1.72, 7, 0], [-0.86, 7.4, 0], [0.86, 7.4, 0],
]; // prettier-ignore
const NOTICES = ['celadon', 'cream'];

export class Screens {
  constructor(L, front = { x: 0, z: -20.4 }) {
    this.L = L;
    const mats = L.G.engine.mats;
    this.geo = NOTICES.map((tint) => {
      const b = new ModelBuilder();
      model(b, tint);
      return b.geometry();
    });
    this.root = new THREE.Group();
    this.list = SPOTS.map(([a, r, y], i) => {
      const x = DESK[0] + Math.sin(a) * r;
      const z = DESK[2] + Math.cos(a) * r;
      return new Screen(this, i, x, y, z, Math.atan2(x - front.x, z - front.z), mats);
    });
    L.add(this);
  }
  /** Whatever stands within r of a point goes over, away from it. */
  topple(at, r) {
    for (const s of this.list) if (!s.down && Math.hypot(s.x - at.x, s.z - at.z) < r) s.fall(at);
  }
  /** The one somebody has just been sheltering behind has done all it can. */
  spent(p) {
    let best = null;
    for (const s of this.list)
      if (!s.down && Math.hypot(s.x - p.x, s.z - p.z) < (best ? best.d : 3.4)) best = { s, d: Math.hypot(s.x - p.x, s.z - p.z) };
    if (best) best.s.due = 0.5;
  }
  update(dt) {
    for (const s of this.list) s.update(dt);
  }
  dispose() {
    for (const s of this.list) s.dispose();
    for (const g of this.geo) g.dispose();
  }
}

class Screen {
  constructor(set, i, x, y, z, ry, mats) {
    const { L } = set;
    Object.assign(this, { set, L, i, x, y, z, ry, down: false, t: 0, lean: 0, rate: 0 });
    this.u = mats.actorUniforms();
    this.mat = mats.actor(this.u, {});
    this.mesh = new THREE.Mesh(set.geo[i % 2], this.mat);
    this.mesh.name = 'screens';
    this.mesh.rotation.order = 'YXZ';
    this.mesh.position.set(x, y, z);
    this.mesh.rotation.y = ry;
    set.root.add(this.mesh);
    const c = Math.cos(ry);
    const s = Math.sin(ry);
    this.target = {
      pos: new THREE.Vector3(x, y + 1.1, z),
      r: 0.3,
      hp: 190,
      surf: 'felt',
      onHit: (h, g) => {
        if (h.by === L.G.player) g.hp += h.dmg * 0.8; // yours do it less harm: it is easy to hit what you are standing behind
        this.shiver = 1;
      },
      onBreak: (h) => this.fall(h.by?.pos || h.from || { x: 0, z: -20 }),
    };
    this.col = L.phys.addDynamic({ type: 'box', c: [x, y + H / 2, z], h: [1.2, H / 2, 0.13], ax: [[c, 0, -s], [0, 1, 0], [s, 0, c]], surf: 'felt' }); // prettier-ignore
    this.col.target = this.target;
    L.targets.push(this.target);
    L.nav?.block(`screen${i}`, [x - 0.9, y - 0.4, z - 0.9, x + 0.9, y + 1.8, z + 0.9], true);
  }
  fall(from) {
    if (this.down) return;
    this.down = true;
    this.target.off = true;
    const { G } = this.L;
    // over backwards, away from whatever did it
    const away = Math.sin(this.ry) * (this.x - from.x) + Math.cos(this.ry) * (this.z - from.z);
    this.side = away >= 0 ? 1 : -1;
    this.rate = 0.6;
    this.free();
    G.audio?.at?.('metronome_break', this.target.pos, { range: 45, vol: 0.55, rate: 0.7 });
    G.fx.debris?.(this.target.pos, { n: 7, mat: 'wood', speed: 3.4 });
    G.fx.emitter?.('felt', this.target.pos, { x: Math.sin(this.ry) * this.side, y: 0.6, z: Math.cos(this.ry) * this.side }, { rate: 14, sec: 0.7, reach: 4 }); // prettier-ignore
  }
  free() {
    if (!this.col) return;
    this.L.phys.remove(this.col);
    this.L.nav?.block(`screen${this.i}`, null, false);
    this.col = null;
  }
  update(dt) {
    if (this.due > 0 && (this.due -= dt) <= 0) this.fall({ x: 0, z: -20.4 });
    if (this.down && this.lean < 1.5) {
      this.rate += dt * 7;
      this.lean = Math.min(1.5, this.lean + this.rate * dt);
      if (this.lean >= 1.5) {
        this.L.G.audio?.at?.('locker', this.target.pos, { range: 40, vol: 0.7, rate: 0.8 });
        this.L.G.fx.smoke?.({ x: this.x, y: this.y + 0.2, z: this.z }, { n: 5, size: 0.7, life: 1.4, soft: true, color: 0xd8cdb8 });
      }
    }
    this.shiver = Math.max(0, (this.shiver || 0) - dt * 4);
    this.mesh.rotation.x = this.lean * (this.side || 1) + Math.sin(this.shiver * 30) * 0.02 * this.shiver;
    this.mesh.position.y = this.y + (this.lean > 1 ? 0.05 : 0);
    this.L.light(this.u, this.x, this.y + 1.2, this.z);
  }
  dispose() {
    this.free();
    const t = this.L.targets.indexOf(this.target);
    if (t >= 0) this.L.targets.splice(t, 1);
    this.mat.dispose();
  }
}

/** Three leaves, the outer two folded forward a little, on brass feet, with somebody's notices pinned to the middle one. */
function model(b, tint) {
  const leaf = (w) => {
    b.box('felt', { at: [0, 0.16, 0], size: [w - 0.1, H - 0.26, 0.05], tint, bevel: 0 });
    for (const s of [-1, 1]) b.box('enamel', { at: [s * (w / 2 - 0.035), 0.08, 0], size: [0.07, H - 0.08, 0.09], tint: 0xcfc2a4, bevel: 0.015 });
    for (const y of [0.08, 0.92, H - 0.09]) b.box('enamel', { at: [0, y, 0], size: [w - 0.12, 0.09, 0.08], tint: 0xcfc2a4, bevel: 0 });
    for (const s of [-1, 1]) b.sphere('brass', { at: [s * (w / 2 - 0.035), 0.04, 0], r: 0.045, seg: 6, rings: 3 });
  };
  leaf(0.94);
  for (const s of [-1, 1]) b.at({ x: s * 0.47, ry: s * 0.42 }, () => b.at({ x: s * 0.4 }, () => leaf(0.8)));
  for (const [x, y, r] of [[-0.18, 1.4, 0.05], [0.14, 1.5, -0.08], [0.2, 1.16, 0.03]]) // prettier-ignore
    for (const s of [-1, 1]) b.box('cloth', { at: [x * s, y, s * 0.03], rot: [0, 0, r], size: [0.2, 0.27, 0.004], tint: 'cream', bevel: 0 });
}

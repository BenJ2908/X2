// The range beside the workbench: five enamel plates that ring, a row of pie tins, and all the ammunition you like.
//
// Hands are down everywhere else in the Great. Coming in brings them up with every gun full; going out puts them down again and gives
// back exactly what you came with, so nobody can use the place to stock up.
import * as THREE from 'three';
import { ModelBuilder } from '../../gfx/builder.js';
import { RANGE } from './rooms.js';

/** The five plates, left to right from the counter: how far down, how far across, how high, and the note in semitones above A. */
const PLATES = [
  { x: 18.0, z: -21.7, y: 1.75, up: 0, tint: 'oxblood' },
  { x: 20.4, z: -21.0, y: 1.95, up: 2, tint: 'mustard' },
  { x: 19.0, z: -20.3, y: 1.5, up: 5, tint: 'bottle' },
  { x: 22.4, z: -19.5, y: 1.9, up: 7, tint: 'celadon' },
  { x: 23.8, z: -18.75, y: 1.62, up: 9, tint: 'coral' },
];
const TINS = [-22.35, -21.98, -21.6];
const R = 0.24;
const TOP = 2.96;

const _q = new THREE.Quaternion();
const Z = new THREE.Vector3(0, 0, 1);

export class Range {
  constructor(S, L) {
    this.S = S;
    this.L = L;
    this.G = L.G;
    this.inside = false;
    this.run = [];
    const mats = L.G.engine.mats;
    this.root = new THREE.Group();
    L.cells.get('range').group.add(this.root);
    const mesh = (fn, x, y, z) => {
      const u = mats.actorUniforms();
      const mb = new ModelBuilder();
      fn(mb);
      const m = new THREE.Mesh(mb.geometry(), mats.actor(u, {}));
      m.position.set(x, y, z);
      this.root.add(m);
      L.light(u, x - 0.3, Math.min(y, 1.9), z);
      return m;
    };
    this.plates = PLATES.map((p) => {
      const m = mesh((b) => plate(b, p), p.x, TOP, p.z);
      const q = { p, m, a: 0, v: 0 };
      q.pos = new THREE.Vector3(p.x, p.y, p.z);
      L.addTarget({ pos: q.pos, r: R, hp: 1e9, surf: 'metal', onHit: () => this.rang(q) });
      return q;
    });
    this.tins = TINS.map((z, i) => {
      const m = mesh(tin, 21.1, 1.056, z);
      const q = { m, z, i, fall: 0, home: m.position.clone() };
      q.target = L.addTarget({ pos: new THREE.Vector3(21.1, 1.17, z), r: 0.12, hp: 1e9, surf: 'metal', onHit: () => this.knock(q) });
      return q;
    });
    L.add(this);
  }
  dispose() {
    for (const m of this.root.children) m.geometry.dispose();
  }
  rang(q) {
    const { G } = this;
    q.v += 5.2;
    G.audio.play('bell_plate', { at: q.pos, rate: 2 ** (q.p.up / 12), vol: 0.7 });
    const n = PLATES.findIndex((p) => p === q.p);
    this.run = n === this.run.length ? [...this.run, n] : n === 0 ? [0] : [];
    if (this.run.length < PLATES.length) return;
    this.run = [];
    this.S.wait(0.5).then(() => G.audio.play('applause', { vol: 0.5, at: { x: RANGE.x[0] - 2, y: 1.6, z: -20.5 } }));
    this.S.toast('Up the scale, in order. Somebody in the hall clapped');
  }
  knock(q) {
    if (q.fall) return;
    q.fall = 0.001;
    q.spin = Math.random() < 0.5 ? -1 : 1;
    this.G.audio.play('bell_plate', { at: q.home, rate: 2.6 + q.i * 0.3, vol: 0.35 });
  }
  update(dt) {
    const P = this.G.player.pos;
    const inside = P.x > RANGE.x[0] + 0.7 && P.x < RANGE.x[1] && P.z > RANGE.z[0] && P.z < RANGE.z[1] && P.y < 2.5;
    if (inside !== this.inside) this._door(inside);
    if (!this.L.cells.get('range').visible) return;
    if (inside) this._fill(dt);
    for (const q of this.plates) {
      if (!q.v && !q.a) continue;
      q.v += (-q.a * 42 - q.v * 1.1) * dt;
      q.a += q.v * dt;
      if (Math.abs(q.a) + Math.abs(q.v) < 0.004) q.a = q.v = 0;
      q.m.rotation.z = q.a * 0.2;
      const l = TOP - q.p.y;
      q.pos.set(q.p.x + Math.sin(q.a * 0.2) * l, TOP - Math.cos(q.a * 0.2) * l, q.p.z);
    }
    for (const q of this.tins) this._tin(q, dt);
  }
  /** Off the shelf backwards, a while on the floor, and somebody has put it back. */
  _tin(q, dt) {
    if (!q.fall) return;
    q.fall += dt;
    const t = q.fall;
    const y = Math.max(0.02, q.home.y + 1.4 * t - 4.9 * t * t);
    q.target.off = true;
    if (t > 3.4) {
      q.fall = 0;
      q.target.off = false;
      q.m.position.copy(q.home);
      q.m.quaternion.identity();
      return;
    }
    const k = Math.min(t, 0.75);
    q.m.position.set(q.home.x + k * 1.9, y, q.home.z + k * 0.3 * q.spin);
    if (y > 0.02) q.m.quaternion.copy(_q.setFromAxisAngle(Z, -t * 9 * 1));
  }
  _door(inside) {
    const W = this.G.weapons;
    this.inside = inside;
    if (inside) {
      this.kit = W.snapshot();
      W.stow(false);
      if (!W.guns.size) W.give('carbine', 99); // visitors are lent one
      this.S.hint('Everything is loaded. The plates are in order, left to right, if you feel like a tune.', 6);
    } else {
      if (this.kit) W.restore(this.kit);
      this.kit = null;
      W.stow(true);
    }
  }
  /** The boxes behind the counter never seem to go down. */
  _fill(dt) {
    if ((this.wait = (this.wait || 0) - dt) > 0) return;
    this.wait = 0.5;
    const W = this.G.weapons;
    for (const k of W.guns) if (W.ammo[k]) W.ammo[k].spare = W.def(k).most ?? W.ammo[k].spare;
  }
}

/** Hung from the ceiling on two rods. Origin at the hook, face toward the counter (-x). */
function plate(b, p) {
  const l = TOP - p.y;
  for (const s of [-1, 1]) b.box('brass', { at: [0, -l + R * 0.9, s * R * 0.62], size: [0.012, l - R * 0.9, 0.012], bevel: 0 });
  b.at({ y: -l, rz: Math.PI / 2 }, () => {
    b.lathe('enamel', {
      profile: [
        [0, -0.012],
        [R, -0.012],
        [R + 0.012, 0],
        [R, 0.016],
        [R * 0.8, 0.026],
        [0, 0.03],
      ],
      seg: 22,
      tint: p.tint,
      gloss: 0.7,
    });
    b.lathe('enamel', {
      at: [0, 0.027, 0],
      profile: [
        [R * 0.56, 0],
        [R * 0.54, 0.006],
        [0, 0.007],
      ],
      seg: 18,
      tint: 'ivory',
    });
    b.lathe('brass', {
      at: [0, 0.03, 0],
      profile: [
        [R * 0.16, 0],
        [R * 0.12, 0.014],
        [0, 0.018],
      ],
      seg: 12,
    });
  });
}
function tin(b) {
  b.at({ y: 0.11, rz: Math.PI / 2 }, () =>
    b.lathe('steel', {
      profile: [
        [0, 0.004],
        [0.085, 0.004],
        [0.108, 0.034],
        [0.114, 0.034],
        [0.09, 0],
        [0, 0],
      ],
      seg: 16,
      gloss: 0.9,
    }),
  );
}

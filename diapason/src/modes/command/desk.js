// The wind: four sliders on a brass stand by your left hand. Twelve measures between them, so pushing one up brings another down.
//
//   const D = new Desk(L, table);   D.pose(place)   where it stands, from frame() below
//   D.rise = 1                      come up from under the edge (0 goes away again)
//   D.at(point) -> 0..3 or -1       which slider a point on its face belongs to;  D.value(point) -> 0..12
//   D.pull = { k, v } or null       the one in somebody's hand and how far it has been pulled
//   D.update(dt, wind)              the numbers it should show;  D.hint = k runs a light up that column
import * as THREE from 'three';
import { ModelBuilder } from '../../gfx/builder.js';
import { clamp, damp } from '../../core/util.js';
import { MEASURES, USES } from './plan.js';
import { WORDS } from './pieces.js';
import { Quads } from './table.js';

const SPACE = 0.148; // from one slider to the next
const LOW = -0.162; // where a knob stands at nought
const STEP = 0.0308; // one measure
const WIDE = 0.64;
const HALF = Math.PI / 2;
const cx = (k) => (k - 1.5) * SPACE;
const COLOR = [[1, 0.27, 0.14], [1, 0.6, 0.15], [0.34, 0.92, 0.68], [0.9, 0.82, 0.62]]; // prettier-ignore
const CAP = [0xb8452f, 0xd9a03a, 0x6fae97, 0xe6dcc3];

const m4 = new THREE.Matrix4();
const v3 = new THREE.Vector3();
const col = new THREE.Color();

/** The board, the rails, the pipes. Faces +z. */
function board(b) {
  b.box('walnut', { at: [0, -0.32, -0.02], size: [WIDE, 0.64, 0.036], bevel: 0.012, tint: 0xb98a62 });
  for (const [x, y, w, h] of [
    [0, 0.312, WIDE + 0.008, 0.014],
    [0, -0.326, WIDE + 0.008, 0.014],
    [-WIDE / 2, -0.32, 0.014, 0.64],
    [WIDE / 2, -0.32, 0.014, 0.64],
  ])
    // prettier-ignore
    b.box('brass', { at: [x, y, -0.018], size: [w, h, 0.044], bevel: 0.004, gloss: 2, tint: 0xa8854c });
  for (const sx of [-1, 1])
    for (const sy of [-0.302, 0.292]) b.sphere('brass', { at: [sx * 0.302, sy - 0.006, -0.002], r: 0.006, seg: 8, rings: 4, sz: 0.5 });
  for (let k = 0; k < 4; k++) {
    const x = cx(k);
    const top = LOW + MEASURES * STEP;
    b.box('enamel', { at: [x, LOW - 0.022, -0.001], size: [0.064, top - LOW + 0.044, 0.005], tint: 0x0d1210, gloss: 0.5, bevel: 0.001 });
    for (const s of [-1, 1]) {
      b.box('brass', { at: [x + s * 0.0345, LOW - 0.026, 0.001], size: [0.006, top - LOW + 0.052, 0.013], bevel: 0.002, gloss: 2, tint: 0x8a6a3a });
      for (let i = 0; i <= MEASURES; i++) {
        const l = i % 3 ? 0.007 : 0.013;
        b.box('enamel', {
          at: [x + s * (0.041 + l / 2), LOW + i * STEP - 0.001, -0.0005],
          size: [l, i % 3 ? 0.0018 : 0.003, 0.002],
          tint: 0xf1e8d2,
          bevel: 0,
        });
      }
    }
    // each has its pipe, and the pipes are all one pipe
    b.cyl('brass', { at: [x, -0.296, 0.012], r: 0.0095, h: 0.03, seg: 10, gloss: 0.7 });
    b.lathe('brass', {
      at: [x, -0.27, 0.012],
      profile: [
        [0.0095, 0],
        [0.0135, 0.002],
        [0.0135, 0.008],
        [0.0095, 0.01],
      ],
      seg: 12,
    });
    // enamel button with a picture on it
    b.lathe('enamel', {
      at: [x, 0.258, -0.001],
      rot: [HALF, 0, 0],
      tint: CAP[k],
      gloss: 0.7,
      profile: [
        [0.0315, 0],
        [0.0305, 0.004],
        [0.027, 0.0066],
        [0, 0.0068],
      ],
      seg: 22,
    });
    b.lathe('brass', {
      at: [x, 0.258, -0.001],
      rot: [HALF, 0, 0],
      profile: [
        [0.035, 0],
        [0.0345, 0.0035],
        [0.031, 0.0045],
      ],
      seg: 22,
    });
  }
  b.tube('brass', {
    path: [
      [-0.27, -0.298, 0.012],
      [0.27, -0.298, 0.012],
    ],
    r: 0.011,
    radial: 9,
    caps: true,
    gloss: 0.7,
  });
  for (const s of [-1, 1]) b.sphere('brass', { at: [s * 0.27, -0.312, 0.012], r: 0.0145, seg: 10, rings: 6 });
  // the stand goes down behind and takes hold of the table
  b.tube('brass', {
    path: [
      [0, -0.1, -0.03],
      [0, -0.24, -0.075],
      [0.05, -0.62, -0.13],
      [0.09, -0.9, -0.2],
    ],
    r: 0.017,
    radial: 10,
    bend: 0.1,
    seg: 0.05,
  });
  b.box('brass', { at: [0, -0.16, -0.036], size: [0.12, 0.12, 0.02], bevel: 0.005 });
}
const saddle = (b) => {
  b.box('brass', { at: [0, -0.021, 0.006], size: [0.116, 0.042, 0.018], bevel: 0.006, gloss: 0.7 });
  for (const s of [-1, 1]) {
    b.cyl('brass', { at: [s * 0.052, -0.019, 0.022], r: 0.0095, h: 0.038, seg: 12, bevel: 0.003, gloss: 0.6 });
    for (let i = -2; i <= 2; i++) b.box('brass', { at: [s * 0.052, i * 0.0066 - 0.0008, 0.0225], size: [0.0205, 0.0016, 0.0205], bevel: 0 });
  }
};
const cap = (b) => b.box('enamel', { at: [0, -0.0195, 0.02], size: [0.072, 0.039, 0.014], bevel: 0.005, tint: 0xffffff, gloss: 0.6 });

export class Desk {
  constructor(L, table) {
    const { mats } = L.G.engine;
    this.L = L;
    this.table = table;
    this.root = new THREE.Group();
    this.root.name = 'wind';
    this.home = { p: new THREE.Vector3(), down: new THREE.Vector3(), s: 1 };
    this.u = mats.actorUniforms();
    this.mat = mats.actor(this.u, { weave: false });
    this.geos = [];
    const model = (fn, mat = this.mat, n = 0) => {
      const b = new ModelBuilder();
      fn(b);
      const g = b.geometry();
      this.geos.push(g);
      const m = n ? new THREE.InstancedMesh(g, mat, n) : new THREE.Mesh(g, mat);
      m.frustumCulled = false;
      this.root.add(m);
      return m;
    };
    model(board);
    this.pips = model((b) => b.box('glowing', { at: [0, -0.5, 0], size: [1, 1, 1], tint: 0xffffff, power: 4, bevel: 0 }), this.mat, 48);
    this.saddles = model(saddle, this.mat, 4);
    this.caps = model(cap, this.mat, 4);
    this.digits = new Quads(table.map, 12); // numbers, names, pictures
    this.root.add(this.digits.mesh);
    this.x = [3, 3, 3, 3]; // where the knobs are
    this.v = [0, 0, 0, 0];
    this.said = [3, 3, 3, 3];
    this.lit = new Float32Array(48);
    this.warm = [0, 0, 0, 0];
    this.knob = [0, 1, 2, 3].map(() => new THREE.Vector3());
    this.plane = new THREE.Plane();
    this.rise = 0;
    this.up = 0;
    this.pull = null;
    this.hint = -1;
    this.over = -1;
    this.t = 0;
    for (let k = 0; k < 4; k++)
      for (let i = 0; i < MEASURES; i++)
        this.pips.setMatrixAt(k * 12 + i, m4.makeScale(0.05, 0.0225, 0.005).setPosition(cx(k), LOW + (i + 0.5) * STEP, 0.0055));
    for (let i = 0; i < 48; i++) this.pips.setColorAt(i, col.setRGB(0, 0, 0));
    table.root.add(this.root);
  }
  /** place: { p, q, s } in the table's frame (see frame()). */
  pose(place) {
    this.home.p.copy(place.p);
    this.home.s = place.s;
    this.root.quaternion.copy(place.q);
    this.root.scale.setScalar(place.s);
    this.home.down
      .set(0, -1, 0)
      .applyQuaternion(place.q)
      .multiplyScalar(place.s * 1.05);
    v3.copy(place.p);
    this.table.root.localToWorld(v3);
    this.L.light(this.u, v3.x, v3.y, v3.z);
  }
  _local(p) {
    return this.root.worldToLocal(v3.copy(p));
  }
  at(point) {
    if (!point) return -1;
    const q = this._local(point);
    if (q.y < LOW - 0.1 || q.y > LOW + MEASURES * STEP + 0.05) return -1;
    const k = Math.round(q.x / SPACE + 1.5);
    return k >= 0 && k < 4 ? k : -1;
  }
  value(point) {
    return clamp((this._local(point).y - LOW) / STEP, 0, MEASURES);
  }
  /** A place on slider k in the room, for a hand to take hold of. */
  spot(k, n, out = new THREE.Vector3()) {
    return this.root.localToWorld(out.set(cx(k), LOW + n * STEP, 0.03));
  }
  /** Returns how many notches went by, for the noise. */
  update(dt, wind) {
    this.t += dt;
    this.up = damp(this.up, this.rise, this.rise ? 5.5 : 8, dt);
    this.root.visible = this.up > 0.004;
    this.root.position.copy(this.home.p).addScaledVector(this.home.down, 1 - this.up);
    this.root.updateMatrixWorld();
    v3.set(0, 0, 0.02);
    this.plane.normal.set(0, 0, 1).transformDirection(this.root.matrixWorld);
    this.plane.setFromNormalAndCoplanarPoint(this.plane.normal, this.root.localToWorld(v3));
    let notches = 0;
    const steps = Math.max(1, Math.ceil(dt / 0.012));
    for (let k = 0; k < 4; k++) {
      const mine = this.pull && this.pull.k === k;
      let want = wind[k];
      if (mine) {
        // it follows the hand but likes to sit in a notch
        const n = Math.round(this.pull.v);
        const f = this.pull.v - n;
        want = clamp(n + Math.sign(f) * Math.pow(Math.abs(f) * 2, 1.7) * 0.5, 0, MEASURES);
      }
      const h = dt / steps;
      for (let i = 0; i < steps; i++) {
        this.v[k] += ((want - this.x[k]) * (mine ? 1500 : 300) - this.v[k] * (mine ? 62 : 22)) * h;
        this.x[k] += this.v[k] * h;
      }
      if (this.x[k] < -0.12 || this.x[k] > MEASURES + 0.12) {
        this.x[k] = clamp(this.x[k], -0.12, MEASURES + 0.12);
        this.v[k] *= -0.3;
      }
      const n = Math.round(this.x[k]);
      if (n !== this.said[k]) notches += Math.abs(n - this.said[k]);
      this.said[k] = n;
      this.warm[k] = damp(this.warm[k], this.over === k || mine ? 1 : 0, 10, dt);
      const y = LOW + this.x[k] * STEP;
      const s = 1 + this.warm[k] * 0.05;
      this.saddles.setMatrixAt(k, m4.makeScale(s, s, 1).setPosition(cx(k), y, mine ? -0.002 : 0));
      this.caps.setMatrixAt(k, m4);
      const c = col.set(CAP[k]);
      const f = 0.86 + this.warm[k] * 0.5;
      this.caps.setColorAt(k, c.multiplyScalar(f));
      this.digits.set(
        k,
        _p.set(cx(k), y, (mine ? -0.002 : 0) + 0.0346),
        _a.set(0.0262 * s, 0, 0),
        _b.set(0, 0.0162 * s, 0),
        this.table.sheet.at[`n${wind[k]}`],
        0.8,
      );
      const lit = this.hint === k ? 0.85 + 0.35 * Math.sin(this.t * 7) : 0.62 + this.warm[k] * 0.25;
      this.digits.set(
        4 + k,
        _p.set(cx(k), -0.237, 0.0014),
        _a.set(0.07, 0, 0),
        _b.set(0, 0.0192, 0),
        this.table.sheet.at[WORDS[k]],
        lit,
        lit * 0.96,
        lit * 0.85,
      );
      this.digits.set(8 + k, _p.set(cx(k), 0.258, 0.0076), _a.set(0.0205, 0, 0), _b.set(0, 0.0205, 0), this.table.sheet.at[`icon${k}`], 0.72);
      this._column(k, dt);
      this.root.localToWorld(this.knob[k].set(cx(k), y, 0.03));
    }
    this.saddles.instanceMatrix.needsUpdate = this.caps.instanceMatrix.needsUpdate = true;
    this.caps.instanceColor.needsUpdate = this.pips.instanceColor.needsUpdate = true;
    this.digits.flush();
    return notches;
  }
  _column(k, dt) {
    const c = COLOR[k];
    for (let i = 0; i < MEASURES; i++) {
      const j = k * 12 + i;
      const on = i + 0.5 < this.x[k] ? 1 : 0;
      this.lit[j] = damp(this.lit[j], on, on ? 26 : 12, dt);
      let f = 0.02 + this.lit[j] * (0.62 + this.warm[k] * 0.2);
      if (this.hint === k && !on) f += 0.55 * Math.pow(clamp(1 - Math.abs(((this.t * 9) % 15) - i) / 3), 2);
      this.pips.setColorAt(j, col.setRGB(c[0] * f, c[1] * f, c[2] * f));
    }
  }
  dispose() {
    this.root.removeFromParent();
    for (const g of this.geos) g.dispose();
    this.root.traverse((o) => o.isInstancedMesh && o.dispose());
    this.digits.dispose();
    this.mat.dispose();
  }
}
const _p = new THREE.Vector3();
const _a = new THREE.Vector3();
const _b = new THREE.Vector3();

// ---- where everything goes on this shape of window ----------------------------------------------------------------------------------
/**
 * Camera and desk for a window of W by H pixels, in the table's frame: { pos, look, fov (as View.to wants it), desk: { p, q, s },
 * scale (of the counters), upright }. The chart fills what the desk leaves over.
 */
export function frame(W, H) {
  const a = W / H;
  const upright = a < 1.08;
  const P0 = upright ? [0, 2.4, 1.46] : [0, 1.36, 1.86];
  const T0 = upright ? [0, 0, 0.67] : [-0.37, 0, 0.13];
  // hold the width of the view, so that narrower windows step back and never cut the chart
  const base = upright ? 0.418 : Math.tan((26 * Math.PI) / 180) * 1.72;
  const tan = upright ? base / a : a < 1.72 ? base / a : Math.tan((26 * Math.PI) / 180);
  const pos = new THREE.Vector3(...P0);
  const look = new THREE.Vector3(...T0);
  const f = look.clone().sub(pos).normalize();
  const r = f
    .clone()
    .cross(_p.set(0, 1, 0))
    .normalize();
  const u = r.clone().cross(f);
  const k = H / 2 / tan; // pixels to a metre, one metre off
  const w = upright ? Math.min(W * 0.9, H * 0.36) : Math.min(W * 0.272, H * 0.54);
  const mx = upright ? W / 2 : w / 2 + Math.max(18, W * 0.026);
  const my = upright ? H - w / 2 - H * 0.018 : H - w / 2 - Math.max(14, H * 0.045);
  const d = upright ? 1.7 : 1.2;
  const dir = f
    .clone()
    .addScaledVector(r, (mx - W / 2) / k)
    .addScaledVector(u, (H / 2 - my) / k);
  const p = pos.clone().addScaledVector(dir, d);
  // it faces you, and leans back a little like anything on a desk
  const z = f.clone().multiplyScalar(-0.75).addScaledVector(dir, -0.25).addScaledVector(u, 0.16).normalize();
  const x = u.clone().cross(z).normalize();
  const y = z.clone().cross(x);
  const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
  const deg = (Math.atan(tan) * 360) / Math.PI;
  const mid = k / pos.length();
  return {
    pos,
    look,
    fov: a < 1 ? deg / (1.25 - 0.25 * a) : deg,
    desk: { p, q, s: (w * d) / k / WIDE },
    scale: clamp(330 / mid, 1.3, 1.9),
    upright,
    px: mid,
  };
}

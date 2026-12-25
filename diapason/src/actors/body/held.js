// What people carry. Gun meshes are shared by everyone who carries the same kind; this file also says where the gun goes.
// The gun leads and both hands follow it, so it never slides about in anyone's grip.
import * as THREE from 'three';
import { ModelBuilder } from '../../gfx/builder.js';
import { GUNS } from '../../gfx/guns.js';
import { clamp, damp, lerp } from '../../core/util.js';
import { PROPS } from './props.js';
import { I } from './rig.js';
import { turnFrom, turnTo } from './skeleton.js';

const made = new Map();

/** Shared model of a gun or a hand prop: { geometry, def, prop }. */
export function heldModel(kind, detail = 1) {
  const key = kind + detail;
  let m = made.get(key);
  if (m) return m;
  const prop = !GUNS[kind];
  const def = GUNS[kind] || PROPS[kind];
  if (!def) return null;
  const b = new ModelBuilder({ detail });
  def.build(b);
  m = { kind, geometry: b.geometry(), def, prop };
  made.set(key, m);
  return m;
}

/** Where a gun is held, relative to the right shoulder, in the chest's axes: [right, up, forward, yaw left, pitch up, roll]. */
const HOLD = {
  low: [-0.045, -0.335, 0.2, 0.62, -0.52, 0.12],
  one: [0.03, -0.42, 0.13, 0.1, -0.85, 0],
  run: [-0.03, -0.36, 0.21, 0.98, 0.5, 0.25],
  lap: [-0.06, -0.36, 0.23, 1.32, 0.02, 0.5],
  load: [-0.1, -0.2, 0.3, 0.35, 0.42, 0.5],
  hip: [0.0, -0.36, 0.1, 0.06, 0, 0],
};
const N = 6;

export class Held {
  constructor(b) {
    this.b = b;
    this.kind = null;
    this.def = null;
    this.mesh = null;
    this.prop = false;
    this.P = new Float32Array(3); // grip, body space
    this.R = new Float32Array(9); // its turn
    this.kick = 0; // recoil, 0..1 or so
    this.kickV = 0;
    this.swayX = 0; // the muzzle lags behind a turning body
    this.swayV = 0;
    this.at = new Float32Array(HOLD.low);
    this.loose = false; // knocked out of the hand
    // turns that carry a hand from rest to a grip
    this.gripR = { w: 0, R: new Float32Array(9) };
    this.gripL = { w: 0, R: new Float32Array(9) };
    this.tR = new Float32Array(3);
    this.tL = new Float32Array(3);
    this._yaw = 0;
  }
  set(kind, material) {
    if (kind === this.kind) return;
    this.clear();
    const d = this.b.detail;
    const m = kind ? heldModel(kind, d) : null;
    if (!m) return;
    Object.assign(this, { kind, def: m.def, prop: m.prop, loose: false });
    this.mesh = new THREE.Mesh(m.geometry, material);
    this.mesh.matrixAutoUpdate = false;
    this.mesh.castShadow = this.b.skin.castShadow;
    this.mesh.frustumCulled = false; // it is where its owner is; the owner decides
    this.b.root.add(this.mesh);
  }
  clear() {
    this.mesh?.removeFromParent();
    this.mesh = this.kind = this.def = null;
  }
  get gun() {
    return this.mesh && !this.prop && !this.loose;
  }
  fire() {
    this.kickV += 13;
  }

  /** Springs that belong to the gun. */
  update(dt, yaw) {
    const n = Math.max(1, Math.ceil(dt / 0.012));
    const h = dt / n;
    for (let i = 0; i < n; i++) {
      this.kickV += (-this.kick * 260 - this.kickV * 21) * h;
      this.kick += this.kickV * h;
    }
    let d = yaw - this._yaw;
    if (d > Math.PI) d -= Math.PI * 2;
    if (d < -Math.PI) d += Math.PI * 2;
    this._yaw = yaw;
    if (Math.abs(d) < 1) this.swayX = clamp(this.swayX - d * 0.55, -0.3, 0.3);
    this.swayX = damp(this.swayX, 0, 6, dt);
  }

  /** Decide the gun's place for this moment. Needs the chest and the shoulders to be solved already. */
  place() {
    const { b, at } = this;
    const { aimW: a, loading: q } = b;
    const run = b.gait.run * (1 - a);
    const one = b.claimed[0] * (1 - a);
    for (let i = 0; i < N; i++) {
      let v = lerp(HOLD.low[i], HOLD.run[i], run);
      v = lerp(v, HOLD.one[i], one * (1 - run * 0.5));
      v = lerp(v, HOLD.lap[i], b.lap);
      at[i] = lerp(v, HOLD.load[i], q);
    }
    if (b.shove) {
      // a push with the flat of it
      const s = Math.abs(b.shove);
      at[0] = lerp(at[0], -0.02, s);
      at[1] = lerp(at[1], -0.12, s);
      at[2] = lerp(at[2], 0.2 + 0.24 * Math.max(0, b.shove), s);
      at[3] = lerp(at[3], 1.25, s);
      at[4] = lerp(at[4], 0.25, s);
      at[5] = lerp(at[5], 0, s);
    }
    this._carried();
    if (a > 0.001) this._aimed(a);
    this._grips();
  }
  /** Carried: rides on the chest. */
  _carried() {
    const { b, at, P, R } = this;
    const { sk } = b;
    const c = I.chest * 9;
    const Q = sk.R;
    const t = b.t;
    const s = I.armR * 3;
    const w = b.gait;
    const bob = w.walk * 0.012 * Math.sin(w.phase * Math.PI * 4);
    const x = at[0] * t;
    const y = (at[1] + bob) * t;
    const z = -at[2] * t;
    for (let k = 0; k < 3; k++) P[k] = sk.P[s + k] + Q[c + k * 3] * x + Q[c + k * 3 + 1] * y + Q[c + k * 3 + 2] * z;
    // only half of the chest's lean gets into the gun
    turnFrom(R, 0, -1, -at[4] - bob * 2 - this.kick * 0.12, at[3] + b.chestYaw * 0.8 + this.swayX, at[5]);
  }
  /** Aimed: the stock is in the shoulder and the barrel is where the eyes are. */
  _aimed(a) {
    const { b, P, R } = this;
    const { sk } = b;
    const t = b.t;
    const long = this.def.muzzle[2] < -0.31;
    const yaw = b.aimYaw + this.swayX * 0.25;
    const pitch = b.aimPitch + this.kick * 0.09;
    const T = _r;
    turnFrom(T, 0, -1, -pitch, yaw, 0);
    // from the shoulder, along the barrel
    const s = I.armR * 3;
    const x = (long ? -0.06 : -0.13) * t;
    const y = (long ? 0.03 : 0.1) * t;
    const z = -((long ? 0.27 : 0.4) - this.kick * 0.045) * t;
    for (let k = 0; k < 3; k++) {
      const v = sk.P[s + k] + T[k * 3] * x + T[k * 3 + 1] * y + T[k * 3 + 2] * z;
      P[k] = lerp(P[k], v, a);
    }
    for (let i = 0; i < 9; i++) R[i] = lerp(R[i], T[i], a);
    square(R);
  }
  /** Hands onto it: wrists back from the grip, palms against it. */
  _grips() {
    const { b, def, P, R } = this;
    const { limbs } = b;
    const h = b.rig.hand;
    // right: fingers forward and a little down, palm to the left
    const g = this.gripR;
    axis(R, 0.0, -0.3, -0.954, _d);
    axis(R, -1, 0, 0, _p);
    turnTo(g.R, 0, _d[0], _d[1], _d[2], _p[0], _p[1], _p[2], limbs.R.handRest);
    g.w = 1 - b.claimed[1];
    // the grip sits in the palm
    point(P, R, 0, 0.006, 0.012, this.tR);
    for (let k = 0; k < 3; k++) this.tR[k] -= _d[k] * 0.076 * h + _p[k] * 0.034 * h;
    // left: from underneath, or round the other hand for short guns
    const l = this.gripL;
    const L = def.left;
    const near = Math.abs(L[2]) < 0.08;
    if (near) {
      axis(R, 0.62, -0.25, -0.74, _d);
      axis(R, 0.72, 0.1, 0.68, _p);
    } else {
      axis(R, 0.66, 0.25, -0.71, _d);
      axis(R, 0.35, 0.86, 0.3, _p);
    }
    // square the palm to the fingers
    const k = _p[0] * _d[0] + _p[1] * _d[1] + _p[2] * _d[2];
    let n = 0;
    for (let i = 0; i < 3; i++) {
      _p[i] -= _d[i] * k;
      n += _p[i] * _p[i];
    }
    n = Math.sqrt(n);
    for (let i = 0; i < 3; i++) _p[i] /= n;
    turnTo(l.R, 0, _d[0], _d[1], _d[2], _p[0], _p[1], _p[2], limbs.L.handRest);
    l.w = 1 - b.claimed[0];
    point(P, R, L[0] - (near ? 0.02 : 0), L[1] - (near ? 0.02 : 0.006), L[2], this.tL);
    if (b.loading > 0) this._load(l);
    for (let i = 0; i < 3; i++) this.tL[i] -= _d[i] * 0.07 * h + _p[i] * 0.036 * h;
  }
  /** The left hand goes to the belt and back to the breech. */
  _load(l) {
    const { b, tL, P, R } = this;
    const q = b.loading;
    const { sk } = b;
    const h = I.hips * 3;
    point(P, R, -0.03, 0.05, -0.09, _q);
    const u = b.loadPull;
    const t = b.t;
    _q[0] = lerp(_q[0], sk.P[h] - 0.17 * t, u);
    _q[1] = lerp(_q[1], sk.P[h + 1] + 0.05 * t, u);
    _q[2] = lerp(_q[2], sk.P[h + 2] - 0.1 * t, u);
    for (let i = 0; i < 3; i++) tL[i] = lerp(tL[i], _q[i], q);
    l.w *= 1 - q * 0.7;
  }

  /** Put the mesh where it belongs, after the arms are done. */
  settle() {
    const m = this.mesh;
    if (!m || this.loose) return;
    if (this.prop) this._inHand();
    writeMatrix(m.matrix, this.P, this.R);
  }
  /** On the floor: it goes where a loose piece says. */
  lie(piece, off) {
    for (let k = 0; k < 3; k++) this.P[k] = piece.x[k] - off[k];
    writeMatrix(this.mesh.matrix, this.P, piece.R);
  }
  /** Props simply sit in the hand: y is up along the thumb, -z the way the fingers point. */
  _inHand() {
    const { b, P, R, def } = this;
    const S = def.left ? b.limbs.L : b.limbs.R;
    const Q = b.sk.R;
    const o = S.hand * 9;
    const d = S.down;
    const p = S.pad;
    // columns: right = -palm (right hand), up = thumb side, back = -fingers
    const s = -S.s;
    for (let k = 0; k < 3; k++) {
      const r = o + k * 3;
      const f = Q[r] * d[0] + Q[r + 1] * d[1] + Q[r + 2] * d[2];
      const q = (Q[r] * p[0] + Q[r + 1] * p[1] + Q[r + 2] * p[2]) * s;
      R[k * 3] = q;
      R[k * 3 + 2] = -f;
    }
    R[1] = R[5] * R[6] - R[8] * R[3];
    R[4] = R[8] * R[0] - R[2] * R[6];
    R[7] = R[2] * R[3] - R[5] * R[0];
    const h = b.rig.hand;
    const at = def.at || ZERO;
    for (let k = 0; k < 3; k++) {
      P[k] = b.sk.P[S.hand * 3 + k] - R[k * 3 + 2] * 0.07 * h + R[k * 3] * s * 0.034 * h;
      P[k] += R[k * 3] * at[0] + R[k * 3 + 1] * at[1] + R[k * 3 + 2] * at[2];
    }
  }
  /** A point given in the gun's own space, in the body's space. */
  point(p, out) {
    return point(this.P, this.R, p[0], p[1], p[2], out);
  }
}
const ZERO = [0, 0, 0];
const _d = [0, 0, 0];
const _p = [0, 0, 0];
const _q = [0, 0, 0];
const _r = new Float32Array(9);

function axis(R, x, y, z, out) {
  const l = Math.hypot(x, y, z);
  for (let k = 0; k < 3; k++) out[k] = (R[k * 3] * x + R[k * 3 + 1] * y + R[k * 3 + 2] * z) / l;
  return out;
}
function point(P, R, x, y, z, out) {
  for (let k = 0; k < 3; k++) out[k] = P[k] + R[k * 3] * x + R[k * 3 + 1] * y + R[k * 3 + 2] * z;
  return out;
}
/** Make a blended turn a proper one again. */
export function square(R, o = 0) {
  let x = R[o + 2];
  let y = R[o + 5];
  let z = R[o + 8];
  let l = Math.hypot(x, y, z) || 1;
  x /= l;
  y /= l;
  z /= l;
  let a = R[o + 1];
  let b = R[o + 4];
  let c = R[o + 7];
  const k = a * x + b * y + c * z;
  a -= x * k;
  b -= y * k;
  c -= z * k;
  l = Math.hypot(a, b, c) || 1;
  a /= l;
  b /= l;
  c /= l;
  R[o + 2] = x;
  R[o + 5] = y;
  R[o + 8] = z;
  R[o + 1] = a;
  R[o + 4] = b;
  R[o + 7] = c;
  R[o] = b * z - c * y;
  R[o + 3] = c * x - a * z;
  R[o + 6] = a * y - b * x;
}
export function writeMatrix(m, P, R, s = 1) {
  const e = m.elements;
  e[0] = R[0] * s;
  e[1] = R[3] * s;
  e[2] = R[6] * s;
  e[4] = R[1] * s;
  e[5] = R[4] * s;
  e[6] = R[7] * s;
  e[8] = R[2] * s;
  e[9] = R[5] * s;
  e[10] = R[8] * s;
  e[12] = P[0];
  e[13] = P[1];
  e[14] = P[2];
  e[3] = e[7] = e[11] = 0;
  e[15] = 1;
}

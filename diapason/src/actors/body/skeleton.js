// Bones as flat arrays: a turn (3x3) and a place for each, in the body's own space (forward -z, right +x).
// At rest every turn is the identity, so the skin matrix of a bone is simply [turn | place - turn * rest place].
import * as THREE from 'three';
import { I, NB, UP } from './rig.js';

const SIZE = 16; // 16 x 16 texels hold 64 bones of four texels each

/** m[i] = m[p] * (yaw, then bow forward, then roll to the right). */
export function turnFrom(m, i, p, bow, yaw, roll) {
  const cy = Math.cos(yaw);
  const sy = Math.sin(yaw);
  const cx = Math.cos(bow);
  const sx = -Math.sin(bow);
  const cz = Math.cos(roll);
  const sz = -Math.sin(roll);
  // Ry * Rx * Rz
  const a0 = cy * cz + sy * sx * sz;
  const a1 = -cy * sz + sy * sx * cz;
  const a2 = sy * cx;
  const a3 = cx * sz;
  const a4 = cx * cz;
  const a5 = -sx;
  const a6 = -sy * cz + cy * sx * sz;
  const a7 = sy * sz + cy * sx * cz;
  const a8 = cy * cx;
  const o = i * 9;
  if (p < 0) {
    m[o] = a0;
    m[o + 1] = a1;
    m[o + 2] = a2;
    m[o + 3] = a3;
    m[o + 4] = a4;
    m[o + 5] = a5;
    m[o + 6] = a6;
    m[o + 7] = a7;
    m[o + 8] = a8;
    return;
  }
  const q = p * 9;
  for (let r = 0; r < 9; r += 3) {
    const x = m[q + r];
    const y = m[q + r + 1];
    const z = m[q + r + 2];
    m[o + r] = x * a0 + y * a3 + z * a6;
    m[o + r + 1] = x * a1 + y * a4 + z * a7;
    m[o + r + 2] = x * a2 + y * a5 + z * a8;
  }
}
/** m[i] = m[p] * (turn by `a` about the unit axis x, y, z). */
export function turnAbout(m, i, p, x, y, z, a) {
  const c = Math.cos(a);
  const s = Math.sin(a);
  const t = 1 - c;
  const a0 = t * x * x + c;
  const a1 = t * x * y - s * z;
  const a2 = t * x * z + s * y;
  const a3 = t * x * y + s * z;
  const a4 = t * y * y + c;
  const a5 = t * y * z - s * x;
  const a6 = t * x * z - s * y;
  const a7 = t * y * z + s * x;
  const a8 = t * z * z + c;
  const o = i * 9;
  const q = p * 9;
  for (let r = 0; r < 9; r += 3) {
    const u = m[q + r];
    const v = m[q + r + 1];
    const w = m[q + r + 2];
    m[o + r] = u * a0 + v * a3 + w * a6;
    m[o + r + 1] = u * a1 + v * a4 + w * a7;
    m[o + r + 2] = u * a2 + v * a5 + w * a8;
  }
}
/** m[i] = [d, p, d x p] * transpose([d0, p0, d0 x p0]): the turn that carries one pair of unit axes to another. */
export function turnTo(m, i, dx, dy, dz, px, py, pz, r) {
  const nx = dy * pz - dz * py;
  const ny = dz * px - dx * pz;
  const nz = dx * py - dy * px;
  const o = i * 9;
  for (let k = 0; k < 3; k++) {
    m[o + k] = dx * r[k] + px * r[3 + k] + nx * r[6 + k];
    m[o + 3 + k] = dy * r[k] + py * r[3 + k] + ny * r[6 + k];
    m[o + 6 + k] = dz * r[k] + pz * r[3 + k] + nz * r[6 + k];
  }
}
/** Rows [d0, p0, d0 x p0] for turnTo, squared up. */
export function restAxes(d, p) {
  const l = Math.hypot(...d);
  const a = d.map((v) => v / l);
  const k = a[0] * p[0] + a[1] * p[1] + a[2] * p[2];
  let b = p.map((v, i) => v - a[i] * k);
  const n = Math.hypot(...b);
  b = b.map((v) => v / n);
  return Float32Array.from([...a, ...b, a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]);
}

export class Skeleton {
  constructor(rig) {
    this.rig = rig;
    this.B = rig.B;
    this.R = new Float32Array(NB * 9);
    this.P = new Float32Array(NB * 3);
    this.S = null; // thickness per bone, only while something is deflating: [across, along] pairs handled by fall.js
    for (let i = 0; i < NB; i++) this.R[i * 9] = this.R[i * 9 + 4] = this.R[i * 9 + 8] = 1;
    this.P.set(rig.B);
    this.boneMatrices = new Float32Array(SIZE * SIZE * 4);
    this.boneTexture = new THREE.DataTexture(this.boneMatrices, SIZE, SIZE, THREE.RGBAFormat, THREE.FloatType);
    this.bones = []; // three asks how many there are
    this.squash = 1; // flattens everything toward the floor (heaps of felt)
    this.floor = 0;
    this.write();
  }
  /** Put a bone where its parent carries it, moved by (x, y, z) in the parent's space. */
  place(i, x = 0, y = 0, z = 0) {
    const p = UP[i];
    const { B, P, R } = this;
    const a = B[i * 3] - B[p * 3] + x;
    const b = B[i * 3 + 1] - B[p * 3 + 1] + y;
    const c = B[i * 3 + 2] - B[p * 3 + 2] + z;
    const o = p * 9;
    P[i * 3] = P[p * 3] + R[o] * a + R[o + 1] * b + R[o + 2] * c;
    P[i * 3 + 1] = P[p * 3 + 1] + R[o + 3] * a + R[o + 4] * b + R[o + 5] * c;
    P[i * 3 + 2] = P[p * 3 + 2] + R[o + 6] * a + R[o + 7] * b + R[o + 8] * c;
  }
  /** Place and turn relative to the parent. */
  joint(i, bow, yaw, roll, x, y, z) {
    this.place(i, x, y, z);
    turnFrom(this.R, i, UP[i], bow, yaw, roll);
  }
  /** Same turn as another bone. */
  copy(i, j) {
    const R = this.R;
    for (let k = 0; k < 9; k++) R[i * 9 + k] = R[j * 9 + k];
  }
  /** World (body space) position of a point given in the rest pose near bone i. */
  point(i, x, y, z, out) {
    const { B, P, R } = this;
    const a = x - B[i * 3];
    const b = y - B[i * 3 + 1];
    const c = z - B[i * 3 + 2];
    const o = i * 9;
    out[0] = P[i * 3] + R[o] * a + R[o + 1] * b + R[o + 2] * c;
    out[1] = P[i * 3 + 1] + R[o + 3] * a + R[o + 4] * b + R[o + 5] * c;
    out[2] = P[i * 3 + 2] + R[o + 6] * a + R[o + 7] * b + R[o + 8] * c;
    return out;
  }
  /**
   * Two-bone reach from bone a's place to a target. Turns a (and its elbow or knee c) so the middle joint leans toward the pole.
   * r = rest axes [limb direction, pole, side]. Returns how far the target was out of reach, in metres.
   */
  reach(a, c, tx, ty, tz, polx, poly, polz, l1, l2, r) {
    const { P, R } = this;
    const ax = P[a * 3];
    const ay = P[a * 3 + 1];
    const az = P[a * 3 + 2];
    let dx = tx - ax;
    let dy = ty - ay;
    let dz = tz - az;
    const len = Math.hypot(dx, dy, dz) || 1e-6;
    dx /= len;
    dy /= len;
    dz /= len;
    const max = (l1 + l2) * 0.9985;
    const min = Math.abs(l1 - l2) + 0.03;
    const d = Math.min(max, Math.max(min, len));
    // side axis of the bending plane
    let nx = dy * polz - dz * poly;
    let ny = dz * polx - dx * polz;
    let nz = dx * poly - dy * polx;
    let nl = Math.hypot(nx, ny, nz);
    if (nl < 1e-4) {
      nx = 1;
      ny = 0;
      nz = 0;
      nl = 1;
    }
    nx /= nl;
    ny /= nl;
    nz /= nl;
    const cos = Math.min(1, Math.max(-1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d)));
    const sin = Math.sqrt(1 - cos * cos);
    // the pole, squared to the line of reach
    const qx = ny * dz - nz * dy;
    const qy = nz * dx - nx * dz;
    const qz = nx * dy - ny * dx;
    const ux = dx * cos + qx * sin;
    const uy = dy * cos + qy * sin;
    const uz = dz * cos + qz * sin;
    turnTo(R, a, ux, uy, uz, ny * uz - nz * uy, nz * ux - nx * uz, nx * uy - ny * ux, r);
    const mx = ax + ux * l1;
    const my = ay + uy * l1;
    const mz = az + uz * l1;
    P[c * 3] = mx;
    P[c * 3 + 1] = my;
    P[c * 3 + 2] = mz;
    let vx = ax + dx * d - mx;
    let vy = ay + dy * d - my;
    let vz = az + dz * d - mz;
    const vl = Math.hypot(vx, vy, vz) || 1e-6;
    vx /= vl;
    vy /= vl;
    vz /= vl;
    turnTo(R, c, vx, vy, vz, ny * vz - nz * vy, nz * vx - nx * vz, nx * vy - ny * vx, r);
    return len - d;
  }
  /** Fill the texture the vertex shader reads. */
  write() {
    const { B, P, R, S, boneMatrices: M, squash, floor } = this;
    for (let i = 0; i < NB; i++) {
      const o = i * 9;
      const q = i * 16;
      const x = B[i * 3];
      const y = B[i * 3 + 1];
      const z = B[i * 3 + 2];
      let r0 = R[o];
      let r1 = R[o + 1];
      let r2 = R[o + 2];
      let r3 = R[o + 3];
      let r4 = R[o + 4];
      let r5 = R[o + 5];
      let r6 = R[o + 6];
      let r7 = R[o + 7];
      let r8 = R[o + 8];
      if (S) {
        const a = S[i * 3];
        const b = S[i * 3 + 1];
        const c = S[i * 3 + 2];
        r0 *= a;
        r3 *= a;
        r6 *= a;
        r1 *= b;
        r4 *= b;
        r7 *= b;
        r2 *= c;
        r5 *= c;
        r8 *= c;
      }
      let py = P[i * 3 + 1] - (r3 * x + r4 * y + r5 * z);
      if (squash !== 1) {
        r3 *= squash;
        r4 *= squash;
        r5 *= squash;
        py = floor + (py - floor) * squash;
      }
      M[q] = r0;
      M[q + 1] = r3;
      M[q + 2] = r6;
      M[q + 3] = 0;
      M[q + 4] = r1;
      M[q + 5] = r4;
      M[q + 6] = r7;
      M[q + 7] = 0;
      M[q + 8] = r2;
      M[q + 9] = r5;
      M[q + 10] = r8;
      M[q + 11] = 0;
      M[q + 12] = P[i * 3] - (r0 * x + r1 * y + r2 * z);
      M[q + 13] = py;
      M[q + 14] = P[i * 3 + 2] - (r6 * x + r7 * y + r8 * z);
      M[q + 15] = 1;
    }
    this.boneTexture.needsUpdate = true;
  }
  // what three expects of a skeleton
  update() {}
  computeBoneTexture() {
    return this;
  }
  dispose() {
    this.boneTexture.dispose();
  }
}

/** A skinned mesh that takes its bones from the class above and adds nothing per frame. */
export class Skin extends THREE.SkinnedMesh {
  constructor(geometry, material, skeleton) {
    super(geometry, material);
    this.bindMode = 'detached';
    this.skeleton = skeleton;
    this.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.95, 0), 1.35);
    this.boundingBox = new THREE.Box3(new THREE.Vector3(-1.3, -0.3, -1.3), new THREE.Vector3(1.3, 2.3, 1.3));
  }
  computeBoundingSphere() {}
  computeBoundingBox() {}
  updateMatrixWorld(force) {
    THREE.Object3D.prototype.updateMatrixWorld.call(this, force);
  }
}
export { I, NB };

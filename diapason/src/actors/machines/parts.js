// Small things that several machines wear: wax seals, stitching, tufted buttons, coil springs, rivets.
import * as THREE from 'three';
import { TAU } from '../../core/util.js';
import { TINT, shade } from './rig.js';

const _x = new THREE.Vector3();
const _y = new THREE.Vector3();
const _z = new THREE.Vector3();
const _m = new THREE.Matrix4();
const _e = new THREE.Euler();

/** Euler angles (as `rot` wants them) that point +y along `up` and +z as near as possible to `out`. */
export function facing(up, out = [0, 0, 1]) {
  _y.set(...up).normalize();
  _x.crossVectors(_y, _z.set(...out));
  if (_x.lengthSq() < 1e-8) _x.crossVectors(_y, _z.set(0.31, 0.2, 0.93));
  _x.normalize();
  _z.crossVectors(_x, _y);
  _e.setFromRotationMatrix(_m.makeBasis(_x, _y, _z), 'YXZ');
  return [_e.x, _e.y, _e.z];
}

/**
 * Running stitch along a line on a surface. pts: [[x,y,z, nx,ny,nz], …] with the way out of the cloth at each point.
 * o: { len, gap, w, tint, loop }
 */
export function stitches(b, pts, { len = 0.02, gap = 0.012, w = 0.004, tint = TINT.thread, loop = false } = {}) {
  if (b.lod < 1) return; // too fine to see from far away
  const P = loop ? [...pts, pts[0]] : pts;
  const run = [0];
  for (let i = 1; i < P.length; i++) run.push(run[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1], P[i][2] - P[i - 1][2]));
  const total = run[run.length - 1];
  const n = Math.max(1, Math.round(total / (len + gap)));
  let k = 0;
  const at = (s) => {
    while (k < P.length - 2 && run[k + 1] < s) k++;
    const t = (s - run[k]) / (run[k + 1] - run[k] || 1);
    return P[k].map((v, q) => v + (P[k + 1][q] - v) * t);
  };
  for (let i = 0; i < n; i++) {
    const s = ((i + 0.5) * total) / n;
    const a = at(Math.max(0, s - len / 2));
    const c = at(Math.min(total, s + len / 2));
    const dir = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    b.box('cloth', {
      at: [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2, (a[2] + c[2]) / 2],
      rot: facing(dir, a.slice(3)),
      size: [w, Math.hypot(...dir), w * 0.9],
      center: true,
      bevel: 0,
      skip: 'z-',
      tint,
    });
  }
}

/** Ring of stitches round a lathe-like shape. at(angle) returns [x,y,z,nx,ny,nz]. */
export function stitchRing(b, at, o = {}, n = 36) {
  const pts = [];
  for (let i = 0; i < n; i++) pts.push(at((TAU * i) / n));
  stitches(b, pts, { ...o, loop: true });
}

/**
 * A wax seal pressed on +y at the origin of the current frame: a puddle with a thick uneven rim and the mark of the Quiet in
 * the middle, which is the sign for a bar's rest. o: { r, tails: how far its ribbons hang (toward +z), seed }
 */
export function waxSeal(b, { r = 0.05, tails = 0, seed = 1, tint = TINT.wax } = {}) {
  if (tails)
    for (const k of [-1, 1]) {
      const w = r * 0.34;
      const L = tails * (k > 0 ? 1 : 0.8);
      b.extrude('cloth', {
        at: [k * r * 0.3, r * 0.05, r * 0.3],
        rot: [Math.PI / 2, 0, k * -0.16],
        d: r * 0.05,
        bevel: 0,
        tint: TINT.thread,
        shape: [
          [-w, L],
          [-w, 0],
          [w, 0],
          [w, L],
          [0, L - w],
        ],
      });
    }
  const lump = (p) => {
    const a = Math.atan2(p.z, p.x);
    const k = Math.hypot(p.x, p.z) / r;
    const wob = 0.09 * Math.sin(a * 3 + seed) + 0.055 * Math.sin(a * 5 + seed * 2.7) + 0.03 * Math.sin(a * 9 + seed);
    const f = 1 + wob * Math.max(0, k - 0.55) * 2.2;
    p.x *= f;
    p.z *= f;
  };
  b.bend(lump, () =>
    b.lathe('enamel', {
      tint,
      gloss: 0.85,
      seg: 18,
      crease: 0.95,
      profile: [
        [r * 0.99, 0],
        [r * 1.02, r * 0.07],
        [r * 0.95, r * 0.17],
        [r * 0.8, r * 0.2],
        [r * 0.7, r * 0.16],
        [r * 0.66, r * 0.1],
        [0, r * 0.1],
      ],
    }),
  );
  if (b.lod < 1) return;
  const mark = (x, z, w, d) => b.box('enamel', { at: [x, r * 0.08, z], size: [w, r * 0.07, d], bevel: r * 0.02, tint: shade(tint, 1.5), gloss: 0.8 });
  mark(0, -r * 0.08, r * 0.92, r * 0.07);
  mark(0, r * 0.06, r * 0.46, r * 0.2);
}

/** A coil spring from y0 up to y1 round the y axis. */
export function coil(b, { y0, y1, r, wire, turns = 6, per = 8, mat = 'steel', tint = TINT.steel, r2 = r, radial = 5 }) {
  const path = [];
  const n = Math.round(turns * per);
  for (let i = 0; i <= n; i++) {
    const a = (TAU * i) / per;
    const t = i / n;
    const R = r + (r2 - r) * t;
    path.push([Math.cos(a) * R, y0 + (y1 - y0) * t, Math.sin(a) * R]);
  }
  b.tube(mat, { path, r: wire, bend: 0, radial, seg: 99, tint });
}

/**
 * The one glass eye the Quiet give everything: dark teal glass with a lit ring in it, looking toward -z from the origin.
 * The ring and the spark brighten with uGlow. o: { r, power }
 */
export function glassEye(b, { r = 0.04, power = 1, seg = 22 } = {}) {
  const cap = (k, from, to, tint, p, n = 3) => {
    const profile = [];
    for (let i = 0; i <= n; i++) {
      const a = to + ((from - to) * i) / n;
      profile.push([Math.sin(a) * r * k, Math.cos(a) * r * k]);
    }
    b.lathe('glowing', { rot: [-Math.PI / 2, 0, 0], seg, crease: 1.4, tint, power: p, gloss: 0.16, profile });
  };
  cap(1, 0.6, 1.75, [0.012, 0.1, 0.1], 0.7 * power, 5);
  cap(1.004, 0.34, 0.62, TINT.teal, 1.25 * power, 3);
  cap(1.002, 0, 0.36, [0.004, 0.03, 0.034], 0.4 * power, 2);
  const spark = (x, y, q, p) => {
    const z = -Math.sqrt(1 - x * x - y * y) * r * 1.01;
    b.sphere('glowing', {
      at: [x * r, y * r, z],
      rot: [-Math.PI / 2 + y, -x, 0],
      r: q * r,
      sy: 0.35,
      from: 0,
      seg: 9,
      rings: 3,
      tint: [0.8, 1, 0.97],
      power: p,
    });
  };
  spark(-0.33, 0.4, 0.15, 3);
  spark(0, 0, 0.1, 2.2 * power);
}

/** Round-headed rivet or screw standing on +y at `at` (or turned by rot). */
export function rivet(b, at, r = 0.008, rot = null, tint = TINT.brassOld) {
  if (b.lod < 1) return;
  b.sphere('brass', { at, rot, r, from: 0, to: Math.PI / 2, seg: 6, rings: 2, sy: 0.7, tint });
}

/**
 * A flat strap or ribbon along a path. side: the way its width runs, as a unit vector; its face looks toward side x direction
 * of travel, or the other way with flip. o: { side, w, t: thickness, tint, gloss, flip, both: has a back, notch: swallow tail }
 */
export function band(b, mat, path, { side, w, t = 0.008, tint, gloss, flip = false, both = false, notch = 0 }) {
  const pos = [];
  const nor = [];
  const idx = [];
  const add = (p, n) => {
    pos.push(...p);
    nor.push(...n);
    return pos.length / 3 - 1;
  };
  const tri = (i, j, k) => {
    const v = (q) => pos.slice(q * 3, q * 3 + 3);
    const [a, c, d] = [v(i), v(j), v(k)];
    _x.set(c[0] - a[0], c[1] - a[1], c[2] - a[2]).cross(_y.set(d[0] - a[0], d[1] - a[1], d[2] - a[2]));
    if (_x.dot(_z.fromArray(nor, i * 3)) < 0) idx.push(i, k, j);
    else idx.push(i, j, k);
  };
  const strip = (row, prev) => {
    if (prev) for (let k = 0; k < row.length - 1; k++) tri(prev[k], prev[k + 1], row[k + 1]) || tri(prev[k], row[k + 1], row[k]);
    return row;
  };
  const S = new THREE.Vector3(...side).normalize();
  const last = {};
  const n = path.length - 1;
  for (let i = 0; i <= n; i++) {
    const p = path[i];
    const a = path[Math.max(0, i - 1)];
    const c = path[Math.min(n, i + 1)];
    const N = new THREE.Vector3(c[0] - a[0], c[1] - a[1], c[2] - a[2]);
    const dir = N.clone().normalize();
    N.crossVectors(S, dir)
      .normalize()
      .multiplyScalar(flip ? -1 : 1);
    const at = (k, h) => {
      const back = i === n && k === 0 ? notch : 0;
      return [0, 1, 2].map((q) => p[q] + S.getComponent(q) * k * w * 0.5 + N.getComponent(q) * h - dir.getComponent(q) * back);
    };
    const m = N.toArray();
    const tilt = (k) => m.map((v, q) => v + S.getComponent(q) * k * 0.4);
    last.top = strip(
      [-1, 0, 1].map((k) => add(at(k, t), tilt(k))),
      last.top,
    );
    for (const k of [-1, 1]) {
      const out = S.toArray().map((v) => v * k);
      last[k] = strip([add(at(k, t), out), add(at(k, 0), out)], last[k]);
    }
    if (both) last.under = strip([-1, 0, 1].map((k) => add(at(k, 0), tilt(k).map((v) => -v))), last.under); // prettier-ignore
  }
  b.mesh(mat, { pos, nor, idx, tint, gloss });
}

/** Smooth line through points in space, n steps from each to the next. */
export function arch(pts, n = 5) {
  const out = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const [a, b, c, d] = [pts[Math.max(0, i - 1)], pts[i], pts[i + 1], pts[Math.min(pts.length - 1, i + 2)]];
    for (let k = 0; k < n; k++) {
      const t = k / n;
      out.push(
        b.map(
          (_, q) =>
            0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t ** 3),
        ),
      );
    }
  }
  out.push(pts[pts.length - 1]);
  return out;
}

/** Points where a tufted cushion is pulled in, and how it bulges between them: use with rb.bend. */
export function tufts(spots, { r, depth, top }) {
  return (p) => {
    if (p.y < top) return;
    let near = 1e9;
    let next = 1e9;
    for (const s of spots) {
      const d = Math.hypot(p.x - s[0], p.z - s[1]);
      if (d < near) {
        next = near;
        near = d;
      } else if (d < next) next = d;
    }
    const pit = Math.exp(-((near / r) ** 2) * 3.4);
    const fold = Math.exp(-(((next - near) / r) ** 2) * 9) * 0.34 * Math.min(1, near / r);
    p.y -= depth * Math.max(pit, fold);
  };
}

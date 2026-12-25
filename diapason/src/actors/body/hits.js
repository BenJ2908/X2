// Where a bullet lands on somebody: a few capsules that follow the bones, tested in the body's own space.
import { I } from './rig.js';

const _n = [0, 0, 0];

/** Ray against a capsule from a to b. Returns the distance or -1; leaves the normal in _n. */
function capsule(ox, oy, oz, dx, dy, dz, P, a, b, r) {
  const ax = P[a * 3];
  const ay = P[a * 3 + 1];
  const az = P[a * 3 + 2];
  const bx = P[b * 3] - ax;
  const by = P[b * 3 + 1] - ay;
  const bz = P[b * 3 + 2] - az;
  const mx = ox - ax;
  const my = oy - ay;
  const mz = oz - az;
  const bb = bx * bx + by * by + bz * bz || 1e-9;
  const md = mx * bx + my * by + mz * bz;
  const nd = dx * bx + dy * by + dz * bz;
  const A = bb - nd * nd;
  const mn = mx * dx + my * dy + mz * dz;
  const mm = mx * mx + my * my + mz * mz;
  const B = bb * mn - nd * md;
  const c = bb * (mm - r * r) - md * md;
  let k = 0;
  let t = -1;
  if (A > 1e-9) {
    const D = B * B - A * c;
    if (D < 0) return -1;
    t = (-B - Math.sqrt(D)) / A;
    k = (md + t * nd) / bb;
  } else k = md < 0 ? -1 : 2;
  if (k < 0 || k > 1) {
    // round ends
    const e = k < 0 ? 0 : 1;
    const x = mx - bx * e;
    const y = my - by * e;
    const z = mz - bz * e;
    const q = x * dx + y * dy + z * dz;
    const D = q * q - (x * x + y * y + z * z - r * r);
    if (D < 0) return -1;
    t = -q - Math.sqrt(D);
    k = e;
  }
  if (t < 0) return -1;
  _n[0] = (mx + dx * t - bx * k) / r;
  _n[1] = (my + dy * t - by * k) / r;
  _n[2] = (mz + dz * t - bz * k) / r;
  return t;
}
/** Ray against a box with its own place and turn (columns of R are its axes). */
function slab(ox, oy, oz, dx, dy, dz, P, R, h) {
  let t0 = 0;
  let t1 = 1e9;
  let ax = -1;
  let sg = 1;
  const px = ox - P[0];
  const py = oy - P[1];
  const pz = oz - P[2];
  for (let i = 0; i < 3; i++) {
    const e = px * R[i] + py * R[i + 3] + pz * R[i + 6];
    const f = dx * R[i] + dy * R[i + 3] + dz * R[i + 6];
    if (Math.abs(f) < 1e-7) {
      if (Math.abs(e) > h[i]) return -1;
      continue;
    }
    let a = (-h[i] - e) / f;
    let b = (h[i] - e) / f;
    const s = a < b ? -1 : 1;
    if (a > b) [a, b] = [b, a];
    if (a > t0) {
      t0 = a;
      ax = i;
      sg = s;
    }
    t1 = Math.min(t1, b);
    if (t0 > t1) return -1;
  }
  if (ax < 0) return -1;
  for (let k = 0; k < 3; k++) _n[k] = R[k * 3 + ax] * sg;
  return t0;
}

/** The shapes of a build: [part, bone, bone, radius in metres]. */
export function hitShapes(rig, def) {
  const t = rig.t;
  const w = def.bulk ?? 1;
  const l = def.limbs ?? 1;
  const s = [
    ['head', I.head, I.hat, rig.c * 11.2],
    ['body', I.hips, I.chest, 0.168 * t * w],
    ['body', I.armL, I.armR, 0.108 * t * w],
    ['body', I.chest, I.neck, 0.13 * t * w],
  ];
  for (const x of 'LR') {
    s.push(['leg', I['thigh' + x], I['shin' + x], 0.095 * t * l]);
    s.push(['leg', I['shin' + x], I['foot' + x], 0.075 * t * l]);
    s.push(['arm', I['arm' + x], I['fore' + x], 0.062 * t * l]);
    s.push(['arm', I['fore' + x], I['hand' + x], 0.056 * t * l]);
  }
  return s;
}

/** Nearest hit on a body, or null. extras: flat boxes [{ part, P, R, h }] such as a shield. */
export function rayBody(b, o, d, max, extras) {
  const r = b.root.position;
  const c = Math.cos(b.yaw);
  const s = Math.sin(b.yaw);
  const wx = o.x - r.x;
  const wz = o.z - r.z;
  const ox = c * wx - s * wz;
  const oy = o.y - r.y;
  const oz = s * wx + c * wz;
  const dx = c * d.x - s * d.z;
  const dy = d.y;
  const dz = s * d.x + c * d.z;
  // nowhere near
  const my = 0.95 * b.t;
  const k = -(ox * dx + (oy - my) * dy + oz * dz);
  const R = b.reach;
  const ex = ox + dx * k;
  const ey = oy - my + dy * k;
  const ez = oz + dz * k;
  if (k < -R || k > max + R || ex * ex + ey * ey + ez * ez > R * R) return null;
  let best = max;
  let part = null;
  let nx = 0;
  let ny = 0;
  let nz = 0;
  const P = b.sk.P;
  for (const h of b.shapes) {
    const t = capsule(ox, oy, oz, dx, dy, dz, P, h[1], h[2], h[3]);
    if (t >= 0 && t < best) {
      best = t;
      part = h[0];
      [nx, ny, nz] = _n;
    }
  }
  if (extras) {
    for (const x of extras) {
      if (x.off) continue;
      const t = slab(ox, oy, oz, dx, dy, dz, x.P, x.R, x.h);
      if (t >= 0 && t < best) {
        best = t;
        part = x.part;
        [nx, ny, nz] = _n;
      }
    }
  }
  if (!part) return null;
  return {
    t: best,
    part,
    x: o.x + d.x * best,
    y: o.y + d.y * best,
    z: o.z + d.z * best,
    nx: c * nx + s * nz,
    ny,
    nz: -s * nx + c * nz,
  };
}

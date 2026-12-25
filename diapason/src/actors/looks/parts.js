// The tailor's shop: trunks, sleeves, hands, trousers, boots, coat skirts and the hardware that holds them together.
// Everything is modelled facing +z with the character's left hand at +x (see shape.js), in metres.
import * as THREE from 'three';
import { TAU, clamp, lerp } from '../../core/util.js';
import { I } from '../body/rig.js';
import { ease, hump } from './shape.js';

const HALF = Math.PI / 2;

// ---- what hangs from what ------------------------------------------------------------------------------
/** Two neighbours in a chain of bones, chosen by distance along it. steps: [[from, to], …], one per joint. */
const chain = (bones, steps) => (s, out) => {
  let i = 0;
  while (i < steps.length && s > steps[i][1]) i++;
  const k = i < steps.length ? ease(steps[i][0], steps[i][1], s) : 0;
  out[0] = bones[i];
  out[1] = 1 - k;
  out[2] = bones[Math.min(i + 1, bones.length - 1)];
  out[3] = k;
};
/** Weight functions for a rig. */
export function weights(rig) {
  const { J, d, L1, L2, t } = rig;
  const trunk = chain(
    [I.hips, I.spine, I.chest, I.neck],
    [
      [J.hips[1] + 0.03 * t, J.spine[1] + 0.05 * t],
      [J.spine[1] + 0.06 * t, J.chest[1] + 0.07 * t],
      [J.neck[1] - 0.02 * t, J.neck[1] + 0.06 * t],
    ],
  );
  const limb = chain(
    [I.clavL, I.armL, I.elbL, I.foreL, I.wristL, I.handL],
    [
      [-0.05 * t, 0.045 * t],
      [0.06 * t, L1 * 0.72],
      [L1 - 0.055 * t, L1 + 0.05 * t],
      [L1 + 0.07 * t, L1 + L2 * 0.8],
      [L1 + L2 - 0.022 * t, L1 + L2 + 0.02 * t],
    ],
  );
  const leg = chain(
    [I.hips, I.thighL, I.shinL, I.footL],
    [
      [-0.05 * t, 0.1 * t],
      [J.thighL[1] - J.shinL[1] - 0.065 * t, J.thighL[1] - J.shinL[1] + 0.055 * t],
      [J.thighL[1] - J.footL[1] - 0.05 * t, J.thighL[1] - J.footL[1] + 0.005 * t],
    ],
  );
  const W = {
    trunk(x, y, z, out) {
      trunk(y, out);
      // the points of the shoulders ride on the collar bones
      const ax = Math.abs(x);
      const k = ease(0.07 * t, 0.17 * t, ax) * ease(J.armL[1] - 0.12 * t, J.armL[1] - 0.01 * t, y) * 0.85;
      if (k > 0.01 && out[0] === I.chest) {
        out[1] *= 1 - k;
        out[3] *= 1 - k;
        out[4] = x > 0 ? I.clavL : I.clavR;
        out[5] = k;
      }
    },
    arm: (x, y, z, out) => limb((x - J.armL[0]) * d[0] + (y - J.armL[1]) * d[1], out),
    leg: (x, y, z, out) => leg(J.thighL[1] - y, out),
    /** Coat tails and aprons: four panels, blended round the body. */
    skirt(x, y, z, out) {
      const l = ease(-0.11 * t, 0.11 * t, x);
      const f = ease(-0.09 * t, 0.09 * t, z);
      [I.skFL, I.skFR, I.skBL, I.skBR].forEach((b, i) => {
        out[i * 2] = b;
        out[i * 2 + 1] = (i & 1 ? 1 - l : l) * (i & 2 ? 1 - f : f);
      });
    },
    /** A shawl: lies on the chest, but its ends go where the upper arms go. */
    shawl(x, y, z, out) {
      W.trunk(x, y, z, out);
      const k = ease(0.1 * t, 0.2 * t, Math.abs(x)) * 0.62;
      if (k < 0.01) return;
      for (let i = 1; i < 8; i += 2) out[i] = (out[i] || 0) * (1 - k);
      // the smallest of the other weights gives up its place
      let least = 6;
      for (let i = 2; i < 8; i += 2) if ((out[i + 1] || 0) < (out[least + 1] || 0)) least = i;
      out[least] = x > 0 ? I.armL : I.armR;
      out[least + 1] = k;
    },
    /** Down a chain of tail bones. */
    tail(x, y, z, out) {
      const p = [J.tail1, J.tail2, J.tail3];
      const s = (p[0][1] - y) / (p[0][1] - p[1][1] || 1);
      chain(
        [I.chest, I.tail1, I.tail2, I.tail3],
        [
          [-0.35, 0.1],
          [0.75, 1.25],
          [1.7, 2.3],
        ],
      )(s, out);
    },
  };
  return W;
}

// ---- cloth helpers ------------------------------------------------------------------------------------------
/** Columns, dents and dark for seams at the given angles. Mix the result into loft options. */
export function seams(n, at, o = {}) {
  const w = o.w ?? 0.05;
  const deep = o.deep ?? 0.004;
  const cols = [];
  for (let i = 0; i <= n; i++) cols.push(-Math.PI + (TAU * i) / n);
  for (const s of at) {
    // make room for the seam, but keep the two ends, or the loft would not close
    for (let i = cols.length - 1; i >= 0; i--) if (Math.abs(cols[i]) < Math.PI - 1e-6 && Math.abs(cols[i] - s) < (TAU / n) * 0.42) cols.splice(i, 1);
    if (Math.PI - Math.abs(s) < w)
      cols.push(w - Math.PI, Math.PI - w); // down the back, where the columns meet
    else cols.push(s - w, s, s + w);
  }
  cols.sort((a, b) => a - b);
  const near = (a) => at.some((s) => Math.abs(a - s) < w * 0.5 || Math.abs(Math.abs(a - s) - TAU) < w * 0.5);
  return { cols, push: (a) => (near(a) ? -deep : 0), paint: (a) => (near(a) ? (o.dark ?? 0.42) : 1) };
}
/** Soft folds: a few sines that do not repeat at once. */
export const folds = (a, n, seed = 0) => 0.6 * Math.sin(a * n + seed) + 0.4 * Math.sin(a * (n + 3) + seed * 2.3 + 1);

/** A round button, rivet or stud sewn to a loft. */
export function button(K, W, L, a, t, r, mat, tint, o = {}) {
  const { p, m } = L.place(a, t, o.off ?? 0);
  K.pin(W, p, () =>
    K.frameAt(m, () => {
      const seg = K.n(8, 5);
      const h = o.h ?? r * 0.5;
      const ring = (k, z) => Array.from({ length: seg + 1 }, (_, i) => [Math.sin((-TAU * i) / seg) * r * k, Math.cos((-TAU * i) / seg) * r * k, z]);
      K.grid(mat, [ring(1.02, -0.002), ring(1, h * 0.7), ring(0.72, h)], { wrap: true, tint, gloss: o.gloss });
      K.cap(mat, ring(0.72, h), [0, 0, 1], { tint, end: 1, dome: o.dome ?? -h * 0.35, gloss: o.gloss, shade: o.shade ?? 1 });
    }),
  );
}
/** A ribbon laid on a loft along [[angle, t], …]: straps, braces, hems, piping. */
export function strap(K, W, L, path, w, mat, tint, o = {}) {
  const thick = o.thick ?? 0.005;
  const off = o.off ?? 0.001;
  const step = K.fine ? (o.sub ?? 3) : Math.max(1, Math.round((o.sub ?? 3) / 2));
  const pts = [];
  for (let i = 0; i < path.length - 1; i++) for (let q = 0; q < step; q++) pts.push(path[i].map((v, k) => lerp(v, path[i + 1][k], q / step)));
  pts.push(path.at(-1));
  const at = pts.map(([a, t]) => L.place(a, t, off));
  const rows = at.map(({ p, m }, i) => {
    const e = m.elements;
    const n = [e[8], e[9], e[10]];
    const a = at[Math.max(0, i - 1)].p;
    const b = at[Math.min(at.length - 1, i + 1)].p;
    let u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    let s = [n[1] * u[2] - n[2] * u[1], n[2] * u[0] - n[0] * u[2], n[0] * u[1] - n[1] * u[0]];
    const l = Math.hypot(...s) || 1;
    s = s.map((v) => (v / l) * w * 0.5);
    const at_ = (x, h) => [0, 1, 2].map((k) => p[k] + s[k] * x + n[k] * h);
    return [at_(-1, -0.004), at_(-1, thick), at_(-0.8, thick * 1.3), at_(0.8, thick * 1.3), at_(1, thick), at_(1, -0.004)];
  });
  K.hangOn(W, () => K.grid(mat, rows, { tint, flip: true, gloss: o.gloss, weave: o.weave, paint: o.paint }));
  return at;
}
/** A hoop round a loft: belts, cuffs, hems. h = height in metres. */
export function belt(K, W, L, t, h, mat, tint, o = {}) {
  const off = o.off ?? 0.006;
  const n = o.cols ?? K.n(18, 11);
  const g = L.keys.length - 1;
  const span = Math.abs(L.c(Math.min(g, t + 0.05), 5) - L.c(Math.max(0, t - 0.05), 5)) / 0.1 || 0.1;
  const dt = h / 2 / span;
  const ring = (tt, d) => Array.from({ length: n + 1 }, (_, i) => L.point((o.from ?? -Math.PI) + ((o.sweep ?? TAU) * i) / n, clamp(tt, 0, g), d));
  const up = L.c(g, 5) > L.c(0, 5) ? 1 : -1;
  const rows = [
    ring(t - dt, -0.003),
    ring(t - dt, off),
    ring(t - dt * 0.6, off * 1.25),
    ring(t + dt * 0.6, off * 1.25),
    ring(t + dt, off),
    ring(t + dt, -0.003),
  ];
  K.hangOn(W, () => K.grid(mat, rows, { wrap: !o.sweep, tint, gloss: o.gloss, weave: o.weave, paint: o.paint, flip: false, up }));
}
/** A flat box with soft corners on a loft: pockets, buckles, pouches. */
export function patch(K, W, L, a, t, w, h, deep, mat, tint, o = {}) {
  const { p, m } = L.place(a, t, o.off ?? 0, o.spin ?? 0);
  K.pin(W, p, () =>
    K.frameAt(m, () =>
      K.box(mat, {
        at: [0, 0, deep / 2 - 0.004],
        size: [w, h, deep + 0.004],
        r: o.r ?? Math.min(w, h, deep) * 0.35,
        tint,
        gloss: o.gloss,
        weave: o.weave,
      }),
    ),
  );
}

// ---- trunk -----------------------------------------------------------------------------------------------------
/** Ordinary trunk, hips to neck: [height, half width, front, back, z, squareness]. Heights are measured between joints. */
function trunkKeys(rig, o) {
  const { J, t } = rig;
  const w = (o.wide ?? 1) * t;
  const d = (o.deep ?? 1) * t;
  const b = o.belly ?? 0;
  const c = o.chest ?? 0; // bust or barrel
  const hip = (o.hips ?? 1) * t;
  const x = o.ease ?? 0;
  const H = J.hips[1];
  const S = J.spine[1];
  const C = J.chest[1];
  const N = J.neck[1];
  const sh = J.armL[0] / 0.178; // follows the shoulders
  const slope = o.slope ?? 1;
  return {
    seat: { at: [0, H - 0.075 * t, -0.005], w: 0.148 * hip + x, f: 0.094 * d + x, k: 0.112 * d + x, n: 2.3 },
    hips: { at: [0, H + 0.005, -0.004], w: 0.163 * hip + x, f: (0.106 + b * 0.55) * d + x, k: 0.122 * d + x, n: 2.3 },
    belly: { at: [0, lerp(H, S, 0.62), 0], w: (0.153 + b * 0.35) * w + x, f: (0.108 + b) * d + x, k: 0.106 * d + x, n: 2.25 },
    waist: {
      sub: 2,
      at: [0, S + 0.045 * t, 0],
      w: (0.143 + b * 0.3) * w * (o.waist ?? 1) + x,
      f: (0.106 + b * 0.85) * d + x,
      k: 0.1 * d + x,
      n: 2.25,
    },
    ribs: { sub: 2, at: [0, C - 0.01 * t, -0.004], w: 0.158 * w + x + b * 0.1, f: (0.118 + b * 0.5 + c * 0.5) * d + x, k: 0.111 * d + x, n: 2.35 },
    bust: { sub: 2, at: [0, C + 0.085 * t, -0.008], w: 0.166 * w + x, f: (0.12 + b * 0.18 + c) * d + x, k: 0.118 * d + x, n: 2.45 },
    yoke: { at: [0, C + 0.17 * t, -0.014], w: 0.166 * sh * t + x * 0.8, f: (0.1 + c * 0.45) * d + x * 0.8, k: 0.108 * d + x * 0.8, n: 2.5 },
    slope: { at: [0, C + 0.226 * t, -0.02], w: 0.132 * sh * t + x * 0.5, f: 0.074 * d + x * 0.4, k: 0.086 * d + x * 0.5, n: 2.2 },
    collar: { at: [0, N - 0.012 * t * slope, -0.022], w: 0.066 * t + x * 0.3, f: 0.062 * t + x * 0.3, k: 0.066 * t + x * 0.3, n: 2 },
  };
}
/**
 * Loft the trunk. o: { from, to (key names), ease (looseness), belly, chest, waist, wide, deep, hips, slope, mat, tint, seams, wrinkle,
 *   … loft options }
 */
export function trunk(K, rig, W, o = {}) {
  const all = trunkKeys(rig, o);
  const names = Object.keys(all);
  const keys = names.slice(names.indexOf(o.from || 'seat'), names.indexOf(o.to || 'collar') + 1).map((n) => ({ ...all[n], ...o.keys?.[n] }));
  const s = o.seams ? seams(o.cols || K.n(20, 12), o.seams, { w: o.seamW, deep: o.seamDeep }) : null;
  const push = (a, t) => (s ? s.push(a) : 0) + (o.push ? o.push(a, t, keys) : 0);
  const paint = (a, t) => (s ? s.paint(a) : 1) * (o.paint ? o.paint(a, t) : 1);
  let L = null;
  K.hangOn(W.trunk, () => {
    L = K.loft(o.mat || 'cloth', keys, { flat: true, sub: 1, ...o, cols: s ? s.cols : o.cols || K.n(20, 12), push, paint });
  });
  return L;
}

/** Half width, front and back of a loft at height y, plus some room: to cut skirts and aprons to fit. */
export function fit(L, y, off = 0) {
  const t = L.tAt(y);
  return { top: y, wTop: L.c(t, 0) + off, fTop: L.c(t, 1) + off, kTop: L.c(t, 2) + off, z: L.c(t, 6), over: off > 0 ? L : null, clear: off };
}

// ---- arms ------------------------------------------------------------------------------------------------------------
/** Points down the left arm: s metres from the shoulder joint, moved `out` away from the body and `z` forward. */
export const onArm = (rig, s, out = 0, z = 0) => {
  const { J, d, palm } = rig;
  return [J.armL[0] + d[0] * s - palm[0] * out, J.armL[1] + d[1] * s - palm[1] * out, J.armL[2] + z];
};
/**
 * Both sleeves (or bare arms). o: { r (thickness), ease (looseness), to: 'wrist' | 'elbow' | metres past the elbow, cuff: { h, off, mat, tint },
 *   roll (a rolled-up sleeve), puff, mat, tint, wrinkle }
 */
export function sleeves(K, rig, W, o = {}) {
  const { L1, L2, t } = rig;
  const r = (o.r ?? 1) * t;
  const x = o.ease ?? 0;
  const end = o.to === 'elbow' ? L1 + 0.005 : typeof o.to === 'number' ? L1 + o.to : L1 + L2 - 0.006;
  const cap = o.cap ?? 1;
  const full = [
    { s: -0.052 * t, w: 0.026 * r, f: 0.036 * r, out: 0.004 * t, sub: 1 },
    { s: -0.024 * t, w: 0.045 * r * cap + x * 0.6, f: 0.056 * r + x * 0.6, out: 0.003 * t, sub: 1 },
    { s: 0.035 * t, w: 0.055 * r * cap + x, f: 0.062 * r + x, out: 0.002 * t },
    { s: L1 * 0.52, w: 0.053 * r + x, f: 0.057 * r + x, z: 0.002, sub: 1 },
    { s: L1 - 0.045 * t, w: 0.045 * r + x * 1.05, f: 0.047 * r + x, z: -0.002 },
    { s: L1, w: 0.046 * r + x * 1.15, f: 0.047 * r + x * 1.15, z: -0.004 },
    { s: L1 + 0.05 * t, w: 0.047 * r + x, f: 0.05 * r + x, sub: 1 },
    { s: L1 + L2 * 0.55, w: 0.04 * r + x * (1 + (o.puff ?? 0)), f: 0.043 * r + x * (1 + (o.puff ?? 0)) },
    { s: L1 + L2 * 0.92, w: 0.03 * r + x * (0.75 + (o.puff ?? 0) * 0.6), f: 0.035 * r + x * (0.75 + (o.puff ?? 0) * 0.6) },
  ].filter((k) => k.s < end - 0.012);
  const last = full.at(-1);
  full.push({ ...last, s: end, w: o.end ?? last.w * 0.97, f: o.end ?? last.f * 0.97 });
  const from = o.from ?? -1;
  const keys = full.filter((k) => k.s > from).map((k) => ({ at: onArm(rig, k.s, k.out || 0, k.z || 0), w: k.w, f: k.f, k: k.f, n: 2, sub: k.sub }));
  const crease = (a, tt) => {
    // the crook of the arm gathers, the point of the elbow stays smooth
    const p = L.frame(tt).o;
    const s = (p[0] - rig.J.armL[0]) * rig.d[0] + (p[1] - rig.J.armL[1]) * rig.d[1];
    const near = hump(s, L1, 0.1 * t);
    return (near * Math.sin(s * 190) * 0.0035 + Math.sin(s * 47 + a * 2) * 0.0018) * (o.wrinkle ?? 1) + (o.push ? o.push(a, s) : 0);
  };
  let L = null;
  let out = null;
  K.both((k, side) => {
    k.hangOn(W.arm, () => {
      L = {
        frame: (tt) => ({
          o: [0, 1, 2].map((q) => lerp(keys[Math.floor(tt)].at[q], keys[Math.min(keys.length - 1, Math.floor(tt) + 1)].at[q], tt % 1)),
        }),
      };
      const lf = k.loft(o.mat || 'cloth', keys, {
        sub: 2,
        cols: o.cols || K.n(10, 7),
        tint: o.tint,
        push: x ? crease : undefined,
        lip: [0, o.lip ?? 0.006],
        lipDeep: 0.06,
        gloss: o.gloss,
        weave: o.weave,
        paint: o.paint,
        caps: o.caps,
      });
      if (side > 0) out = lf;
      if (o.roll) roll(k, rig, lf, keys.length - 1, o);
      if (o.cuff) cuff(k, rig, end, last, o.cuff);
    });
  });
  return out;
}
/** A turned-back or stitched cuff. */
function cuff(K, rig, end, last, c) {
  const h = c.h ?? 0.05;
  const w = last.w + (c.off ?? 0.006);
  const f = last.f + (c.off ?? 0.006);
  const e = end + (c.past ?? 0.004);
  const keys = [
    { at: onArm(rig, e - h), w: w * (c.flare ?? 1.08), f: f * (c.flare ?? 1.08), sub: 1 },
    { at: onArm(rig, e - h * 0.5), w: w * 1.02, f: f * 1.02, sub: 1 },
    { at: onArm(rig, e), w, f, sub: 1 },
  ];
  K.loft(c.mat || 'cloth', K.fine ? keys : [keys[0], keys[2]], {
    cols: K.n(10, 7),
    tint: c.tint,
    lip: [0.007, 0],
    lipDeep: 0.1,
    gloss: c.gloss,
    weave: c.weave,
  });
}
/** A sleeve pushed up above the elbow: a fat double roll. */
function roll(K, rig, L, t, o) {
  const p = L.frame(t).o;
  const s = (p[0] - rig.J.armL[0]) * rig.d[0] + (p[1] - rig.J.armL[1]) * rig.d[1];
  const w = L.c(t, 0);
  const keys = [-0.05, -0.032, -0.012, 0.006].map((ds, i) => ({
    at: onArm(rig, s + ds),
    w: w + [0.004, 0.012, 0.013, 0.004][i],
    f: w + [0.004, 0.013, 0.013, 0.004][i],
    sub: 1,
  }));
  K.loft(o.mat || 'cloth', keys, { cols: K.n(11, 7), tint: o.rollTint || o.tint, push: (a, q) => Math.sin(a * 3 + q * 2) * 0.002, lip: [0, 0.006] });
}

// ---- hands --------------------------------------------------------------------------------------------------------------
/** Both hands. o: { mat, tint, fat (thickness), mitt (felt glove with no fingers), cuff, nails, open } */
export function hands(K, rig, W, o = {}) {
  const { J, d, palm, hand: h } = rig;
  const mat = o.mat || 'skin';
  const tint = o.tint || '@skin';
  const fat = o.fat ?? 1;
  const at = (l, z, m = 0) => [0, 1, 2].map((k) => J.handL[k] + d[k] * l * h + palm[k] * m * h + (k === 2 ? z * h : 0));
  const side = [-palm[0], -palm[1], 0];
  const digit = (bone, base, len, r, bend, dir) => {
    // joints along the finger, thickness at each; the last ring is small so the tip comes out round
    const us = K.fine ? [0, 0.42, 0.86, 1] : [0, 0.5, 1];
    const rs = K.fine ? [1, 1.02, 0.88, 0.5] : [1, 1, 0.55];
    const n = us.length - 1;
    const keys = [];
    let p = [...base];
    let a = bend * 0.25;
    us.forEach((u, i) => {
      keys.push({ at: p, w: r * rs[i], f: r * rs[i] * 1.02, sub: 1 });
      if (i === n) return;
      const st = (us[i + 1] - u) * len * h;
      p = [0, 1, 2].map((k) => p[k] + (dir[k] * Math.cos(a) + palm[k] * Math.sin(a)) * st);
      a += (bend / n) * 1.3;
    });
    K.hangOn(
      (x, y, z, out) => {
        const s = ((x - base[0]) * dir[0] + (y - base[1]) * dir[1] + (z - base[2]) * dir[2]) / h;
        const k = ease(-0.012, 0.012, s);
        out[0] = I.handL;
        out[1] = 1 - k;
        out[2] = bone;
        out[3] = k;
      },
      () =>
        K.loft(mat, keys, {
          cols: K.n(6, 4),
          tint,
          front: side,
          caps: [false, 0.0035 * h],
          gloss: o.gloss,
          paint: (a_, t) => {
            if (mat === 'skin' && t > n * 0.6) K.mix('@blush', 0.35);
            return 1;
          },
        }),
    );
  };
  K.group(0.007, () =>
    K.both(() => {
      const w = [0.026, 0.031, 0.04, 0.043, 0.037];
      const th = [0.021, 0.019, 0.018, 0.0155, 0.0105].map((v) => v * fat);
      const s = [-0.022, 0.004, 0.036, 0.072, 0.097];
      const keys = s.map((l, i) => ({
        at: at(l, [0, 0, 0.001, 0, 0][i], [0, 0, -0.001, -0.002, -0.001][i]),
        w: w[i] * h,
        f: th[i] * h,
        k: th[i] * h,
        n: 2.5,
        sub: K.fine && i > 0 && i < 3 ? 2 : 1,
      }));
      K.hangOn(W.arm, () =>
        K.loft(mat, keys, {
          cols: K.n(9, 6),
          tint,
          front: side,
          caps: [false, 0.004 * h],
          gloss: o.gloss,
          push: (a, t) => (t > 2.5 ? Math.max(0, Math.cos(a)) * 0.0012 * Math.cos(Math.sin(a) * 14) : 0),
        }),
      );
      const r = 0.0098 * h * fat;
      if (o.mitt) {
        digit(I.f2L, at(0.086, 0.018), 0.07, r * 1.9, 0.7, d);
        digit(I.f3L, at(0.083, -0.018), 0.066, r * 1.9, 0.75, d);
      } else {
        digit(I.f1L, at(0.09, 0.0305), 0.066, r, 0.5, d);
        digit(I.f2L, at(0.094, 0.0105), 0.074, r * 1.03, 0.56, d);
        digit(I.f3L, at(0.091, -0.0095), 0.068, r, 0.6, d);
        digit(I.f4L, at(0.083, -0.0285), 0.053, r * 0.88, 0.62, d);
      }
      const td = [d[0] * 0.62 + palm[0] * 0.32, d[1] * 0.62 + palm[1] * 0.32, 0.72];
      const l = Math.hypot(...td);
      digit(
        I.thumbL,
        at(0.022, 0.02, 0.004),
        0.082,
        r * 1.25,
        0.35,
        td.map((v) => v / l),
      );
    }),
  );
}

// ---- legs ------------------------------------------------------------------------------------------------------------------
/**
 * Trousers or stockings. o: { r, ease, from (height as a fraction: 1 = hip), to (metres above the floor), bag (gather above the boot), mat, tint }
 */
export function legs(K, rig, W, o = {}) {
  const { J, t } = rig;
  const r = (o.r ?? 1) * t;
  const x = o.ease ?? 0.008;
  const H = J.thighL[1];
  const N = J.shinL[1];
  const A = o.to ?? J.footL[1] - 0.012;
  const X = (y) => lerp(J.footL[0], J.thighL[0], clamp((y - J.footL[1]) / (H - J.footL[1])));
  const all = [
    { y: H + 0.055 * t, w: 0.062 * r, f: 0.083 * r, k: 0.1 * r, z: -0.004, dx: -0.012, sub: 1 },
    { y: H - 0.03 * t, w: 0.082 * r + x * 0.7, f: 0.092 * r + x, k: 0.1 * r + x, z: -0.004, dx: -0.008, sub: 1 },
    { y: lerp(H, N, 0.36), w: 0.078 * r + x, f: 0.085 * r + x, k: 0.083 * r + x, sub: 1 },
    { y: lerp(H, N, 0.76), w: 0.063 * r + x, f: 0.066 * r + x, k: 0.063 * r + x },
    { y: N, w: 0.056 * r + x, f: 0.062 * r + x, k: 0.056 * r + x, z: 0.002 },
    { y: lerp(N, J.footL[1], 0.22), w: 0.054 * r + x, f: 0.052 * r + x, k: 0.062 * r + x, z: -0.004, sub: 1 },
    {
      y: lerp(N, J.footL[1], 0.62),
      w: 0.045 * r + x * (1 + (o.bag ?? 0)),
      f: 0.045 * r + x * (1 + (o.bag ?? 0)),
      k: 0.05 * r + x * (1 + (o.bag ?? 0)),
      z: -0.004,
    },
    { y: J.footL[1] + 0.02 * t, w: 0.039 * r + x, f: 0.041 * r + x, k: 0.043 * r + x, z: -0.004 },
  ];
  const top = o.from === undefined ? 9 : lerp(J.footL[1], H, o.from);
  const use = all.filter((k) => k.y <= top && k.y > A + 0.02);
  const last = use.at(-1);
  if (o.tuck) {
    // bloused over the top of a boot and pushed down inside it
    const top = J.footL[1] + o.tuck;
    while (use.at(-1).y < top + 0.075) use.pop();
    const g = use.at(-1).w * 1.04;
    use.push(
      { y: top + 0.045, w: g, f: g, k: g * 1.05, z: -0.004, sub: 1 },
      { y: top + 0.004, w: g * 0.92, f: g * 0.92, k: g * 0.96, z: -0.004, sub: 1 },
    );
    use.push({ y: top - 0.012, w: 0.05 * r, f: 0.05 * r, k: 0.054 * r, z: -0.004 });
  } else use.push({ ...last, y: A, w: last.w * (o.flare ?? 1), f: last.f * (o.flare ?? 1), k: last.k * (o.flare ?? 1) });
  const keys = use.map((k) => ({ at: [X(k.y) + (k.dx || 0) * t, k.y, k.z || 0], w: k.w, f: k.f, k: k.k, n: 2.1, sub: k.sub }));
  const wrinkle = (a, tt) => {
    const y = lerp(keys[Math.floor(tt)].at[1], keys[Math.min(keys.length - 1, Math.floor(tt) + 1)].at[1], tt % 1);
    return (
      (hump(y, N, 0.09) * Math.sin(y * 170 + Math.cos(a) * 1.5) * 0.0035 +
        hump(y, A + 0.05, 0.1) * Math.sin(y * 210 + a) * 0.004 +
        Math.sin(y * 33 + a * 2) * 0.002) *
      (o.wrinkle ?? 1)
    );
  };
  let L = null;
  K.both(() =>
    K.hangOn(
      W.leg,
      () =>
        (L = K.loft(o.mat || 'cloth', keys, {
          cols: K.n(11, 8),
          sub: 2,
          tint: o.tint,
          push: wrinkle,
          lip: [0, o.lip ?? 0.006],
          gloss: o.gloss,
          weave: o.weave,
          paint: o.paint,
        })),
    ),
  );
  return L;
}
/**
 * Boots, shoes or slippers. o: { shaft (height of the leg part, metres), size, mat, tint, sole (tint), toe (cap tint), heel,
 *   turn (a folded top), strap, fat }
 */
export function boots(K, rig, W, o = {}) {
  const { J, t } = rig;
  const s = (o.size ?? 1) * t;
  const mat = o.mat || 'leather';
  const x = J.footL[0];
  const fat = o.fat ?? 1;
  const heel = o.heel ?? 0.016;
  const z0 = J.footL[2];
  // sections from heel to toe: [z, half width, height of the top, height of the middle]
  const sec = [
    [-0.066, 0.024, 0.066, 0.036],
    [-0.055, 0.036, 0.092, 0.036],
    [-0.018, 0.041, 0.104, 0.038],
    [0.03, 0.041, 0.1, 0.038],
    [0.074, 0.044, 0.08, 0.034],
    [0.118, 0.05, 0.066, 0.031],
    [0.158, 0.046, 0.056, 0.028],
    [0.187, 0.029, 0.043, 0.026],
  ];
  const use = K.fine ? sec : sec.filter((_, i) => i !== 2 && i !== 5);
  const keys = use.map(([z, w, h, m]) => ({
    at: [x + (z > 0.05 ? 0.004 : 0), m * s, z0 + z * s],
    w: w * s * fat,
    f: (h * fat - m) * s,
    k: (m - 0.012) * s,
    n: 2.5,
    sub: 1,
  }));
  const foot = (a, b, c, out) => {
    out[0] = I.footL;
    out[1] = 1;
  };
  K.both(() => {
    K.hangOn(foot, () => {
      K.loft(mat, keys, {
        front: [0, 1, 0],
        cols: K.n(10, 7),
        tint: o.tint,
        caps: [0.004, 0.006],
        gloss: o.gloss,
        weave: o.weave,
        paint: (a, tt) => {
          if (o.toe && tt > keys.length - 2.6) K.use(mat, o.toe, { gloss: (o.gloss ?? 1) * 0.8 });
          else K.use(mat, o.tint, { gloss: o.gloss, weave: o.weave });
          return 1;
        },
      });
      if (o.sole !== false) sole(K, x, z0, s, fat, heel, o.sole || 0x1d1a18);
    });
    if (o.shaft) {
      const top = J.footL[1] + o.shaft;
      const r = (o.r ?? 1) * t;
      const ks = [
        { at: [x, 0.05 * t, z0 + 0.004], w: 0.038 * r * fat, f: 0.05 * r * fat, k: 0.05 * r, sub: 1 },
        { at: [x, J.footL[1] + 0.012, z0], w: 0.04 * r * fat, f: 0.047 * r * fat, k: 0.046 * r * fat },
        { at: [x, lerp(J.footL[1], top, 0.5), z0 - 0.002], w: 0.049 * r * fat, f: 0.05 * r * fat, k: 0.058 * r * fat },
        { at: [x, top, z0 - 0.002], w: 0.056 * r * fat, f: 0.056 * r * fat, k: 0.063 * r * fat },
      ];
      K.hangOn(W.leg, () => {
        const L = K.loft(mat, ks, {
          flat: true,
          sub: 1,
          cols: K.n(11, 7),
          tint: o.tint,
          lip: [0, 0.007],
          gloss: o.gloss,
          weave: o.weave,
          push: (a, tt) => hump(tt, 1, 0.9) * Math.sin(tt * 16 + a) * 0.003,
        });
        if (o.turn) {
          const kt = [
            { at: [x, top - 0.05, z0 - 0.002], w: 0.064 * r * fat, f: 0.064 * r * fat, k: 0.071 * r * fat, sub: 1 },
            { at: [x, top + 0.006, z0 - 0.002], w: 0.06 * r * fat, f: 0.06 * r * fat, k: 0.067 * r * fat, sub: 1 },
          ];
          K.loft(o.turnMat || mat, kt, { flat: true, cols: K.n(12, 8), tint: o.turn, lip: [0.006, 0.008], weave: o.turnWeave });
        }
        o.onShaft?.(K, L);
      });
    }
  });
}
function sole(K, x, z0, s, fat, heel, tint) {
  const pick = (a) => (K.fine ? a : a.filter((_, i) => i !== 2 && i !== 4 && i !== 6));
  const w = pick([0.03, 0.041, 0.04, 0.036, 0.05, 0.054, 0.046, 0.024]);
  const z = pick([-0.07, -0.05, -0.02, 0.03, 0.08, 0.125, 0.168, 0.193]);
  const row = (y, g) => z.map((q, i) => [q, w[i] * fat + g, y + Math.max(0, q - 0.14) * 0.16]); // the toe turns up
  const ring = (y, g) => {
    const h = row(y, g);
    const l = h.map(([q, v, yy]) => [x + v * s, yy, z0 + q * s]);
    const r = h.map(([q, v, yy]) => [x - v * s, yy, z0 + q * s]).reverse();
    return [...l, ...r, l[0]];
  };
  const edge = [ring(0.0, -0.002), ring(heel, 0.001), ring(heel + 0.002, -0.008)];
  K.grid('rubber', edge, { wrap: true, tint, flip: true });
}

// ---- skirts of coats, aprons and dresses ----------------------------------------------------------------------------------------
/**
 * Hanging cloth from the waist down. o: { top (height), hem (height), wTop, fTop, kTop, wHem, fHem, kHem, gap (half opening at the front, radians),
 *   back (half opening at the back), fold (depth of the folds at the hem), n (folds), mat, tint, lining, arc, lap (front edges overlap), rows,
 *   over (a loft to stay outside of, by `clear`; fit() fills in both) }
 */
export function skirt(K, rig, W, o) {
  const { top, hem } = o;
  const B = o.over;
  const floor = B ? Math.min(B.c(0, 5), B.c(B.keys.length - 1, 5)) : 9; // where the thing underneath ends
  const mk = (off) =>
    [0, 0.16, 0.45, 0.75, 1].map((u) => {
      const e = Math.pow(u, o.bell ?? 0.8);
      const y = lerp(top, hem, u);
      const z = lerp(o.z ?? -0.004, o.zHem ?? -0.012, u);
      const size = [lerp(o.wTop, o.wHem, e), lerp(o.fTop, o.fHem, e), lerp(o.kTop ?? o.fTop, o.kHem ?? o.fHem, e)];
      if (y > floor - 0.03) {
        // out over a belly or a pair of hips
        const q = B.tAt(Math.max(y, floor));
        const shift = B.c(q, 6) - z;
        [0, shift, -shift].forEach((s, i) => (size[i] = Math.max(size[i], B.c(q, i) + s + o.clear)));
      }
      return { at: [0, y, z], w: size[0] + off, f: size[1] + off, k: size[2] + off, n: 2.2, sub: 1 };
    });
  const deep = o.fold ?? 0.012;
  const n = o.n ?? 6;
  const seed = o.seed ?? 1;
  const ripple = (a, tt) => folds(a, n, seed) * deep * Math.pow(tt / 4, 1.3);
  const gap = o.gap ?? 0;
  const arc = o.arc || (gap ? [gap - TAU, -gap] : [-Math.PI, Math.PI]);
  const cols = o.cols || K.n(26, 14);
  let L = null;
  K.hangOn(o.weights || W.skirt, () => {
    L = K.loft(o.mat || 'cloth', mk(0), {
      flat: true,
      arc,
      cols,
      tint: o.tint,
      push: ripple,
      lip: [0, 0.008],
      lipDeep: 0.08,
      gloss: o.gloss,
      weave: o.weave,
      paint: (a, tt) => (0.86 + 0.14 * clamp(0.5 + folds(a, n, seed))) * (o.paint?.(a, tt) ?? 1),
    });
    if (o.lining) {
      // the inside, seen through the opening and when the hem lifts
      const inner = mk(-0.007).slice(1);
      K.loft(o.liningMat || o.mat || 'cloth', inner, {
        flat: true,
        flip: true,
        arc,
        cols: Math.round(cols * 0.6),
        tint: o.lining,
        push: (a, tt) => ripple(a, tt + 1),
      });
    }
  });
  return L;
}

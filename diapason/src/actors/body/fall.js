// Falling over. The moment somebody is out of it their joints become fourteen loose points held together by rods, and a little
// leftover muscle decides how they go: some sit down hard, some fold, spin, or come down like a tree.
// Empties have nobody in them. The cork goes, the air goes, and the suit follows it down into a heap.
// Everything here lives in the frame the body had when it was hit: forward is -z, right +x, the floor somewhere near y = 0.
import { clamp, damp, lerp } from '../../core/util.js';
import { Frame, Loose } from './loose.js';
import * as limb from './limbs.js';
import { C, bell, soft } from './pose.js';
import { I, NB, UP as UPOF } from './rig.js';
import { restAxes, turnAbout, turnTo } from './skeleton.js';

const H = 1 / 90; // seconds per step
const [HL, HR, W, SL, SR, HD, EL, ER, NL, NR, KL, KR, FL, FR] = Array.from({ length: 14 }, (_, i) => i);
const N = 14;
const BONE = [I.thighL, I.thighR, I.chest, I.armL, I.armR, -1, I.foreL, I.foreR, I.handL, I.handR, I.shinL, I.shinR, I.footL, I.footR];
const EASE = [0.6, 0.6, 0.65, 0.9, 0.9, 1.1, 1.8, 1.8, 2.4, 2.4, 0.9, 0.9, 0.95, 0.95]; // how easily each point is pushed around
const FAT = [0.1, 0.1, 0.1, 0.088, 0.088, 0.115, 0.045, 0.045, 0.036, 0.036, 0.058, 0.058, 0.045, 0.045]; // metres to the floor
const RODS = [HL, HR, HL, W, HR, W, W, SL, W, SR, SL, SR, SL, HD, SR, HD, SL, EL, EL, NL, SR, ER, ER, NR, HL, KL, KL, FL, HR, KR, KR, FR];
/** [a, b, nearest, farthest]: times the distance at rest, or metres when negative. */
const LIMITS = [
  ...[HL, SL, 0.6, 1.035, HR, SR, 0.6, 1.035, HL, SR, 0.66, 1.035, HR, SL, 0.66, 1.035, W, HD, 0.8, 1.02],
  ...[NL, SL, 0.32, 9, NR, SR, 0.32, 9, FL, HL, 0.4, 9, FR, HR, 0.4, 9],
  ...[KL, KR, -0.14, 9, FL, FR, -0.12, 9, NL, NR, -0.1, 9, EL, ER, -0.3, 9, KL, SL, -0.3, 9, KR, SR, -0.3, 9],
  ...[NL, HD, -0.18, 9, NR, HD, -0.18, 9, EL, HD, -0.17, 9, ER, HD, -0.17, 9],
];
/** Rods that only hold while there is some strength left in them. */
const TONE = {
  legs: [HL, FL, HR, FR],
  back: [HL, SL, HR, SR, HL, SR, HR, SL],
  neck: [W, HD],
  plank: [SL, FL, SR, FR, HD, FL, HD, FR],
};
const TOP = [W, SL, SR, HD, EL, ER, NL, NR];
const ALL = Array.from({ length: N }, (_, i) => i);
const TRUNK = [I.hips, I.spine, I.chest];
const PANELS = [I.skFL, I.skFR, I.skBL, I.skBR];
const HEMS = [0, 1, 0, 2, 1, 3, 2, 3]; // which hems are neighbours
const HOLLOW = [...TRUNK, ...PANELS, I.head, I.armL, I.elbL, I.foreL, I.wristL, I.armR, I.elbR, I.foreR, I.wristR, I.thighL, I.shinL, I.thighR, I.shinR];

const rnd = (a, b) => a + Math.random() * (b - a);
const side = () => (Math.random() < 0.5 ? -1 : 1);
/** [strength, holds until, gone by] */
const left = (c, t) => (c ? c[0] * (1 - soft(c[1], c[2], t)) : 0);

/**
 * The ways to go. Strength as above for legs back neck plank; up: how hard the back is kept over the hips; feet: how well they
 * stick to the floor; heavy: gravity. start(f, x, z, k): first push, along (x, z), k = how hard the hit was (about 1).
 */
const KINDS = {
  // legs give way at once, a bump, a moment to think about it, and over
  sit: {
    legs: [0.3, 0, 0.28],
    back: [0.9, 1.2, 1.7],
    neck: [0.7, 0.5, 1.0],
    up: [130, 1.2, 1.5],
    feet: [1, 0.3, 0.5],
    start(f, x, z, k) {
      f.kick([HL, HR, W, SL, SR, HD], x * 0.4, -0.5, 1.35 * k);
      f.kick([HL, HR], 0, 0, 0.3);
      f.kick([NL, NR], 0, 2.4, -1.6);
      f.kick([NL, EL], -1.4, 0.6, 0);
      f.kick([NR, ER], 1.4, 0.6, 0);
      f.later(1.3, () => f.kick([SL, SR, HD], rnd(-0.8, 0.8), 0, 0.8));
    },
  },
  // hands to the middle, knees, then the rest
  fold: {
    legs: [0.6, 0.05, 0.45],
    back: [0.35, 0.05, 0.4],
    neck: [0.3, 0, 0.4],
    feet: [1, 0.7, 1.0],
    clutch: [70, 0.45, 0.9],
    start(f, x, z, k) {
      const s = side();
      f.kick([HL, HR], 0, -0.4, 0.9 * k);
      f.kick([SL, SR], x * 0.3, -0.3, -0.9 * k);
      f.kick([HD], 0, -0.3, -1.3 * k);
      f.later(0.65, () => f.kick([HL, HR, W, SL, SR], s * 1.5, 0, -0.2));
    },
  },
  // half a turn on one heel
  spin: {
    legs: [0.8, 0.35, 0.75],
    back: [0.9, 0.45, 1.0],
    neck: [0.7, 0.3, 0.8],
    up: [90, 0.4, 0.7],
    feet: [0.03, 0.35, 0.5],
    start(f, x, z, k, hit) {
      const s = hit?.part === 'arm' ? Math.sign(x * f.away[2] - z * f.away[0]) || side() : side();
      f.whirl(ALL, 0, s * 5.5 * k, 0);
      f.kick(TOP, x * 0.9 * k, 0.2, z * 0.9 * k);
      f.kick([NL, NR, EL, ER], 0, 1.2, 0);
      f.later(0.45, () => f.kick([W, SL, SR, HD], x * 0.8, 0, z * 0.8));
    },
  },
  // timber
  tree: {
    legs: [1, 0.95, 1.2],
    back: [1, 0.95, 1.2],
    neck: [1, 0.85, 1.15],
    plank: [1, 0.95, 1.2],
    feet: [1, 0.85, 1.05],
    start(f, x, z, k) {
      const l = Math.hypot(x, z) || 1;
      const s = 1.25 + 0.35 * k;
      f.lean([HL, HR, W, SL, SR, HD, KL, KR], (x / l) * s, (z / l) * s);
      f.kick([NL, NR], 0, 0.5, 0);
    },
  },
  // off their feet
  thrown: {
    legs: [0.3, 0.35, 0.9],
    back: [0.45, 0.45, 1.0],
    neck: [0.4, 0.2, 0.8],
    start(f, x, z, k) {
      const l = Math.hypot(x, z) || 1;
      const s = 2.7 + 0.8 * k;
      f.kick(ALL, (x / l) * s, 2.7 + 0.5 * k, (z / l) * s);
      f.whirl(ALL, (z / l) * rnd(1.2, 2.6), rnd(-2, 2), (-x / l) * rnd(1.2, 2.6));
      f.kick([NL, NR, FL, FR], rnd(-1, 1), rnd(0, 1.5), rnd(-1, 1));
    },
  },
  // the legs go one way and everything else stays where it was
  trip: {
    legs: [0.5, 0.2, 0.6],
    back: [0.8, 0.35, 0.9],
    neck: [0.7, 0.3, 0.8],
    start(f, x, z, k) {
      f.kick([FL, FR], x * 3.4 * k, 1.3, z * 3.4 * k);
      f.kick([KL, KR], x * 2.0 * k, 0.8, z * 2.0 * k);
      f.kick([SL, SR, HD, W], -x * 0.5, 0.2, -z * 0.5);
      f.kick([NL, NR], -x, 1.6, -z);
    },
  },
  // switched off by somebody considerate
  slump: {
    legs: [0.9, 0.1, 1.05],
    back: [0.85, 0.5, 1.7],
    neck: [0.05, 0, 0.3],
    up: [16, 0.45, 1.3],
    feet: [1, 1.1, 1.7],
    heavy: 0.55,
    start(f) {
      const s = side();
      f.kick([HD], s * 0.3, 0, -0.7);
      f.kick([HL, HR], 0, 0, 0.35);
      f.later(0.7, () => f.kick([W, SL, SR, HD], s * 0.7, 0, 0.3));
    },
  },
  // ---- nobody in there ----
  // straight down, like a coat off a hook
  drop: {
    legs: [0.7, 0.05, 0.32],
    back: [0.7, 0.3, 0.7],
    up: [70, 0.75, 1.15],
    feet: [1, 0.9, 1.2],
    start(f, x, z, k) {
      f.whirl(TOP, 0, side() * rnd(1.2, 2.4), 0);
      f.later(0.85, () => f.kick([SL, SR, HD], rnd(-0.6, 0.6), 0, rnd(-0.7, 0.4)));
      f.kick([SL, SR, HD], x * 0.7 * k, 0, z * 0.7 * k);
    },
  },
  // the middle goes first
  crumple: {
    legs: [0.7, 0.05, 0.4],
    back: [0.2, 0, 0.2],
    feet: [1, 0.5, 0.8],
    start(f, x, z, k) {
      f.kick([HL, HR, W], x * 1.6 * k, 0, z * 1.6 * k);
      f.kick([SL, SR, HD], x * -0.2, 0, z * -0.2);
      f.kick([HD], rnd(-0.6, 0.6), 0, -0.8);
    },
  },
  // a doll let go of at the shoulders
  kneel: {
    legs: [0.5, 0, 0.35],
    back: [0.7, 0.45, 0.95],
    up: [50, 0.6, 1.0],
    feet: [1, 0.9, 1.2],
    start(f, x, z, k) {
      f.kick([KL, KR, HL, HR], 0, 0, -0.9);
      f.kick([SL, SR, HD], x * 0.9 * k, 0, z * 0.9 * k);
      f.later(0.6, () => f.kick([SL, SR, HD], rnd(-0.8, 0.8), 0, rnd(-1.2, 0.4)));
    },
  },
  // washing in a gale
  fling: {
    back: [0.25, 0.1, 0.5],
    start(f, x, z, k) {
      const l = Math.hypot(x, z) || 1;
      const s = 3.3 + 0.9 * k;
      f.kick(TOP, (x / l) * s, 2.3, (z / l) * s);
      f.kick([HL, HR], (x / l) * s * 0.8, 2.0, (z / l) * s * 0.8);
      f.whirl(ALL, (z / l) * rnd(0.5, 2.5), rnd(-4, 4), (-x / l) * rnd(0.5, 2.5));
    },
  },
};
/** What to do with somebody pushed back, forward, or sideways; repeated names are likelier. */
const BACK = ['sit', 'sit', 'sit', 'tree', 'spin', 'fold'];
const FRONT = ['fold', 'fold', 'tree', 'spin'];
const ASIDE = ['spin', 'spin', 'sit', 'trip'];
const SUIT = ['drop', 'drop', 'crumple', 'kneel'];
let last = '';

function choose(b, a, hit, z) {
  if (KINDS[hit?.fall]) return hit.fall;
  const far = hit?.blast || (hit?.push || 0) > 4.5;
  if (b.empty) return far && !b.def.solid ? 'fling' : some(SUIT);
  if (a.softly || hit?.kind === 'key') return 'slump';
  if (far) return b.def.solid ? 'sit' : 'thrown';
  if (hit?.part === 'leg') return 'trip';
  if (hit?.part === 'arm') return 'spin';
  if (hit?.part === 'head') return Math.random() < 0.65 ? 'tree' : 'sit';
  return some(z > 0.35 ? BACK : z < -0.35 ? FRONT : ASIDE);
}
/** Anything but the one before. */
function some(list) {
  let k = list[(Math.random() * list.length) | 0];
  if (k === last) k = list[(Math.random() * list.length) | 0];
  return (last = k);
}

export class Fall extends Frame {
  constructor(b, hit, a) {
    super(b, a);
    this.hit = hit;
    this.t = 0;
    this.over = false; // lying still for good
    this.calm = 0;
    this.k = 1; // how much of its length an empty still has
    this.thin = 1; // and of its thickness
    this.n = 0;
    this.jobs = [];
    this._points();
    this._rods();
    this.R0 = b.sk.R.slice();
    this.P0 = b.sk.P.slice();
    // which way it was hit, in its own axes
    const d = hit?.dir;
    let x = d ? this.c * d.x - this.s * d.z : 0;
    let z = d ? this.s * d.x + this.c * d.z : rnd(-1, 1);
    const l = Math.hypot(x, z) || 1;
    x /= l;
    z /= l;
    const S = hit?.part === 'arm' && hit.x !== undefined ? this.local(hit.x, 0, hit.z) : [x < 0 ? 0.2 : -0.2, 0, 0];
    this.away = S;
    this.kind = choose(b, a || {}, hit, z);
    this.K = KINDS[this.kind];
    const v = a?.vel;
    if (v) this.kick(ALL, this.c * v.x - this.s * v.z, 0, this.s * v.x + this.c * v.z);
    const k = clamp(0.75 + (hit?.push || 0) * 0.12, 0.75, 1.35) * (b.def.solid ? 0.6 : 1);
    this.K.start(this, x, z, k, hit);
    this._letGo(x, z);
  }

  // ---- setting up ----------------------------------------------------------------------------------------------
  _points() {
    const { b } = this;
    const { sk, rig } = b;
    const t = b.t;
    this.x = new Float64Array(N * 3);
    this.p = new Float64Array(N * 3);
    this.rest = new Float64Array(N * 3);
    this.fat = Float64Array.from(FAT, (r, i) => (i === HD ? rig.c * 10 : r * t * (i < SL ? (b.def.bulk ?? 1) ** 0.6 : i > HD ? (b.def.limbs ?? 1) : 1)));
    this.fy = new Float64Array(N).fill(0);
    this.touch = new Uint8Array(N);
    this.front = [0, 0, -1];
    this.wall = new Float64Array(N * 3); // [nx, nz, distance] of a wall near each point
    const e = I.eyeL * 3;
    this.eye = [0, rig.B[e + 1], rig.B[e + 2] * 0.3];
    const q = [0, 0, 0];
    for (let i = 0; i < N; i++) {
      if (i === HD) sk.point(I.head, ...this.eye, q);
      for (let k = 0; k < 3; k++) {
        this.x[i * 3 + k] = this.p[i * 3 + k] = i === HD ? q[k] : sk.P[BONE[i] * 3 + k];
        this.rest[i * 3 + k] = i === HD ? this.eye[k] : rig.B[BONE[i] * 3 + k];
      }
      this.fy[i] = this.floorAt(this.x[i * 3], this.x[i * 3 + 1], this.x[i * 3 + 2], 0.1);
    }
    // where the coat ends, on its own four bones
    const hang = rig.B[I.skFL * 3 + 1] - (b.look.hem ?? 9);
    this.hemL = hang > 0.1 ? hang : 0;
    this.hem = new Float64Array(12);
    PANELS.forEach((n, i) => {
      sk.point(n, rig.B[n * 3] * 1.5, rig.B[n * 3 + 1] - hang, rig.B[n * 3 + 2] * 2, q);
      this.hem.set(q, i * 3);
    });
    this.hemP = this.hem.slice();
    const R = this.rest;
    const mid = (i, j, k) => (R[i * 3 + k] + R[j * 3 + k]) / 2;
    const v = (f) => [0, 1, 2].map(f);
    this.hipMid = v((k) => mid(HL, HR, k));
    this.hipAxes = restAxes(v((k) => R[W * 3 + k] - this.hipMid[k]), [1, 0, 0]);
    this.chestAxes = restAxes(v((k) => mid(SL, SR, k) - R[W * 3 + k]), [1, 0, 0]);
    this.headAxes = restAxes(v((k) => this.eye[k] - rig.B[I.neck * 3 + k]), [1, 0, 0]);
  }
  _rods() {
    const far = (P, a, b) => Math.hypot(P[a * 3] - P[b * 3], P[a * 3 + 1] - P[b * 3 + 1], P[a * 3 + 2] - P[b * 3 + 2]);
    this.len = new Float64Array(RODS.length / 2);
    for (let i = 0; i < this.len.length; i++) this.len[i] = far(this.rest, RODS[i * 2], RODS[i * 2 + 1]);
    this.lim = LIMITS.slice();
    const t = this.b.t;
    for (let i = 0; i < LIMITS.length; i += 4) {
      const d = far(this.rest, LIMITS[i], LIMITS[i + 1]);
      const soft = this.b.empty ? 0.45 : 1; // cloth folds up a good deal smaller than people
      this.lim[i + 2] = (LIMITS[i + 2] < 0 ? -LIMITS[i + 2] * t : LIMITS[i + 2] * d) * soft;
      this.lim[i + 3] = LIMITS[i + 3] * d;
    }
    this.lazy = [0.93 * far(this.rest, HL, FL), 0.9 * far(this.rest, HR, FR)];
    this.tone = Object.entries(TONE).map(([name, list]) => ({ name, list, len: Float64Array.from({ length: list.length / 2 }, (_, i) => far(this.x, list[i * 2], list[i * 2 + 1])), s: 0 }));
  }
  /** Give points a speed on top of what they have, metres a second. */
  kick(list, x, y, z) {
    for (const i of list) {
      this.p[i * 3] -= x * H;
      this.p[i * 3 + 1] -= y * H;
      this.p[i * 3 + 2] -= z * H;
    }
  }
  /** Turn about the waist, radians a second round each axis. */
  whirl(list, wx, wy, wz) {
    const { x, p } = this;
    for (const i of list) {
      const a = x[i * 3] - x[W * 3];
      const b = x[i * 3 + 1] - x[W * 3 + 1];
      const c = x[i * 3 + 2] - x[W * 3 + 2];
      p[i * 3] -= (wy * c - wz * b) * H;
      p[i * 3 + 1] -= (wz * a - wx * c) * H;
      p[i * 3 + 2] -= (wx * b - wy * a) * H;
    }
  }
  /** Tip over the feet: speed grows with height. */
  lean(list, vx, vz) {
    const top = this.x[HD * 3 + 1] || 1;
    for (const i of list) {
      const k = this.x[i * 3 + 1] / top;
      this.p[i * 3] -= vx * k * H;
      this.p[i * 3 + 2] -= vz * k * H;
    }
  }
  later(t, fn) {
    this.jobs.push({ t, fn });
  }
  /** What they were wearing or holding goes its own way. */
  _letGo(x, z) {
    const { b, kind } = this;
    const { sk, rig, held } = b;
    const soft = kind === 'slump';
    const v = [0, 1, 2].map((k) => (this.x[HD * 3 + k] - this.p[HD * 3 + k]) / H);
    if (b.empty || (!soft && (this.hit?.part === 'head' || Math.random() < 0.7))) {
      const cork = b.empty && !b.def.solid;
      const at = cork ? [0, rig.crown + 0.015, rig.B[I.head * 3 + 2]] : [0, this.eye[1] + 0.05, this.eye[2] + 0.02];
      const h = (this.hat = new Loose(cork ? 0.022 : 0.145, 1, cork ? 0.55 : 0.34));
      this.hatAt = at;
      const q = sk.point(I.hat, ...at, [0, 0, 0]);
      h.start(...q, sk.R, I.hat * 9);
      if (cork) h.push(v[0] + rnd(-0.7, 0.7), 3.4, v[2] + rnd(-0.7, 0.7), rnd(-20, 20), 0, rnd(-20, 20));
      else {
        h.wait = kind === 'tree' || kind === 'thrown' || this.hit?.part === 'head' ? 0 : 0.16;
        h.push(v[0] * 0.6 + x * 0.9 + rnd(-0.6, 0.6), rnd(1.4, 2.3), v[2] * 0.6 + z * 0.9 + rnd(-0.6, 0.6), rnd(-5, 5), rnd(-3, 3), rnd(-5, 5));
      }
    }
    if (held.mesh) {
      const g = held.prop ? [0.04, 0.05, 0.04] : [0.032, 0.09, Math.max(0.14, -held.def.muzzle[2] * 0.55)];
      const w = (this.gun = new Loose(g, 0, 0.22));
      w.start(...held.P, held.R);
      w.wait = soft ? 0.5 : rnd(0.02, 0.12);
      w.push(x * 0.7 + rnd(-0.5, 0.5), soft ? 0 : rnd(0.7, 1.6), z * 0.7 - 0.5, rnd(-3, 3), rnd(-3, 3), rnd(-3, 3));
      if (soft) w.w.fill(0);
      held.loose = true;
    }
    b.dropShield?.(this);
  }

  // ---- one step at a time: what is around it -----------------------------------------------------------------------------
  /** A few looks round per frame: the floor under some points, a wall beside one. */
  _feel() {
    const { x, fy } = this;
    for (let j = 0; j < 5; j++) {
      const i = (this.n + j * 3) % N;
      fy[i] = this.floorAt(x[i * 3], x[i * 3 + 1], x[i * 3 + 2], i === FL || i === FR ? 0.12 : 0.2);
    }
    const i = this.n++ % N;
    const w = W * 3;
    const o = i * 3;
    const dx = x[o] - x[w];
    const dz = x[o + 2] - x[w + 2];
    const l = Math.hypot(dx, dz);
    this.wall[o + 2] = 0;
    if (l < 0.05) return;
    const h = this._ray(x[w], Math.max(x[o + 1], fy[i] + 0.12), x[w + 2], dx / l, dz / l, l + 0.3);
    if (!h) return;
    this.wall[o] = h.x;
    this.wall[o + 1] = h.z;
    this.wall[o + 2] = (x[w] + (dx / l) * h.t) * h.x + (x[w + 2] + (dz / l) * h.t) * h.z + 1000; // 0 = no wall
  }

  // ---- one step ----------------------------------------------------------------------------------------------------------
  _step() {
    const { x, p, K, t, b } = this;
    const g = 9.8 * (K.heavy ?? (b.empty ? 0.93 : 1)) * H * H;
    const keep = b.empty ? 0.986 : 0.9975;
    for (let i = 0; i < N * 3; i++) {
      const v = clamp((x[i] - p[i]) * keep, -0.075, 0.075);
      p[i] = x[i];
      x[i] += v;
    }
    for (let i = 0; i < N; i++) x[i * 3 + 1] -= g;
    const up = left(K.up, t) * H * H;
    if (up) this._upright(up);
    const cl = left(K.clutch, t) * H * H;
    if (cl) for (const i of [NL, NR]) for (let k = 0; k < 3; k++) x[i * 3 + k] += (x[W * 3 + k] + (k === 2 ? -0.16 : k ? 0 : i === NL ? -0.05 : 0.05) - x[i * 3 + k]) * cl;
    for (const q of this.tone) q.s = left(K[q.name], t);
    this._heavy();
    for (let j = 0; j < 5; j++) {
      this._pull();
      if (j === 1 || j === 3) this._bend();
      this._touch(j === 4);
    }
    this._hems(g);
  }
  /** What keeps a back over a pair of hips while it can: a spring with its own brake. */
  _upright(k) {
    const { x, p } = this;
    const brake = Math.sqrt(k) * 1.1;
    for (const i of [SL, SR, HD])
      for (const j of [0, 2]) {
        const a = i * 3 + j;
        const w = W * 3 + j;
        x[a] -= (x[a] - x[w]) * k + (x[a] - p[a] - x[w] + p[w]) * brake;
      }
  }
  /** Legs weigh something: they do not fly up behind a head, and lying down they stretch out. */
  _heavy() {
    const { x, p, K, t, b } = this;
    if (K.feet)
      for (const i of [KL, KR, FL, FR]) {
        const v = x[i * 3 + 1] - p[i * 3 + 1];
        if (v > 0) p[i * 3 + 1] += v * 0.35;
      }
    if (b.empty || t < 0.9) return;
    for (let i = 0; i < 2; i++) {
      const a = (HL + i) * 3;
      const f = (FL + i) * 3;
      if (Math.hypot(x[a] - x[f], x[a + 1] - x[f + 1], x[a + 2] - x[f + 2]) < this.lazy[i]) this._pair(HL + i, FL + i, this.lazy[i], 0.012);
    }
  }
  /** Four points on the edge of a coat, tied to the hips, with a floor under them and legs in the way. */
  _hems(g) {
    const { b, hem, hemP, k, hemL: long, thin } = this;
    if (!long) return;
    const r = 0.075 * b.t * (b.def.limbs ?? 1) * thin;
    for (let i = 0; i < 4; i++) {
      const o = i * 3;
      for (let j = 0; j < 3; j++) {
        const v = clamp((hem[o + j] - hemP[o + j]) * 0.955, -0.06, 0.06);
        hemP[o + j] = hem[o + j];
        hem[o + j] += v;
      }
      hem[o + 1] -= g * 0.85;
      this._offLeg(o, i & 1, r);
      const low = Math.max(this.fy[HL + (i & 1)], -40) + 0.018;
      if (hem[o + 1] < low) {
        hem[o + 1] = low;
        hemP[o] += (hem[o] - hemP[o]) * 0.4;
        hemP[o + 2] += (hem[o + 2] - hemP[o + 2]) * 0.4;
      }
    }
    for (let q = 0; q < 8; q += 2) {
      const a = HEMS[q] * 3;
      const c = HEMS[q + 1] * 3;
      const d = Math.hypot(hem[c] - hem[a], hem[c + 1] - hem[a + 1], hem[c + 2] - hem[a + 2]) || 1e-4;
      const most = long * k * 0.62;
      const least = long * k * 0.16;
      const s = d > most ? (d - most) / d / 2 : d < least ? (d - least) / d / 2 : 0;
      if (s) for (let j = 0; j < 3; j++) {
        const m = (hem[c + j] - hem[a + j]) * s;
        hem[a + j] += m;
        hem[c + j] -= m;
      }
    }
    for (let i = 0; i < 4; i++) {
      this._pivot(i, _v3);
      const o = i * 3;
      const dx = hem[o] - _v3[0];
      const dy = hem[o + 1] - _v3[1];
      const dz = hem[o + 2] - _v3[2];
      const l = Math.hypot(dx, dy, dz) || 1e-4;
      const s = (long * k) / l;
      hem[o] = _v3[0] + dx * s;
      hem[o + 1] = _v3[1] + dy * s;
      hem[o + 2] = _v3[2] + dz * s;
    }
  }
  /** Where panel i is sewn on: front or back of its hip. */
  _pivot(i, out) {
    const h = (HL + (i & 1)) * 3;
    const d = (i < 2 ? 0.06 : -0.06) * this.b.t;
    for (let j = 0; j < 3; j++) out[j] = this.x[h + j] + this.front[j] * d;
  }
  /** Out of the thigh and the shin. */
  _offLeg(o, s, r) {
    const { x, hem } = this;
    for (let n = 0; n < 2; n++) {
      const a = (n ? KL + s : HL + s) * 3;
      const c = (n ? FL + s : KL + s) * 3;
      const bx = x[c] - x[a];
      const by = x[c + 1] - x[a + 1];
      const bz = x[c + 2] - x[a + 2];
      const px = hem[o] - x[a];
      const py = hem[o + 1] - x[a + 1];
      const pz = hem[o + 2] - x[a + 2];
      const u = clamp((px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz || 1));
      const dx = px - bx * u;
      const dy = py - by * u;
      const dz = pz - bz * u;
      const l = Math.hypot(dx, dy, dz) || 1e-4;
      if (l >= r) continue;
      const q = (r - l) / l;
      hem[o] += dx * q;
      hem[o + 1] += dy * q;
      hem[o + 2] += dz * q;
    }
  }
  _pair(a, b, d, s) {
    const { x } = this;
    a *= 3;
    b *= 3;
    const dx = x[b] - x[a];
    const dy = x[b + 1] - x[a + 1];
    const dz = x[b + 2] - x[a + 2];
    const l = Math.hypot(dx, dy, dz) || 1e-6;
    const wa = EASE[a / 3];
    const wb = EASE[b / 3];
    const f = ((l - d) / l / (wa + wb)) * s;
    x[a] += dx * f * wa;
    x[a + 1] += dy * f * wa;
    x[a + 2] += dz * f * wa;
    x[b] -= dx * f * wb;
    x[b + 1] -= dy * f * wb;
    x[b + 2] -= dz * f * wb;
  }
  _pull() {
    const { x, len, lim, k } = this;
    for (const q of this.tone) {
      if (q.s < 0.004) continue;
      const s = q.name === 'plank' ? q.s : q.s * q.s;
      for (let i = 0; i < q.len.length; i++) this._pair(q.list[i * 2], q.list[i * 2 + 1], q.len[i] * k, s);
    }
    for (let i = 0; i < lim.length; i += 4) {
      const a = lim[i] * 3;
      const b = lim[i + 1] * 3;
      const l = Math.hypot(x[b] - x[a], x[b + 1] - x[a + 1], x[b + 2] - x[a + 2]);
      if (l < lim[i + 2] * k) this._pair(lim[i], lim[i + 1], lim[i + 2] * k, 0.7);
      else if (l > lim[i + 3] * k) this._pair(lim[i], lim[i + 1], lim[i + 3] * k, 0.7);
    }
    for (let i = 0; i < len.length; i++) this._pair(RODS[i * 2], RODS[i * 2 + 1], len[i] * k, 1);
  }
  /** Backs and knees only go one way. */
  _bend() {
    const { x } = this;
    const rx = x[HR * 3] - x[HL * 3];
    const ry = x[HR * 3 + 1] - x[HL * 3 + 1];
    const rz = x[HR * 3 + 2] - x[HL * 3 + 2];
    const rl = Math.hypot(rx, ry, rz) || 1;
    const mx = (x[HL * 3] + x[HR * 3]) / 2;
    const my = (x[HL * 3 + 1] + x[HR * 3 + 1]) / 2;
    const mz = (x[HL * 3 + 2] + x[HR * 3 + 2]) / 2;
    const ux = x[W * 3] - mx;
    const uy = x[W * 3 + 1] - my;
    const uz = x[W * 3 + 2] - mz;
    // front of the hips = up x right
    let fx = uy * rz - uz * ry;
    let fy = uz * rx - ux * rz;
    let fz = ux * ry - uy * rx;
    const fl = Math.hypot(fx, fy, fz) || 1;
    fx /= fl;
    fy /= fl;
    fz /= fl;
    this.front[0] = fx;
    this.front[1] = fy;
    this.front[2] = fz;
    // the back leans back only so far
    let e = 0;
    for (const s of [SL, SR]) e += ((x[s * 3] - x[W * 3]) * fx + (x[s * 3 + 1] - x[W * 3 + 1]) * fy + (x[s * 3 + 2] - x[W * 3 + 2]) * fz) / 2;
    if (e < -0.1) {
      const q = (-0.1 - e) * 0.25;
      this._shift(SL, fx, fy, fz, q);
      this._shift(SR, fx, fy, fz, q);
      this._shift(W, fx, fy, fz, -q * 0.7);
    }
    for (let i = 0; i < 2; i++) {
      const h = (HL + i) * 3;
      const k = (KL + i) * 3;
      const f = (FL + i) * 3;
      const dx = x[k] - x[h];
      const dy = x[k + 1] - x[h + 1];
      const dz = x[k + 2] - x[h + 2];
      const back = dx * fx + dy * fy + dz * fz;
      if (back < -0.2) this._shift(KL + i, fx, fy, fz, (-0.2 - back) * 0.3);
      // front of the thigh = right x thigh
      let nx = ry * dz - rz * dy;
      let ny = rz * dx - rx * dz;
      let nz = rx * dy - ry * dx;
      const nl = Math.hypot(nx, ny, nz);
      if (nl < rl * 0.12) continue;
      nx /= nl;
      ny /= nl;
      nz /= nl;
      const q = (x[f] - x[k]) * nx + (x[f + 1] - x[k + 1]) * ny + (x[f + 2] - x[k + 2]) * nz - 0.01;
      if (q <= 0) continue;
      this._shift(FL + i, nx, ny, nz, -q * 0.3);
      this._shift(KL + i, nx, ny, nz, q * 0.1);
    }
    this._clear();
  }
  /** Move a point without making it faster: joints that correct themselves must not throw anybody across the room. */
  _shift(i, x, y, z, k) {
    const { x: q, p } = this;
    i *= 3;
    q[i] += x * k;
    q[i + 1] += y * k;
    q[i + 2] += z * k;
    p[i] += x * k;
    p[i + 1] += y * k;
    p[i + 2] += z * k;
  }
  /** Elbows and hands stay outside the ribs. */
  _clear() {
    const { x, b } = this;
    const r = 0.15 * b.t * (b.def.bulk ?? 1) ** 0.5 * this.thin;
    const ax = x[W * 3];
    const ay = x[W * 3 + 1];
    const az = x[W * 3 + 2];
    const bx = (x[SL * 3] + x[SR * 3]) / 2 - ax;
    const by = (x[SL * 3 + 1] + x[SR * 3 + 1]) / 2 - ay;
    const bz = (x[SL * 3 + 2] + x[SR * 3 + 2]) / 2 - az;
    const bb = bx * bx + by * by + bz * bz || 1;
    for (const i of [EL, ER, NL, NR]) {
      const o = i * 3;
      const k = clamp(((x[o] - ax) * bx + (x[o + 1] - ay) * by + (x[o + 2] - az) * bz) / bb, -0.5, 1);
      const dx = x[o] - ax - bx * k;
      const dy = x[o + 1] - ay - by * k;
      const dz = x[o + 2] - az - bz * k;
      const l = Math.hypot(dx, dy, dz) || 1e-4;
      if (l >= r) continue;
      const q = ((r - l) / l) * 0.5;
      this._shift(i, dx, dy, dz, q);
    }
  }
  /** Floor and walls. */
  _touch(rub) {
    const { x, p, fy, fat, wall, b, t } = this;
    const grip = left(this.K.feet, t);
    const e = b.empty ? 0.04 : 0.2;
    for (let i = 0; i < N; i++) {
      const o = i * 3;
      let r = fat[i] * this.thin;
      if (i >= FL) {
        // an ankle stands higher than it lies
        const k = (i - FL + KL) * 3;
        const up = Math.abs(x[k + 1] - x[o + 1]) / (this.len[13] * this.k);
        r = lerp(r, b.ankle, clamp(up));
      }
      if (wall[o + 2]) {
        const d = x[o] * wall[o] + x[o + 2] * wall[o + 1] + 1000 - wall[o + 2] - r;
        if (d < 0 && d > -0.4) {
          x[o] -= wall[o] * d;
          x[o + 2] -= wall[o + 1] * d;
        }
      }
      const pen = fy[i] + r - x[o + 1];
      if (pen <= 0) {
        if (rub) this.touch[i] = 0;
        continue;
      }
      if (pen > 0.5) continue; // a ledge that is none of its business
      x[o + 1] += pen;
      if (!rub) continue;
      const vy = x[o + 1] - pen - p[o + 1];
      if (!this.touch[i] && vy < -0.012 && i < EL) {
        p[o + 1] = x[o + 1] + vy * e; // comes up again a little
        this._bump(i, -vy / H);
      } else p[o + 1] = Math.max(p[o + 1], x[o + 1] - 0.0005);
      this.touch[i] = 1;
      const stick = i >= FL && grip > 0.02 ? grip : clamp(0.1 + pen * 60, 0, b.empty ? 0.75 : 0.5);
      p[o] += (x[o] - p[o]) * stick;
      p[o + 2] += (x[o + 2] - p[o + 2]) * stick;
    }
  }
  /** Something large met the floor. */
  _bump(i, v) {
    if (this.bumped || v < 1.4 || i === HD) return;
    this.bumped = this.t;
    _v.x = this.ox + this.c * this.x[i * 3] + this.s * this.x[i * 3 + 2];
    _v.y = this.oy + this.fy[i] + 0.03;
    _v.z = this.oz - this.s * this.x[i * 3] + this.c * this.x[i * 3 + 2];
    this.b.G.fx?.burst?.('dust', _v, DUST);
    this.b.onLand?.(v);
  }

  // ---- every frame ----------------------------------------------------------------------------------------------------------
  update(dt, a) {
    if (this.over) return this._carry();
    const { b } = this;
    this.due = Math.min((this.due || 0) + dt, 0.25);
    let moved = false;
    if (this.due >= H) this._feel();
    while (this.due >= H) {
      this.due -= H;
      this.t += H;
      moved = true;
      for (let i = this.jobs.length - 1; i >= 0; i--) if (this.t >= this.jobs[i].t) this.jobs.splice(i, 1)[0].fn();
      if (b.empty) this._deflate();
      if (this.calm < 30) this._step();
      this.hat?.step(H, this);
      this.gun?.step(H, this);
      this.shield?.step(H, this);
      this._settling();
    }
    if (a) this._leash(a);
    if (!moved) return undefined;
    this._bones();
    this._shade();
    if (this.t > 9 || (this.calm >= 30 && this.t > (b.empty ? 3 : 1.5) && still(this.hat) && still(this.gun) && still(this.shield))) this.over = true;
    return undefined;
  }
  /** Lying on something that moves (a lift, a tram): the pose keeps, the shadow follows. */
  _carry() {
    const r = this.b.root.position;
    if (Math.abs(r.x - this.rx) + Math.abs(r.y - this.ry) + Math.abs(r.z - this.rz) < 0.002) return;
    this._shade();
  }
  _settling() {
    const { x, p } = this;
    let m = 0;
    for (let i = 0; i < N * 3; i++) m = Math.max(m, Math.abs(x[i] - p[i]));
    const v = m / H;
    // stiffening treacle: the last creeping movements die out instead of going on for ever
    if (this.t > 1.2 && v < 0.6) {
      const k = 0.06 + 0.2 * soft(1.5, 4, this.t) + 0.4 * soft(4, 6, this.t);
      for (let i = 0; i < N * 3; i++) p[i] += (x[i] - p[i]) * k;
    }
    this.calm = v < 0.03 && this.t > 1.2 ? this.calm + 1 : this.calm >= 30 ? 30 : 0;
  }
  /** Not farther from where the actor thinks it is than an arm's length. */
  _leash(a) {
    const { x, p, c, s } = this;
    if (!a.pos) return;
    const u = a.pos.x - this.ox;
    const w = a.pos.z - this.oz;
    const dx = c * u - s * w - x[W * 3];
    const dz = s * u + c * w - x[W * 3 + 2];
    const l = Math.hypot(dx, dz);
    if (l < 0.75 || this.t > 2.5) return;
    const k = ((l - 0.75) / l) * 0.12;
    for (let i = 0; i < N; i++) {
      x[i * 3] += dx * k;
      p[i * 3] += dx * k;
      x[i * 3 + 2] += dz * k;
      p[i * 3 + 2] += dz * k;
    }
  }
  /** The occupant leaves: a last breath held, then shorter, flatter, wider, and one sigh when you thought it was over. */
  _deflate() {
    const { b, t } = this;
    const slow = b.def.solid ? 1.3 : 1;
    const u = t / slow;
    const swell = bell(u, 0, 0.05, 0.07, 0.2);
    this.k = 1 + 0.03 * swell - 0.42 * soft(0.12, 0.8, u);
    this.wide = 1 + 0.1 * swell + 0.2 * soft(0.3, 1.0, u);
    this.thin = 1 - 0.4 * soft(0.45, 1.4, u);
    this.flat = 1 - 0.22 * soft(0.6, 1.4, u) + 0.08 * bell(u, 1.5, 1.8, 1.85, 2.6) - 0.16 * soft(1.8, 2.8, u);
    const spark = u < 0.5 ? (Math.sin(u * 90) > -0.2 ? 1 : 0.25) : 1;
    if (b.u.uGlow) b.u.uGlow.value = Math.max(0.03, (1 - soft(0.12, 0.8, u)) * spark + 0.8 * swell);
  }

  // ---- points to bones ---------------------------------------------------------------------------------------------------------
  _bones() {
    const { b, x, k, off } = this;
    const { sk, limbs } = b;
    const { P, R, B } = sk;
    this._frame();
    const at = (i, j) => x[i * 3 + j] - off[j];
    for (let j = 0; j < 3; j++) {
      _r[j] = x[HR * 3 + j] - x[HL * 3 + j];
      _m[j] = (at(HL, j) + at(HR, j)) / 2;
      _u[j] = at(W, j) - _m[j];
    }
    axes(R, I.hips, this.hipAxes);
    for (let j = 0; j < 3; j++) P[j] = _m[j] + (R[j * 3] * (B[0] - this.hipMid[0]) + R[j * 3 + 1] * (B[1] - this.hipMid[1]) + R[j * 3 + 2] * (B[2] - this.hipMid[2])) * k;
    for (let j = 0; j < 3; j++) {
      _r[j] = x[SR * 3 + j] - x[SL * 3 + j];
      _u[j] = (at(SL, j) + at(SR, j)) / 2 - at(W, j);
    }
    axes(R, I.chest, this.chestAxes);
    sk.copy(I.spine, I.hips);
    for (let i = 0; i < 9; i++) _T[i] = R[I.chest * 9 + i];
    limb.mixTurn(R, I.spine * 9, _T, 0.5);
    this._put(I.spine);
    this._put(I.chest);
    this._head();
    const F = b.P;
    this._limp(F);
    for (const S of [limbs.L, limbs.R]) {
      const r = S.s > 0 ? 1 : 0;
      sk.copy(S.clav, I.chest);
      this._put(S.clav);
      this._put(S.arm);
      for (let j = 0; j < 3; j++) {
        _m[j] = at(NL + r, j);
        _u[j] = x[(EL + r) * 3 + j] - (x[(SL + r) * 3 + j] + x[(NL + r) * 3 + j]) / 2 + R[I.chest * 9 + j * 3 + 2] * 0.02;
      }
      limb.armTo(b, F, S, _m, _u, null, k);
      this._put(S.thigh);
      this._leg(S, r, at);
    }
    this._drape();
    limb.face(b, F, 0, 0.25);
    this._pieces();
    if (this.t < 0.16) this._ease(this.t / 0.16);
    if (b.empty) this._sag();
    b.skin.boundingSphere.center.set(P[0], P[1] + 0.2, P[2]);
    sk.write();
  }
  /** A bone where its parent carries it, however short things have become. */
  _put(i) {
    const { sk } = this.b;
    const q = this.k - 1;
    if (!q) return sk.place(i);
    const { B } = sk;
    const p = UPOF[i];
    return sk.place(i, (B[i * 3] - B[p * 3]) * q, (B[i * 3 + 1] - B[p * 3 + 1]) * q, (B[i * 3 + 2] - B[p * 3 + 2]) * q);
  }
  _head() {
    const { b, x, off } = this;
    const { sk } = b;
    const { P, R } = sk;
    const c = I.chest * 9;
    sk.copy(I.neck, I.chest);
    this._put(I.neck);
    for (let j = 0; j < 3; j++) {
      _u[j] = x[HD * 3 + j] - off[j] - P[I.neck * 3 + j];
      _r[j] = R[c + j * 3];
    }
    axes(R, I.head, this.headAxes);
    // on its back a head rolls to one side; on its front it has to
    const up = -R[c + 5]; // chest facing the ceiling
    this.roll = this.roll ?? side() * rnd(0.35, 0.8);
    const lie = clamp(1 - Math.abs(R[c + 4]) * 1.6);
    const yaw = this.roll * lie * (up > 0 ? 1 : 1.9);
    this.yaw = damp(this.yaw || 0, yaw, 7, H * 1.5);
    if (Math.abs(this.yaw) > 0.01) turnAbout(R, I.head, I.head, 0, 1, 0, this.yaw);
    for (let i = 0; i < 9; i++) _T[i] = R[I.head * 9 + i];
    limb.mixTurn(R, I.neck * 9, _T, 0.5);
    this._put(I.head);
  }
  _leg(S, r, at) {
    const { b, x, k } = this;
    const { sk } = b;
    const { P, R } = sk;
    const h = I.hips * 9;
    // knees lean where the loose knee is, or forward if the leg is straight
    for (let j = 0; j < 3; j++) {
      _m[j] = at(FL + r, j);
      _u[j] = x[(KL + r) * 3 + j] - (x[(HL + r) * 3 + j] + x[(FL + r) * 3 + j]) / 2 - R[h + j * 3 + 2] * 0.02;
    }
    limb.legTo(b, S, _m, _u, k);
    // toes drop, unless the foot is still standing on something
    const q = S.shin * 9;
    turnAbout(R, S.foot, S.shin, 1, 0, 0, -0.55);
    turnAbout(R, S.foot, S.foot, 0, 1, 0, -S.s * 0.25);
    const stands = soft(0.55, 0.9, R[q + 4]) * clamp(1 - (P[S.foot * 3 + 1] + this.off[1] - this.fy[FL + r] - b.ankle) * 14);
    if (stands < 0.01) return;
    const yaw = Math.atan2(R[q + 2], R[q + 8]) - S.s * 0.15;
    const c = Math.cos(yaw);
    const s = Math.sin(yaw);
    _T.fill(0);
    _T[0] = _T[8] = c;
    _T[2] = s;
    _T[6] = -s;
    _T[4] = 1;
    limb.mixTurn(R, S.foot * 9, _T, stands);
  }
  /** Coat panels follow the legs, tails trail on the floor. */
  _drape() {
    const { b } = this;
    const { sk } = b;
    const h = I.hips * 9;
    for (let i = 0; i < 4; i++) {
      const o = PANELS[i];
      this._put(o);
      sk.copy(o, I.hips);
      if (!this.hemL) continue;
      this._pivot(i, _v3);
      const d = _u;
      for (let j = 0; j < 3; j++) d[j] = this.hem[i * 3 + j] - _v3[j];
      // the outside of the cloth = right x the way it hangs
      const { R } = sk;
      _r[0] = R[h + 3] * d[2] - R[h + 6] * d[1] + this.front[0] * 0.05;
      _r[1] = R[h + 6] * d[0] - R[h] * d[2] + this.front[1] * 0.05;
      _r[2] = R[h] * d[1] - R[h + 3] * d[0] + this.front[2] * 0.05;
      axes(R, o, HANG);
    }
    if (b.def.tail) {
      b.cloth.ground = this.fy[W] + this.oy + 0.03;
      b.cloth.tails(H * 1.5, sk, b.root.position, b.yaw, b.def.tail);
    }
    if (!this.hat) {
      this._put(I.hat);
      sk.copy(I.hat, I.head);
    }
  }
  /** Hat, gun and shield as they lie. */
  _pieces() {
    const { b, off, hat, gun, hatAt: a } = this;
    const { P, R, B } = b.sk;
    if (hat) {
      const o = I.hat * 9;
      for (let i = 0; i < 9; i++) R[o + i] = hat.R[i];
      const x = a[0] - B[I.hat * 3];
      const y = a[1] - B[I.hat * 3 + 1];
      const z = a[2] - B[I.hat * 3 + 2];
      for (let j = 0; j < 3; j++) P[I.hat * 3 + j] = hat.x[j] - off[j] - (hat.R[j * 3] * x + hat.R[j * 3 + 1] * y + hat.R[j * 3 + 2] * z);
    }
    if (gun && b.held.mesh) b.held.lie(gun, off);
    if (this.shield) b.shield?.lie(this.shield, off);
  }
  /** Fingers let go, the face goes out: a blink of surprise first. */
  _limp(F) {
    const t = this.t;
    const k = 1 - Math.exp(-9 * H * 1.5);
    const to = (c, v) => (F[c] += (v - F[c]) * k);
    for (const s of 'LR') {
      to(C['curl' + s], 0.42);
      to(C['index' + s], 0.3);
      to(C['thumb' + s], 0.35);
      to(C['twist' + s], 0.35);
      to(C['bend' + s], 0.2);
      to(C['tilt' + s], 0);
    }
    const oh = this.kind === 'slump' ? 0 : bell(t, 0, 0.05, 0.16, 0.35);
    F[C.lids] = Math.max(soft(0.18, 0.4, t), F[C.lids] * (1 - k)) - oh * 0.2;
    F[C.jaw] = 0.09 + 0.22 * oh;
    F[C.browL] = F[C.browR] = oh * 1.3 - 0.1;
    to(C.worry, 0.3);
    this.b.blink = this.b.squint = 0;
  }
  /** From how it stood into how it falls, without a jump. */
  _ease(u) {
    const { R, P } = this.b.sk;
    const w = 1 - u * u * (3 - 2 * u);
    for (let i = 0; i < NB; i++) {
      if (i === I.hat && this.hat) continue;
      for (let j = 0; j < 9; j++) _T[j] = this.R0[i * 9 + j];
      limb.mixTurn(R, i * 9, _T, w);
      for (let j = 0; j < 3; j++) P[i * 3 + j] += (this.P0[i * 3 + j] - P[i * 3 + j]) * w;
    }
  }
  _sag() {
    const { sk } = this.b;
    if (!sk.S) sk.S = new Float32Array(NB * 3).fill(1);
    for (const i of HOLLOW) {
      const h = i === I.head ? 0.6 : 1;
      sk.S[i * 3] = sk.S[i * 3 + 2] = lerp(1, this.wide, h);
      sk.S[i * 3 + 1] = this.k;
    }
    let low = 0;
    for (let i = 0; i < 6; i++) low += this.fy[i] > -40 ? this.fy[i] / 6 : 0;
    sk.floor = low - this.off[1];
    sk.squash = this.flat;
  }
  _shade() {
    const { b, x, fy } = this;
    const r = b.root.position;
    this.rx = r.x;
    this.ry = r.y;
    this.rz = r.z;
    if (b.patch < 0) return;
    this._frame();
    const { off, c, s } = this;
    const w = 0.33 * b.t * (b.def.bulk ?? 1);
    const spot = (n, i, j, size, k) => {
      const px = (x[i * 3] + x[j * 3]) / 2 - off[0];
      const pz = (x[i * 3 + 2] + x[j * 3 + 2]) / 2 - off[2];
      const y = Math.max(fy[i], -40) + r.y - off[1];
      const up = clamp((x[i * 3 + 1] - fy[i]) / 1.1);
      const yaw = Math.atan2(x[j * 3] - x[i * 3], x[j * 3 + 2] - x[i * 3 + 2]) + b.yaw;
      b.shadows.put(b.patch + n, r.x + c * px + s * pz, y, r.z - s * px + c * pz, size, size * 1.35, yaw, k * (1 - up * 0.55));
    };
    spot(0, HL, W, w * 1.25, 0.62);
    spot(1, SL, HD, w * 1.05, 0.55);
    spot(2, KL, KR, w * 1.05, 0.45);
  }

  /** Up again: hand the bones back to the walk. Returns seconds. */
  rise() {
    const { b } = this;
    b.fallen = null;
    b.sk.S = null;
    b.sk.squash = 1;
    b.held.loose = false;
    b.skin.boundingSphere.center.set(0, 0.95, 0);
    if (b.u.uGlow) b.u.uGlow.value = 1;
    b.cloth.ground = undefined;
    b.rising = { t: 0, dur: 0.75, R: b.sk.R.slice(), P: b.sk.P.slice() };
    b.gait.stand?.();
    return b.layers.play('getup');
  }
}
const still = (l) => !l || l.still;
/** Bone i's turn from the up and right directions in _u and _r. */
function axes(R, i, rest) {
  const l = Math.hypot(_u[0], _u[1], _u[2]) || 1;
  for (let j = 0; j < 3; j++) _u[j] /= l;
  const k = _r[0] * _u[0] + _r[1] * _u[1] + _r[2] * _u[2];
  for (let j = 0; j < 3; j++) _r[j] -= _u[j] * k;
  const n = Math.hypot(_r[0], _r[1], _r[2]) || 1;
  turnTo(R, i, _u[0], _u[1], _u[2], _r[0] / n, _r[1] / n, _r[2] / n, rest);
}
const HANG = restAxes([0, -1, 0], [0, 0, -1]);
const DUST = { r: 0.55 };
const _v3 = [0, 0, 0];
const _v = { x: 0, y: 0, z: 0 };
const _u = [0, 0, 0];
const _r = [0, 0, 0];
const _m = [0, 0, 0];
const _T = new Float32Array(9);

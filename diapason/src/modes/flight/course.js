// The course reader. A course is a plain list, flown from top to bottom:
//
//   [
//     { leg: { seed: 'out', width: 760 } },                           a new stretch of the Gap, entered through a dust bank
//     { id: 'drop', piece: 'drop' },                                  a set piece; its id is also a checkpoint
//     { id: 'open', piece: 'run', len: 2200, path: [[0, 60], [-120, 10], [60, -40]], w: 46, dress: ['bollards'] },
//     …
//   ]
//
// readCourse() lays the pieces end to end, works out where the couplers and hammers of each stretch have to be built, and
// threads one smooth line (the lane) through all of them. Metres. Every leg is flown from z = 0 toward -z.
import { clamp, lerp } from '../../core/util.js';
import { PIECES } from './pieces/index.js';

const RUN_OUT = 700; // clear air at the end of a leg, for the dust bank that hides the change

/** A line through [z, value] points: smooth, and never past the points themselves, so it cannot be steered into a wall. */
export class Track {
  constructor(pts) {
    this.z = pts.map((p) => p[0]);
    this.v = pts.map((p) => p[1]);
    const n = pts.length;
    const d = [];
    for (let i = 0; i < n - 1; i++) d.push((this.v[i + 1] - this.v[i]) / (this.z[i + 1] - this.z[i] || 1));
    this.m = this.v.map((_, i) => {
      if (n < 2) return 0;
      if (i === 0) return d[0] * 0.5;
      if (i === n - 1) return d[n - 2] * 0.5;
      return d[i - 1] * d[i] <= 0 ? 0 : (2 * d[i - 1] * d[i]) / (d[i - 1] + d[i]);
    });
  }
  /** s: metres along the leg (that is, -z). slope: true for the rate of change instead. */
  at(s, slope = false) {
    const { z, v, m } = this;
    const n = z.length;
    if (s <= z[0]) return slope ? 0 : v[0];
    if (s >= z[n - 1]) return slope ? 0 : v[n - 1];
    let a = 0;
    let b = n - 1;
    while (b - a > 1) {
      const c = (a + b) >> 1;
      if (z[c] <= s) a = c;
      else b = c;
    }
    const h = z[b] - z[a];
    const t = (s - z[a]) / h;
    if (slope) return ((6 * t * t - 6 * t) * v[a] + (-6 * t * t + 6 * t) * v[b]) / h + (3 * t * t - 4 * t + 1) * m[a] + (3 * t * t - 2 * t) * m[b];
    const u = 1 - t;
    return u * u * (1 + 2 * t) * v[a] + t * t * (3 - 2 * t) * v[b] + h * (u * u * t * m[a] - t * t * u * m[b]);
  }
}

/** The way through one leg: middle and half-width of the clear air at any distance along it. */
export class Lane {
  constructor(points) {
    this.x = new Track(points.map((p) => [p[0], p[1]]));
    this.y = new Track(points.map((p) => [p[0], p[2]]));
    this.w = new Track(points.map((p) => [p[0], p[3]]));
  }
  /** Point on the lane at z. */
  at(z, out) {
    return out.set(this.x.at(-z), this.y.at(-z), z);
  }
  /** Which way the lane is going at z, as yaw and pitch. */
  heading(z, out) {
    const dx = this.x.at(-z, true);
    const dy = this.y.at(-z, true);
    out.yaw = Math.atan2(-dx, 1);
    out.pitch = Math.atan2(dy, Math.hypot(dx, 1));
    return out;
  }
  width(z) {
    return this.w.at(-z);
  }
}

/** Points of a piece's path, given as [x, y], or [x, y, how far along 0..1], as [x, y, metres from its start]. */
function pathOf(spec, plan, len) {
  const path = spec.path || plan.path || [];
  return path.map((p, i) => [p[0], p[1], clamp(p[2] ?? (i + 1) / path.length) * len]);
}

/** o: { path:'dissent'|'loyal', from, to } → [{ o, length, pieces, lane, couplers, hammers, intake, … }] */
export function readCourse(course, o = {}) {
  const legs = [];
  let leg = null;
  const open = (spec = {}) => {
    leg = { o: { width: 760, ...spec }, specs: [], n: legs.length };
    legs.push(leg);
  };
  for (const e of course) {
    if (e.only && e.only !== o.path) continue;
    if (e.leg) open(e.leg);
    else {
      if (!leg) open();
      leg.specs.push(e);
    }
  }
  const ids = legs.flatMap((l) => l.specs.map((s) => s.id));
  const from = o.from ? ids.indexOf(o.from) : 0;
  const to = o.to ? ids.indexOf(o.to) : ids.length - 1;
  if (from < 0) throw new Error(`flight: no piece "${o.from}" on this course (${ids.join(' ')})`);
  if (to < 0) throw new Error(`flight: no piece "${o.to}" on this course (${ids.join(' ')})`);
  let n = 0;
  for (const l of legs) {
    // a leg is built from its first wanted piece to its last, so starting half way costs no more than it has to
    const first = n;
    l.keep = l.specs.filter((_, i) => first + i >= from && first + i <= to);
    n += l.specs.length;
    l.fresh = first >= from; // entered through the dust, not started in the middle
  }
  return legs.filter((l) => l.keep.length).map((l, i, all) => layLeg(l, o, i === all.length - 1));
}

function layLeg(l, o, last) {
  const { width } = l.o;
  const leg = { ...l, pieces: [], couplers: [], hammers: [], marks: [], intake: false, last };
  let s = 0;
  const pts = [];
  for (const spec of l.keep) {
    const type = PIECES[spec.piece];
    if (!type) throw new Error(`flight: no kind of piece called "${spec.piece}"`);
    const plan = type.plan?.({ width, path: o.path, ...spec }, leg) || {};
    const len = spec.len || plan.len || 1000;
    const p = { ...plan, ...spec, type, len, z0: -s, z1: -(s + len), s0: s, leg };
    const w = spec.w || plan.w || 44;
    for (const [x, y, at] of pathOf(spec, plan, len)) pts.push([s + at, x, y, w]);
    for (const c of plan.couplers || []) leg.couplers.push({ z: -(s + c.at), up: c.up || 1, piece: p });
    for (const h of plan.hammers || []) leg.hammers.push({ z: -(s + h), piece: p });
    if (plan.intake) leg.intake = true;
    leg.pieces.push(p);
    s += len;
  }
  if (!pts.length || pts[0][0] > 1) pts.unshift([0, pts[0]?.[1] ?? 0, pts[0]?.[2] ?? 0, pts[0]?.[3] ?? 44]);
  const e = pts[pts.length - 1];
  pts.push([Math.max(s, e[0] + 1) + RUN_OUT, lerp(e[1], 0, 0.6), lerp(e[2], 0, 0.6), 60]);
  // two pieces may both have something to say about the point where they meet: the later one wins
  const clean = [];
  for (const p of pts) {
    while (clean.length && p[0] - clean[clean.length - 1][0] < 12) clean.pop();
    clean.push(p);
  }
  leg.lane = new Lane(clean);
  // the exterior builder hangs the mouth of the intake 598 m past the end of the walls; the piece ends 82 m beyond that
  leg.length = leg.intake ? s - 680 : s + RUN_OUT;
  leg.end = -s;
  return leg;
}

// Hair, beards, hats and scarves: shells grown over the head, and tubes that lie on it.
// All in the head's centimetres (see head.js).
import { TAU, clamp, lerp } from '../../core/util.js';
import { I } from '../body/rig.js';
import { curve, ease, egg, hump, lastHit, slope, smin } from './shape.js';

const RAD = Math.PI / 180;
const O = [0, 3, -1.2]; // rays for shells start here, in the middle of the skull

/** Edge of a shell: [[angle from the front in degrees, elevation in degrees], …] for one side, mirrored for the other. */
export const edge = (keys) => {
  const f = curve(keys.map(([a, e]) => [a, e]));
  return (a) => f(Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) / RAD);
};
const dirOf = (a, e) => [Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)];
/** Is the skin at this point under a shell with that edge? (with a margin in degrees) */
export const under =
  (rim, margin = 7) =>
  (x, y, z) => {
    const dx = x - O[0];
    const dy = y - O[1];
    const dz = z - O[2];
    return Math.atan2(dy, Math.hypot(dx, dz)) / RAD > rim(Math.atan2(dx, dz)) + margin;
  };

/**
 * A shell grown over the skull. o:
 *   rim(a)        elevation of the edge in degrees          top(a)   where it starts (left out = the crown)
 *   thick(a, t)   cm above the skin, t: 0 crown, 1 edge     arc      [from, to] degrees, for hair that does not go all the way round
 *   locks         how many locks round the head             lock     how deep the grooves between them are
 *   sweep         radians the locks lean from crown to edge jag      degrees by which their ends differ
 *   fade          how far the skin shows through at the edge (0..1), a number or fn(a)
 *   shape(p,a,t)  last word on every point                  bump(a, t), rows, mat, tint, weave, gloss, dark
 */
export function shell(K, F, o) {
  const [a0, a1] = (o.arc || [-180, 180]).map((v) => v * RAD);
  const open = !!o.arc;
  const cols = lockColumns(K, o, a0, a1);
  const nc = cols.length - 1;
  const nr = o.rows ?? K.n(7, 5);
  const lock = o.lock ?? 0.4;
  const thick = o.thick ?? (() => 0.7);
  const lean = o.crown || [0, 0]; // where the locks start from: how far the crown is off centre
  const tuck = o.tuck ?? 0.35;
  const put = (c, t, sink) => {
    const a = c.a + (open ? 0 : (o.sweep ?? 0) * (t - 0.5) * Math.min(1, t * 3));
    const e = lerp(o.top ? o.top(a) : 89.9, o.rim(a) + c.end * (o.jag ?? 3), t > 0 ? t ** 0.9 : t) * RAD;
    const d = dirOf(a, e);
    d[2] += lean[0] * (1 - t);
    d[0] += lean[1] * (1 - t);
    const l = Math.hypot(...d);
    d.forEach((v, k) => (d[k] = v / l));
    const h = lastHit(o.skin ? F.field : F.bare, O, d, 26);
    const groove = lock * (c.g ? -0.75 : 0.25) * (o.top ? 1 : Math.min(1, t * 2.2));
    const r = Math.max(0, h) + (sink ? -tuck : thick(a, t) + groove + (o.bump ? o.bump(a, t) : 0));
    const p = O.map((v, k) => v + d[k] * r);
    return o.shape ? o.shape(p, a, t) : p;
  };
  const P = [];
  const T = [];
  const row = (t, sink) => {
    T.push(t);
    P.push(cols.map((c, i) => put(c, t, sink || (open && (i === 0 || i === nc)))));
  };
  if (o.top) row(-0.03, true);
  for (let r = 0; r <= nr; r++) row(r / nr);
  row(1.03, true); // turn the edge under and into the skin
  const fade = typeof o.fade === 'function' ? o.fade : () => o.fade ?? 0;
  K.hangOn(o.bone ?? I.head, () =>
    K.grid(o.mat || 'cloth', P, {
      wrap: !open,
      tint: o.tint === undefined ? '@hair' : o.tint,
      flip: true,
      gloss: o.gloss ?? 0.7,
      weave: o.weave ?? 0,
      paint: (r, i) => {
        const t = clamp(T[r]);
        const f = fade(cols[i].a) * ease(0.55, 1, t);
        if (f > 0.02) K.mix('@skin', f);
        const g = cols[i].g ? 0.45 : cols[i].tone;
        return lerp(1, g, (o.top ? 1 : Math.min(1, t * 2)) * (o.dark ?? 1)) * (T[r] > 1 ? 0.62 : 1);
      },
    }),
  );
}
/** Columns for locks: a sharp groove, then a ridge two columns wide, all a little uneven. */
function lockColumns(K, o, a0, a1) {
  const n = o.locks ?? K.n(12, 8);
  const cols = [];
  const w = (a1 - a0) / n;
  for (let i = 0; i < n; i++) {
    const r = Math.abs(Math.sin(i * 12.9 + 4.1)) % 1;
    const s = a0 + (i + (i ? (r - 0.5) * 0.35 : 0)) * w;
    const end = Math.sin(i * 7.7 + 1.3);
    const tone = 0.92 + 0.22 * r;
    cols.push({ a: s, g: true, end: end * 0.4 });
    if (K.fine) cols.push({ a: s + w * 0.26, end, tone }, { a: s + w * 0.7, end, tone: tone * 1.04 });
    else cols.push({ a: s + w * 0.5, end, tone });
  }
  cols.push({ ...cols[0], a: a1 });
  return cols;
}

/** Bumps all over a globe, for curls: returns { bump(x, y, z), at } round a centre. */
export function curls(at, n, size, high) {
  const pts = [];
  for (let i = 0; i < n; i++) {
    const y = 1 - (2 * (i + 0.5)) / n;
    const r = Math.sqrt(1 - y * y);
    pts.push([Math.cos(i * 2.39996) * r, y, Math.sin(i * 2.39996) * r]);
  }
  return (x, y, z) => {
    const l = Math.hypot(x - at[0], y - at[1], z - at[2]) || 1;
    let best = -1;
    for (const p of pts) best = Math.max(best, ((x - at[0]) * p[0] + (y - at[1]) * p[1] + (z - at[2]) * p[2]) / l);
    const q = Math.acos(clamp(best, -1, 1)) / size;
    return q >= 1 ? 0 : high * Math.sqrt(1 - q * q);
  };
}

/**
 * Hair with a shape of its own: a skin pulled over a distance field. o: { f(ax or x, y, z) distance, box: { from, axis… }, … }
 * Rays go out from `at` through a globe; good for buns, clouds and top knots.
 */
export function blob(K, o) {
  const { at, f } = o;
  const nc = o.cols ?? K.n(14, 8);
  const nr = o.rows ?? K.n(8, 5);
  const P = [];
  for (let r = 0; r <= nr; r++) {
    const e = Math.PI / 2 - (Math.PI * r) / nr;
    P.push(
      Array.from({ length: nc + 1 }, (_, i) => {
        const a = (TAU * i) / nc;
        const d = dirOf(a, clamp(e, -1.56, 1.56));
        const h = lastHit(f, at, d, o.far ?? 14);
        return at.map((v, k) => v + d[k] * h);
      }),
    );
  }
  K.hangOn(o.bone ?? I.head, () =>
    K.grid(o.mat || 'cloth', P, {
      wrap: true,
      flip: true,
      tint: o.tint === undefined ? '@hair' : o.tint,
      gloss: o.gloss ?? 0.75,
      weave: o.weave ?? 0,
      normal: (r, i, p) => slope(f, p, 0.25),
      pole: [0, 1, 0],
      paint: (r, i, p) => o.shade?.(p) ?? 1,
    }),
  );
}

/** A lock, plait or roll along points: pts [[x,y,z,r], …]. o: { bone | weights, twist, mat, tint } */
export function tress(K, pts, o = {}) {
  const keys = pts.map(([x, y, z, r, f]) => ({ at: [x, y, z], w: r, f: f ?? r, sub: o.sub ?? 1 }));
  const go = () =>
    K.loft(o.mat || 'cloth', keys, {
      cols: o.cols ?? K.n(7, 5),
      tint: o.tint === undefined ? '@hair' : o.tint,
      gloss: o.gloss ?? 0.7,
      weave: o.weave ?? 0,
      caps: o.caps ?? [true, true],
      push: o.push,
      paint: o.paint,
      front: o.front,
    });
  if (o.weights || o.bone !== undefined) K.hangOn(o.weights || o.bone, go);
  else go();
}

/** Half a moustache (or eyebrow, or sideboard) laid on the face: pts [[x, y, r, lift], …] on the left; mirrored. */
export const tuft = (K, F, pts, o = {}) =>
  K.hangOn(o.bone ?? I.head, () =>
    K.both(() =>
      tress(
        K,
        pts.map(([x, y, r, lift = 0.3]) => [x, y, F.front(x, y) + lift, r, r * (o.deep ?? 0.8)]),
        {
          sub: K.fine ? 2 : 1,
          cols: K.n(8, 5),
          front: [0, 0, 1],
          push: (a, t) => Math.sin(a * 5 + t * 2) * 0.06,
          paint: (a, t) => 0.86 + 0.2 * Math.sin(a * 5 + t * 2),
          ...o,
        },
      ),
    ),
  );

/** A moustache or beard as a skin over a field laid on the face. f(ax, y, z) in centimetres; rays go forward from inside the mouth. */
export function whiskers(K, F, o) {
  const nc = o.cols ?? K.n(18, 10);
  const nr = o.rows ?? K.n(7, 5);
  const [x0, x1] = o.x; // half width, inner to outer
  const P = [];
  for (let r = 0; r <= nr; r++) {
    const v = r / nr;
    P.push(
      Array.from({ length: nc + 1 }, (_, i) => {
        const u = (i / nc) * 2 - 1;
        const x = u * lerp(x0, x1, 1);
        const y = o.line(Math.abs(u), v);
        const skin = F.front(x, y);
        const h = o.f(Math.abs(u), v) * (v === 0 || v === 1 ? 0 : 1);
        return [x, y, skin + h - (v === 0 || v === 1 || Math.abs(u) > 0.999 ? 0.25 : 0)];
      }),
    );
  }
  K.hangOn(o.bone ?? I.head, () =>
    K.grid(o.mat || 'cloth', P, {
      tint: o.tint === undefined ? '@hair' : o.tint,
      flip: true,
      gloss: 0.75,
      weave: 0,
      paint: (r, i) => {
        const u = Math.abs((i / nc) * 2 - 1);
        return (o.shade?.(u, r / nr) ?? 1) * (0.8 + 0.3 * ((i * 7) % 3 === 0 ? 0 : 1));
      },
    }),
  );
}
export { egg, smin };

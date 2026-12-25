// Things close to one particular window: the hoops the trams run through, and the furniture on the roofs.
import { TAU, clamp, makeRng, smooth } from '../../core/util.js';
import { Geo, K } from './geo.js';
import { LAMP, sag } from './lights.js';

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const len = (a) => Math.hypot(a[0], a[1], a[2]) || 1;

/** A soft line through some points: at(k) for k 0..1, evenly paced. */
export function softPath(pts) {
  const n = pts.length - 1;
  const raw = (t) => {
    const i = Math.min(n - 1, Math.floor(t * n));
    const f = t * n - i;
    const p = [pts[Math.max(0, i - 1)], pts[i], pts[i + 1], pts[Math.min(n, i + 2)]];
    return [0, 1, 2].map((c) => {
      const [a, b, d, e] = p.map((q) => q[c]);
      return 0.5 * (2 * b + (d - a) * f + (2 * a - 5 * b + 4 * d - e) * f * f + (3 * b - a - 3 * d + e) * f * f * f);
    });
  };
  const N = 200;
  const run = [0];
  let was = raw(0);
  for (let i = 1; i <= N; i++) {
    const q = raw(i / N);
    run.push(run[i - 1] + len(sub(q, was)));
    was = q;
  }
  const total = run[N];
  const at = (k) => {
    const want = clamp(k) * total;
    let i = 1;
    while (i < N && run[i] < want) i++;
    const f = (want - run[i - 1]) / (run[i] - run[i - 1] || 1);
    return raw((i - 1 + f) / N);
  };
  return { at, total };
}

/**
 * Lit iron hoops hung across the Gap every half kilometre or so, with the tram wire through the middle of them.
 * lean: the bar is three-cornered, with its edge outward, and there is less rope in the ropes.
 */
export function tramline(path, lamps, wires, { every = 5.2, r = 0.2, q = 1, lean = false } = {}) {
  const g = new Geo();
  const rng = makeRng('hoops');
  const n = Math.round(path.total / every);
  const hoops = [];
  const seg = q ? 40 : lean ? 26 : 30;
  for (let i = 1; i < n; i++) {
    const k = i / n;
    const c = path.at(k);
    const d = sub(path.at(Math.min(1, k + 0.004)), path.at(Math.max(0, k - 0.004)));
    const l = len(d);
    const t = d.map((v) => v / l);
    const right = [-t[2], 0, t[0]];
    const rl = len(right);
    for (let j = 0; j < 3; j++) right[j] /= rl;
    const up = [right[1] * t[2] - right[2] * t[1], right[2] * t[0] - right[0] * t[2], right[0] * t[1] - right[1] * t[0]].map((v) => -v);
    if (up[1] < 0) for (let j = 0; j < 3; j++) up[j] *= -1;
    const at = (a, R, o) => [0, 1, 2].map((j) => c[j] + (right[j] * Math.sin(a) + up[j] * Math.cos(a)) * R + t[j] * o);
    // the hoop: a square bar bent round, its inner face lit
    const w = 0.022;
    for (let j = 0; j < seg; j++) {
      const [a, b] = [(j / seg) * TAU, ((j + 1) / seg) * TAU];
      const ring = (R0, R1, o0, o1, kind, back) => {
        g.paint(kind, 0, 0.3 + 0.5 * rng(), 0);
        if (back) g.quad(at(b, R0, o0), at(a, R0, o0), at(a, R1, o1), at(b, R1, o1));
        else g.quad(at(a, R0, o0), at(b, R0, o0), at(b, R1, o1), at(a, R1, o1));
      };
      const [far, edge] = lean ? [r + w * 1.3, 0] : [r + w, w];
      ring(r, far, -w, -edge, K.trim);
      ring(r, far, w, edge, K.trim, true);
      ring(r, r, -w, w, K.brass, true);
      if (!lean) ring(far, far, -w, w, K.trim);
    }
    for (let j = 0; j < 12; j++) {
      const a = (j / 12) * TAU;
      lamps.add(at(a, r - 0.006, 0), j % 6 ? LAMP.CREAM : LAMP.RED, j % 6 ? 2.6 : 5, 0.008);
    }
    // stays to the walls, and the hanger that holds the wire
    for (const s of [-1, 1])
      for (const e of [-3, 4])
        wires.add(sag(at(s * 1.35, r + w, 0), [s * 20.6, c[1] + e + rng() * 2, c[2]], 0.5, lean ? 5 : 10), 0.0022);
    hoops.push(k);
  }
  const line = [];
  for (let i = 0; i <= 120; i++) line.push(path.at(i / 120));
  for (const [x, y] of [
    [0, 0.052],
    [-0.02, -0.03],
    [0.02, -0.03],
  ])
    wires.add(
      line.map((p) => [p[0] + x, p[1] + y, p[2]]),
      0.0009,
    );
  return { g, hoops };
}

/**
 * What stands about on the roofs, so there is something the size of a house between the player and the horizon.
 * put(along, height, across) -> S. keep: radius round the origin to leave clear (the level is there).
 */
export function furniture(g, lamps, put, { reach = 14, wide = 9, keep = 1.1, n = 60, seed = 'roof', q = 1 } = {}) {
  const f = new Geo();
  const rng = makeRng(seed);
  const seg = q ? 14 : 9;
  const spots = [];
  const free = (x, z, r) => Math.hypot(x, z) > keep + r && spots.every((s) => Math.hypot(s[0] - x, s[1] - z) > s[2] + r);
  for (let i = 0; i < n; i++) {
    const near = Math.pow(rng(), 1.7);
    const a = rng() * TAU;
    const [x, z] = [Math.cos(a) * (keep + near * reach), Math.sin(a) * Math.min(wide, keep + near * reach)];
    const kind = rng();
    const s = rng.range(0.7, 1.5) * (0.6 + near * 1.2);
    if (!free(x, z, s * 0.3)) continue;
    spots.push([x, z, s * 0.3]);
    const seed_ = rng();
    if (kind < 0.42) {
      // a ship's ventilator: a bronze cowl on a stalk, all turned the same way, listening
      const [r, h] = [0.055 * s, 0.34 * s];
      f.paint(K.trim, 0, seed_, 0).lathe([x, 0, z], [0, 1, 0], [[r * 1.7, 0], [r * 1.7, 0.03 * s], [r, 0.05 * s], [r, h]], { seg });
      const bend = 5;
      let was = null;
      for (let j = 0; j <= bend; j++) {
        const t = (j / bend) * Math.PI * 0.5;
        const c = [x + (1 - Math.cos(t)) * r * 2.2, h + Math.sin(t) * r * 2.2];
        const rr = r * (1 + 1.25 * (j / bend) ** 2);
        const ring = [];
        for (let k = 0; k <= seg; k++) {
          const b = (k / seg) * TAU;
          ring.push([[c[0] + Math.cos(b) * rr * Math.cos(t), c[1] - Math.cos(b) * rr * Math.sin(t), z + Math.sin(b) * rr],
            [Math.cos(b) * Math.cos(t), -Math.cos(b) * Math.sin(t), Math.sin(b)]]);
        }
        if (was) {
          f.paint(K.brass, 0, seed_, 0);
          const base = f.nv;
          for (let k = 0; k <= seg; k++) {
            f.v(was[k][0], was[k][1], k * 4, 0);
            f.v(ring[k][0], ring[k][1], k * 4, 8);
          }
          for (let k = 0; k < seg; k++) {
            const o = base + k * 2;
            f.tri(o, o + 1, o + 3);
            f.tri(o, o + 3, o + 2);
          }
        }
        was = ring;
      }
      // the dark inside
      f.paint(K.dark, 0, seed_, 0);
      const c = f.v([x + r * 1.7, h + r * 2.2, z], [1, 0, 0], 0, 0);
      const base = f.nv;
      for (const p of was) f.v(p[0], [1, 0, 0], 0, 0);
      for (let k = 0; k < seg; k++) f.tri(c, base + k + 1, base + k);
    } else if (kind < 0.62) {
      // a mast with stays and lamps
      const h = 0.9 * s;
      f.paint(K.trim, 0, seed_, 0).lathe([x, 0, z], [0, 1, 0], [[0.05 * s, 0], [0.012, 0.12 * s], [0.007, h]], { seg: 5 });
      for (const [y, w] of [[0.62, 0.16], [0.8, 0.1]]) f.rod([x, h * y, z - w * s], [x, h * y, z + w * s], 0.005, { seg: 4 });
      lamps.add(put(x, h + 0.01, z), LAMP.RED, 12, 0.05, { blink: 0.4, phase: rng() });
      for (const w of [-0.16, 0.16]) lamps.add(put(x, h * 0.62, z + w * s), LAMP.CREAM, 5, 0.022);
    } else if (kind < 0.82) {
      // a lantern-roofed hut with somebody in it
      const [w, h, d] = [0.24 * s, 0.13 * s, 0.17 * s];
      f.paint(K.house, 0, seed_, h * 100).box([x, h / 2, z], [w, h, d], { skip: 'y-y+' });
      f.paint(K.plate, 0, seed_, 0).box([x, h + 0.012, z], [w * 1.12, 0.024, d * 1.16], { skip: 'y-' });
      f.paint(K.house, 0, seed_, 6).box([x, h + 0.045, z], [w * 0.6, 0.042, d * 0.5], { skip: 'y-y+' });
      f.paint(K.plate, 0, seed_, 0).box([x, h + 0.072, z], [w * 0.7, 0.012, d * 0.62], { skip: 'y-' });
      lamps.add(put(x + w * 0.62, h * 0.8, z), LAMP.AMBER, 6, 0.02);
    } else {
      // a tank on its side in cradles
      const [r, l] = [0.085 * s, 0.42 * s];
      f.paint(K.bone, 0, seed_, 0).lathe([x - l / 2, r * 1.35, z], [1, 0, 0],
        [[0, 0], [r * 0.7, 0.012], [r, 0.05, K.trim], [r, l - 0.05, K.bone], [r * 0.7, l - 0.012], [0, l]], { seg });
      f.paint(K.dark, 0, seed_, 0);
      for (const o of [-0.3, 0.3]) f.box([x + o * l, r * 0.4, z], [0.035 * s, r * 0.9, r * 1.6], { skip: 'y-' });
    }
  }
  g.copy(f, put, handed(put));
}
/** Whether put() turns right hands into left ones. */
function handed(put) {
  const o = put(0, 0, 0);
  const [a, b, c] = [sub(put(1e-3, 0, 0), o), sub(put(0, 1e-3, 0), o), sub(put(0, 0, 1e-3), o)];
  return a[0] * (b[1] * c[2] - b[2] * c[1]) - a[1] * (b[0] * c[2] - b[2] * c[0]) + a[2] * (b[0] * c[1] - b[1] * c[0]) < 0;
}
export { smooth };

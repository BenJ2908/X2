// The picture book every effect draws from: 32 small shapes on one sheet, worked out once in plain arithmetic.
// Red is how solid a shape is, green is how hot (or pale) it is, blue and alpha are the way its surface leans.
import * as THREE from 'three';
import { clamp, makeRng, smoothstep, TAU } from '../../core/util.js';

const S = 128; // pixels across one shape
export const COLS = 8;
export const ROWS = 4;

/** Where each shape sits on the sheet. */
export const CELL = {
  dot: 0,
  streak: 1,
  arc: 2,
  fleck: 3,
  filing: 4,
  ringlet: 5,
  bar: 6,
  grains: 7,
  puff: 8,
  puff2: 9,
  puff3: 10,
  wool: 11,
  tuft: 12,
  tuft2: 13,
  wisp: 14,
  grains2: 15,
  chip: 16,
  chip2: 17,
  splinter: 18,
  shard: 19,
  drop: 20,
  stitch: 21,
  crumb: 22,
  chad: 23,
  dent: 24,
  pit: 25,
  split: 26,
  crack: 27,
  scuff: 28,
  nap: 29,
  figure: 30,
  burn: 31,
};

function hash(x, y, s) {
  let t = Math.imul((x * 374761393 + y * 668265263 + s * 982451653) | 0, 1274126177);
  t ^= t >>> 15;
  return (Math.imul(t, 2246822519) >>> 0) / 4294967296;
}
function noise(x, y, s) {
  const i = Math.floor(x);
  const j = Math.floor(y);
  const f = x - i;
  const g = y - j;
  const a = f * f * (3 - 2 * f);
  const b = g * g * (3 - 2 * g);
  const p = hash(i, j, s);
  const q = hash(i + 1, j, s);
  const r = hash(i, j + 1, s);
  return p + (q - p) * a + (r - p) * b + (p - q - r + hash(i + 1, j + 1, s)) * a * b;
}
function fbm(x, y, s, n = 4) {
  let v = 0;
  let a = 0.5;
  for (let i = 0; i < n; i++) {
    v += a * noise(x, y, s + i);
    a *= 0.5;
    x *= 2.03;
    y *= 2.03;
  }
  return v / (1 - Math.pow(0.5, n));
}

/** One shape being drawn. x and y run -1..1 with y up. */
class Cell {
  constructor(seed) {
    this.solid = new Float32Array(S * S);
    this.hot = new Float32Array(S * S);
    this.high = new Float32Array(S * S);
    this.rng = makeRng(seed + 11);
    this.seed = seed;
  }
  /** fn(x, y) -> [solid, hot, height] for every pixel. */
  fill(fn) {
    for (let j = 0, k = 0; j < S; j++)
      for (let i = 0; i < S; i++, k++) {
        const [a, h = 0, z = 0] = fn((i + 0.5) / (S / 2) - 1, (j + 0.5) / (S / 2) - 1);
        this.solid[k] = Math.max(this.solid[k], clamp(a));
        this.hot[k] = Math.max(this.hot[k], clamp(h));
        this.high[k] = Math.max(this.high[k], z);
      }
  }
  /** Multiply what is there. fn(x, y, solid) -> new solid */
  carve(fn) {
    for (let j = 0, k = 0; j < S; j++)
      for (let i = 0; i < S; i++, k++) this.solid[k] = clamp(fn((i + 0.5) / (S / 2) - 1, (j + 0.5) / (S / 2) - 1, this.solid[k]));
  }
  /** A stroke that tapers from w0 to w1, painted over what is there. */
  line(x0, y0, x1, y1, w0, w1, v = 1, hot = 0) {
    const px = 1.2 / S;
    const pad = Math.max(w0, w1) + px * 2;
    const at = (q) => Math.floor((q + 1) * (S / 2));
    const dx = x1 - x0;
    const dy = y1 - y0;
    const l2 = dx * dx + dy * dy || 1e-9;
    for (let j = Math.max(0, at(Math.min(y0, y1) - pad)); j <= Math.min(S - 1, at(Math.max(y0, y1) + pad)); j++)
      for (let i = Math.max(0, at(Math.min(x0, x1) - pad)); i <= Math.min(S - 1, at(Math.max(x0, x1) + pad)); i++) {
        const x = (i + 0.5) / (S / 2) - 1;
        const y = (j + 0.5) / (S / 2) - 1;
        const t = clamp(((x - x0) * dx + (y - y0) * dy) / l2);
        const d = Math.hypot(x - x0 - dx * t, y - y0 - dy * t);
        const w = w0 + (w1 - w0) * t;
        const c = v * smoothstep(w + px, w - px, d) * Math.min(1, w / px);
        if (c < 0.004) continue;
        const k = j * S + i;
        this.solid[k] = Math.max(this.solid[k], c);
        this.hot[k] += (hot - this.hot[k]) * c;
        this.high[k] += Math.sqrt(Math.max(0, 1 - (d * d) / (w * w + 1e-6))) * w * c;
      }
  }
  /** A hair that wanders. bend: radians per unit of length, wild: how much that changes. */
  hair(x, y, a, len, w, bend, wild, v = 1, hot = 0) {
    const n = Math.max(3, Math.round(len / 0.07));
    for (let i = 0; i < n; i++) {
      const X = x + (Math.cos(a) * len) / n;
      const Y = y + (Math.sin(a) * len) / n;
      this.line(x, y, X, Y, w * (1 - (i / n) * 0.7), w * (1 - ((i + 1) / n) * 0.7), v * (1 - (i / n) * 0.35), hot);
      x = X;
      y = Y;
      a += ((bend + (this.rng() - 0.5) * wild) * len) / n;
    }
  }
  /** A closed polygon with flat facets. pts: [[x,y],...] counter-clockwise */
  facet(pts, lean, hot = 0) {
    const n = pts.length;
    this.fill((x, y) => {
      let d = 9;
      let e = 0;
      for (let i = 0; i < n; i++) {
        const [ax, ay] = pts[i];
        const [bx, by] = pts[(i + 1) % n];
        const l = Math.hypot(bx - ax, by - ay);
        const q = ((bx - ax) * (y - ay) - (by - ay) * (x - ax)) / l;
        if (q < d) {
          d = q;
          e = i;
        }
      }
      if (d < -0.03) return [0, 0, 0];
      const edge = smoothstep(0.1, 0.02, d);
      return [smoothstep(-0.012, 0.012, d), hot + edge * 0.75, Math.min(d, 0.16) * 2.2 + (x * lean[0] + y * lean[1]) * 0.5 + (e % 2) * 0.04 + 1];
    });
  }
}

/** Fades a shape out before the edge of its cell, so neighbours never bleed in. */
const vignette = (r) => smoothstep(0.97, 0.7, r);

/** Overlapping soft balls, worn thin by noise. The lumps give smoke a lit side; the noise keeps its edge from looking drawn. */
function puff(c, lumps, wear) {
  const { rng, seed } = c;
  const balls = [];
  for (let i = 0; i < lumps; i++) {
    const a = i * 2.4 + rng() * 0.9;
    const q = 0.46 * Math.sqrt((i + 0.3) / lumps);
    balls.push([Math.cos(a) * q, Math.sin(a) * q, rng.range(0.2, 0.36)]);
  }
  c.fill((x, y) => {
    const X = x + (fbm(x * 1.8 + 7, y * 1.8, seed, 3) - 0.5) * 0.3;
    const Y = y + (fbm(x * 1.8, y * 1.8 + 9, seed + 5, 3) - 0.5) * 0.3;
    let sum = 0;
    let top = 0;
    for (const [bx, by, br] of balls) {
      const g = Math.exp((-1.4 * ((X - bx) * (X - bx) + (Y - by) * (Y - by))) / (br * br));
      sum += g;
      top += Math.pow(g * br, 4); // a soft maximum: lumps without creases between them
    }
    const n = fbm(x * 3.6 + 3, y * 3.6, seed + 9, 5) - 0.5;
    const thick = sum * 0.62 + n * wear;
    return [Math.pow(smoothstep(0.06, 1.05, thick), 1.15) * vignette(Math.hypot(x, y)) * 0.94, 0, Math.pow(top, 0.25) * 1.9 + n * 0.34 + sum * 0.12];
  });
}

/** A handful of sand thrown in the air: many specks for the price of one. */
function grains(c, n, spread) {
  const { rng } = c;
  for (let i = 0; i < n; i++) {
    const a = rng() * TAU;
    const r = spread * Math.pow(rng(), 0.62);
    const w = rng.range(0.014, 0.04) * (1.25 - r * 0.6);
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    c.line(x, y, x + w * 0.7, y + w * 0.3, w, w * 0.8, rng.range(0.6, 1), rng.range(0, 0.8));
  }
}

/** A pinch of felt: a loose tangle, thick in the middle, with a few ends that got away. */
function tuft(c, mass, rx, ry, ends) {
  const { rng, seed } = c;
  c.fill((x, y) => {
    const q = fbm(x * 4.5, y * 4.5, seed, 4) - 0.5;
    const r = Math.hypot(x / rx, y / ry) + q * 1.25;
    return [smoothstep(1.02, 0.3, r) * 0.9, 0.12 + q * 0.2, Math.max(0, 1 - r) * 0.42 + q * 0.1];
  });
  for (let i = 0; i < mass; i++) {
    const a = rng() * TAU;
    const r = Math.sqrt(rng()) * 0.86;
    const turn = rng() < 0.5 ? 1 : -1;
    const lean = a + turn * rng.range(1.1, 1.9); // along the tangle rather than out of it, or it looks like a spider
    const w = rng.range(0.011, 0.024);
    c.hair(
      Math.cos(a) * r * rx,
      Math.sin(a) * r * ry,
      lean,
      rng.range(0.16, 0.42),
      w,
      turn * rng.range(2, 9),
      7,
      rng.range(0.35, 0.85),
      rng.range(0, 0.75),
    );
  }
  for (let i = 0; i < ends; i++) {
    const a = rng() * TAU;
    const x = Math.cos(a) * rx * 0.8;
    const y = Math.sin(a) * ry * 0.8;
    c.hair(x, y, a + rng.range(-1.2, 1.2), rng.range(0.2, 0.44), rng.range(0.01, 0.017), rng.range(-8, 8), 8, rng.range(0.4, 0.8), rng() * 0.5);
  }
  c.carve((x, y, v) => v * vignette(Math.hypot(x, y)));
}

/** Uneven polygon with n corners. */
function rough(rng, n, rx, ry) {
  const p = [];
  for (let i = 0; i < n; i++) {
    const a = ((i + rng.range(-0.28, 0.28)) / n) * TAU;
    const r = rng.range(0.7, 1);
    p.push([Math.cos(a) * rx * r, Math.sin(a) * ry * r]);
  }
  return p;
}

const SHAPES = {
  dot: (c) =>
    c.fill((x, y) => {
      const r = Math.hypot(x, y);
      return [Math.exp(-r * r * 9) * vignette(r), Math.exp(-r * r * 34)];
    }),
  // head at +x, tail thinning out toward -x
  streak: (c) =>
    c.fill((x, y) => {
      const s = clamp((x + 0.94) / 1.78);
      const w = 0.5 * Math.pow(s, 0.8) * (x > 0.6 ? Math.sqrt(clamp(1 - ((x - 0.6) / 0.34) ** 2)) : 1) + 1e-4;
      const d = Math.abs(y) / w;
      return [Math.exp(-d * d * 2.2) * Math.pow(s, 1.4) * smoothstep(0.96, 0.9, x), Math.exp(-d * d * 8) * smoothstep(0.35, 0.95, s)];
    }),
  // a slice of a ring, bulging toward +x: how a cartoonist draws a bell ringing
  arc: (c) =>
    c.fill((x, y) => {
      const r = Math.hypot(x + 0.62, y);
      const a = Math.atan2(y, x + 0.62);
      const w = 0.075 * Math.pow(clamp(1 - (a / 0.68) ** 2), 0.7) + 1e-4;
      const d = (r - 1.28) / w;
      return [Math.exp(-d * d) * smoothstep(0.7, 0.5, Math.abs(a)), Math.exp(-d * d * 4)];
    }),
  fleck: (c) =>
    c.facet(
      [
        [-0.8, -0.12],
        [0.1, -0.3],
        [0.86, 0.02],
        [0.2, 0.26],
        [-0.6, 0.18],
      ],
      [0.2, 0.5],
      0.3,
    ),
  // a curl of brass off the lathe
  filing: (c) => {
    const n = 26;
    let x = -0.74;
    let y = -0.3;
    let a = 0.95;
    for (let i = 0; i < n; i++) {
      const t = i / n;
      const w = 0.085 * Math.sin(Math.PI * Math.min(1, t * 1.1 + 0.12));
      const X = x + Math.cos(a) * 0.088;
      const Y = y + Math.sin(a) * 0.088;
      c.line(x, y, X, Y, w, w, 1, 0.12 + 0.85 * Math.pow(0.5 + 0.5 * Math.cos(a * 2.2), 3));
      x = X;
      y = Y;
      a -= 0.075 + t * t * 0.34;
    }
  },
  ringlet: (c) =>
    c.fill((x, y) => {
      const d = (Math.hypot(x, y) - 0.72) / 0.085;
      return [Math.exp(-d * d) + Math.exp(-d * d * 0.12) * 0.16 * smoothstep(0.97, 0.8, Math.hypot(x, y)), Math.exp(-d * d * 3)];
    }),
  bar: (c) =>
    c.fill((x, y) => {
      const d = Math.hypot(Math.max(0, Math.abs(x) - 0.66), Math.max(0, Math.abs(y) - 0.2)) - 0.18;
      return [smoothstep(0.02, -0.02, d), smoothstep(0, -0.16, d), clamp(-d) * 2];
    }),
  grains: (c) => grains(c, 54, 0.88),
  puff: (c) => puff(c, 9, 1.1),
  puff2: (c) => puff(c, 6, 1.3),
  puff3: (c) => puff(c, 13, 1.0),
  // a ball of dark wool with a halo of loose ends
  wool: (c) => {
    const { rng, seed } = c;
    c.fill((x, y) => {
      const r = Math.hypot(x, y);
      const n = fbm(x * 4 + 2, y * 4, seed, 4) - 0.5;
      return [smoothstep(0.7, 0.24, r + n * 0.3) * 0.96, 0.06, Math.sqrt(clamp(1 - r * r * 2.2)) * 0.4];
    });
    for (let i = 0; i < 150; i++) {
      const a = rng() * TAU;
      const r = Math.sqrt(rng()) * 0.5;
      c.hair(
        Math.cos(a) * r,
        Math.sin(a) * r,
        a + rng.range(1, 2.1),
        rng.range(0.25, 0.6),
        rng.range(0.012, 0.03),
        rng.range(2, 5),
        5,
        rng.range(0.2, 0.6),
        rng() * 0.8,
      );
    }
    for (let i = 0; i < 150; i++) {
      const a = rng() * TAU;
      const r = rng.range(0.4, 0.62);
      c.hair(
        Math.cos(a) * r,
        Math.sin(a) * r,
        a + rng.range(0.4, 1.7),
        rng.range(0.18, 0.42),
        rng.range(0.008, 0.014),
        rng.range(1, 6),
        7,
        rng.range(0.2, 0.6),
        rng() * 0.4,
      );
    }
    c.carve((x, y, v) => v * vignette(Math.hypot(x, y)));
  },
  tuft: (c) => tuft(c, 90, 0.62, 0.46, 12),
  tuft2: (c) => tuft(c, 70, 0.7, 0.3, 16),
  wisp: (c) => {
    const { seed } = c;
    c.fill((x, y) => {
      const n = fbm(x * 1.5 + 4, y * 5 + Math.sin(x * 2.4) * 0.9, seed, 5);
      const body = smoothstep(0.62, 0.1, Math.abs(y) + (n - 0.5) * 0.7) * smoothstep(0.98, 0.35, Math.abs(x));
      return [body * smoothstep(0.32, 0.68, n), 0, n * 0.8];
    });
  },
  grains2: (c) => grains(c, 24, 0.7),
  chip: (c) => c.facet(rough(c.rng, 6, 0.74, 0.6), [0.3, 0.8]),
  chip2: (c) => c.facet(rough(c.rng, 5, 0.8, 0.44), [-0.4, 0.7]),
  splinter: (c) => {
    c.facet(
      [
        [-0.92, -0.02],
        [-0.3, -0.12],
        [0.5, -0.085],
        [0.92, 0.03],
        [0.35, 0.07],
        [-0.35, 0.1],
      ],
      [0, 0.9],
    );
    c.line(-0.7, 0.0, 0.6, -0.01, 0.012, 0.004, 1, 0.8);
  },
  shard: (c) =>
    c.facet(
      [
        [-0.66, -0.5],
        [0.78, -0.24],
        [-0.12, 0.74],
      ],
      [0.5, 0.6],
      0.1,
    ),
  drop: (c) =>
    c.fill((x, y) => {
      const r = Math.hypot(x, y) / 0.62;
      const g = Math.exp(-((x + 0.2) ** 2 + (y - 0.24) ** 2) * 26);
      return [
        smoothstep(1.02, 0.94, r) * (0.35 + 0.65 * smoothstep(0.4, 1, r)),
        clamp(g + smoothstep(0.8, 1, r) * 0.35),
        Math.sqrt(clamp(1 - r * r)),
      ];
    }),
  // one stitch of thick thread
  stitch: (c) =>
    c.fill((x, y) => {
      const d = Math.hypot(Math.max(0, Math.abs(x) - 0.62), y) / 0.26;
      const twist = 0.5 + 0.5 * Math.sin(x * 15 + y * 9);
      return [smoothstep(1.05, 0.8, d), smoothstep(1, 0.1, d) * (0.6 + twist * 0.4), Math.sqrt(clamp(1 - d * d)) * 0.4 + twist * 0.08];
    }),
  crumb: (c) => {
    const { rng } = c;
    for (let i = 0; i < 9; i++) {
      const a = rng() * TAU;
      const r = 0.5 * Math.sqrt(rng());
      const w = rng.range(0.08, 0.2);
      c.line(Math.cos(a) * r, Math.sin(a) * r, Math.cos(a) * r + 0.03, Math.sin(a) * r, w, w * 0.9, 1, rng() * 0.3);
    }
  },
  // the little oblong punched out of a card
  chad: (c) =>
    c.fill((x, y) => {
      const d = Math.hypot(Math.max(0, Math.abs(x) - 0.62), Math.max(0, Math.abs(y) - 0.32)) - 0.1;
      return [smoothstep(0.015, -0.015, d), smoothstep(-0.12, 0, d) * 0.6, x * 0.3 + 1];
    }),

  // ---- marks left on surfaces: green is pale (1) or dark (0) ----
  dent: (c) => {
    const { rng } = c;
    c.fill((x, y) => {
      const r = Math.hypot(x, y);
      const lit = 0.5 + 0.5 * clamp((x * 0.4 - y * 0.9) / Math.max(r, 0.05), -1, 1);
      const bowl = smoothstep(0.36, 0.3, r);
      const lip = Math.exp(-(((r - 0.37) / 0.06) ** 2));
      const soot = smoothstep(0.9, 0.2, r) * 0.42;
      return [Math.max(bowl * 0.92, lip * 0.95, soot), bowl > lip ? lit * 0.62 : 0.35 + (1 - lit) * 0.65 * lip, 0];
    });
    for (let i = 0; i < 13; i++) {
      const a = rng() * TAU;
      const r = rng.range(0.38, 0.46);
      const q = r + rng.range(0.1, 0.42);
      c.line(Math.cos(a) * r, Math.sin(a) * r, Math.cos(a) * q, Math.sin(a) * q, 0.014, 0.003, rng.range(0.4, 0.9), 0.95);
    }
  },
  pit: (c) => {
    const { rng, seed } = c;
    c.fill((x, y) => {
      const a = Math.atan2(y, x);
      const r = Math.hypot(x, y);
      const edge = 0.4 + (fbm(Math.cos(a) * 2 + 5, Math.sin(a) * 2 + 5, seed, 4) - 0.5) * 0.5;
      const q = fbm(x * 9, y * 9, seed + 3, 3);
      const shade = 0.5 + ((x * 0.35 - y * 0.8) / Math.max(edge, 0.1)) * 0.55 + (q - 0.5) * 0.4;
      const dust = smoothstep(0.92, 0.3, r + (q - 0.5) * 0.3) * 0.3;
      const inside = smoothstep(edge + 0.03, edge - 0.03, r);
      return [Math.max(inside * 0.95, dust), inside > 0.3 ? clamp(shade) * 0.8 : 0.85, 0];
    });
    for (let i = 0; i < 6; i++) c.hair(0, 0, rng() * TAU, rng.range(0.55, 0.86), 0.016, 0, 9, 0.8, 0.08);
  },
  split: (c) => {
    const { rng } = c;
    c.fill((x, y) => {
      const w = 0.2 * Math.sqrt(clamp(1 - (y / 0.62) ** 2));
      return [w > 0 ? smoothstep(w + 0.02, w - 0.03, Math.abs(x)) * smoothstep(0, 0.08, w) * 0.95 : 0, 0.06, 0];
    });
    for (let i = 0; i < 34; i++) {
      const x = rng.range(-0.24, 0.24);
      const y = rng.range(-0.5, 0.5);
      const l = rng.range(0.15, 0.46);
      c.line(x, y - l / 2, x + rng.range(-0.05, 0.05), y + l / 2, rng.range(0.012, 0.03), 0.004, 1, rng.range(0.55, 1));
    }
  },
  crack: (c) => {
    const { rng } = c;
    const arms = 11;
    const at = [];
    for (let i = 0; i < arms; i++) {
      let a = ((i + rng.range(-0.34, 0.34)) / arms) * TAU;
      at.push(a);
      let x = 0;
      let y = 0;
      const n = rng.int(2, 5);
      for (let k = 0; k < n; k++) {
        const l = rng.range(0.12, 0.25);
        const X = x + Math.cos(a) * l;
        const Y = y + Math.sin(a) * l;
        c.line(x, y, X, Y, 0.017 * (1 - k / n) + 0.004, 0.017 * (1 - (k + 1) / n) + 0.003, 1 - k * 0.1, 1);
        x = X;
        y = Y;
        a += rng.range(-0.34, 0.34);
      }
    }
    for (let i = 0; i < arms; i++) {
      if (rng() < 0.45) continue;
      const a = at[i];
      const b = at[(i + 1) % arms];
      const r = rng.range(0.16, 0.36);
      const q = r * rng.range(0.7, 1.35);
      c.line(Math.cos(a) * r, Math.sin(a) * r, Math.cos(b) * q, Math.sin(b) * q, 0.009, 0.006, 0.8, 1);
    }
    c.fill((x, y) => [smoothstep(0.12, 0.02, Math.hypot(x, y)) * 0.9, 1, 0]);
  },
  scuff: (c) => {
    const { seed } = c;
    c.fill((x, y) => {
      const n = fbm(x * 3, y * 16, seed, 4);
      return [smoothstep(0.9, 0.2, Math.hypot(x, y * 1.7)) * smoothstep(0.35, 0.75, n) * 0.85, 0.1 + n * 0.2, 0];
    });
  },
  nap: (c) => {
    tuft(c, 110, 0.7, 0.56, 20);
    for (let k = 0; k < S * S; k++) c.hot[k] = 0.25 + c.hot[k] * 0.9; // flattened: pale tips, no bright heart
  },
  // the note burns its own picture into the paint
  figure: (c) => {
    const { seed } = c;
    c.fill((x, y) => {
      const r = Math.hypot(x, y);
      const a = Math.atan2(y, x);
      const f = Math.cos(6 * a) * Math.sin(r * 6.6 - 0.5) * 0.9 + Math.cos(r * 13 + 0.6) * 0.62;
      const line = smoothstep(0.24, 0.04, Math.abs(f));
      const q = fbm(x * 14, y * 14, seed, 2);
      return [line * smoothstep(0.92, 0.55, r) * (0.55 + q * 0.7), 0.1 + q * 0.2, 0];
    });
  },
  burn: (c) => {
    const { seed } = c;
    c.fill((x, y) => {
      const r = Math.hypot(x, y);
      const n = fbm(x * 4 + 2, y * 4, seed, 5);
      return [smoothstep(0.92, 0.1, r + (n - 0.5) * 0.7) * 0.8, 0.02 + n * 0.06, 0];
    });
  },
};

/** Build the sheet. About a tenth of a second; done once. */
export function makeAtlas() {
  const W = COLS * S;
  const H = ROWS * S;
  const px = new Uint8Array(W * H * 4);
  for (const [name, n] of Object.entries(CELL)) {
    const c = new Cell(n * 37 + 5);
    SHAPES[name](c);
    const ox = (n % COLS) * S;
    const oy = Math.floor(n / COLS) * S;
    const h = c.high;
    for (let j = 0; j < S; j++)
      for (let i = 0; i < S; i++) {
        const k = j * S + i;
        const gx = h[j * S + Math.min(S - 1, i + 1)] - h[j * S + Math.max(0, i - 1)];
        const gy = h[Math.min(S - 1, j + 1) * S + i] - h[Math.max(0, j - 1) * S + i];
        const edge = i === 0 || j === 0 || i === S - 1 || j === S - 1 ? 0 : 1;
        const o = ((oy + j) * W + ox + i) * 4;
        px[o] = c.solid[k] * 255 * edge;
        px[o + 1] = c.hot[k] * 255;
        px[o + 2] = clamp(0.5 - gx * S * 0.012) * 255;
        px[o + 3] = clamp(0.5 - gy * S * 0.012) * 255;
      }
  }
  const t = new THREE.DataTexture(px, W, H, THREE.RGBAFormat);
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 2;
  t.needsUpdate = true;
  return t;
}

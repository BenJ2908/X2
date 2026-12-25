// Pieces of the Grand that are used more than once: pipes, trumpets, keys, louvres, lungs, columns, shoes, carved scrolls.
// Each is built in the frame it is called in; grand-model.js says where they go.
import { TAU, clamp, lerp } from '../../core/util.js';
import { TINT, shade } from './rig.js';
import { rivet } from './parts.js';
import { curve } from './fipple-model.js';

export const PAINT = {
  cream: [0.72, 0.64, 0.46],
  bottle: [0.026, 0.078, 0.062],
  celadon: [0.22, 0.36, 0.28],
  oxide: [0.27, 0.065, 0.036],
  oxblood: [0.105, 0.017, 0.014],
  gilt: [0.78, 0.52, 0.17],
  ebony: [0.014, 0.012, 0.011],
  ochre: [0.42, 0.21, 0.035],
  velvet: [0.13, 0.011, 0.014],
  walnut: [0.15, 0.072, 0.036],
  dark: [0.055, 0.026, 0.014],
};

/** A front pipe standing on its toe at the origin: gilded mouth looking toward -z, painted body. coat: colours, bottom to top. */
export function pipe(b, { r, len, coat = [PAINT.cream], seg = 14, mouth = 0.42 }) {
  const foot = Math.min(0.34, len * 0.16);
  const metal = TINT.tin;
  b.lathe('steel', { profile: [[r * 0.24, 0], [r * 0.3, 0.02], [r * 0.99, foot]], seg, crease: 0.9, vseg: 99, tint: metal, gloss: 0.8 }); // prettier-ignore
  const y0 = foot;
  const lip = y0 + mouth;
  // plain metal round the mouth, then the painted coat in bands, each with a gold line under it
  b.lathe('steel', {
    profile: [
      [r, y0],
      [r, lip],
    ],
    seg,
    vseg: 99,
    tint: metal,
    gloss: 0.8,
  });
  const n = coat.length;
  for (let i = 0; i < n; i++) {
    const a = lerp(lip, len, i / n);
    const c = lerp(lip, len, (i + 1) / n);
    b.lathe('enamel', {
      profile: [
        [r, a + 0.024],
        [r, c],
      ],
      seg,
      vseg: 99,
      tint: coat[i],
      gloss: 0.85,
    });
    b.lathe('brass', {
      profile: [
        [r, a],
        [r + 0.006, a + 0.004],
        [r + 0.006, a + 0.02],
        [r, a + 0.024],
      ],
      seg,
      vseg: 99,
      crease: 0.4,
      tint: PAINT.gilt,
    });
  }
  b.lathe('brass', { profile: [[r, len - 0.002], [r + 0.009, len], [r + 0.009, len + 0.03], [r - 0.004, len + 0.034], [r - 0.01, len - 0.05]], seg, vseg: 99, crease: 0.6, tint: PAINT.gilt }); // prettier-ignore
  b.lathe('enamel', {
    profile: [
      [r - 0.004, len + 0.022],
      [r - 0.012, len - 0.08],
      [0, len - 0.1],
    ],
    seg: 9,
    vseg: 99,
    tint: PAINT.ebony,
  });
  // the mouth: two gilded shields with a black slot between them
  const z = -r - 0.003;
  const w = r * 0.72;
  const leaf = (pts) => {
    const [p, q, s] = pts.map(([x, y]) => [x, y, z + r * (1 - Math.sqrt(1 - (x / r) ** 2)) * 0.9]);
    b.quad('brass', { p: [p, q, s, s], tint: PAINT.gilt, nu: 1, nv: 1 });
  };
  // corners go round clockwise here because they are looked at from the -z side
  leaf([
    [w, y0 + 0.05],
    [-w, y0 + 0.05],
    [0, y0 + 0.05 + r * 3.1],
  ]);
  leaf([
    [-w, y0 - 0.02],
    [w, y0 - 0.02],
    [0, y0 - 0.02 - r * 1.9],
  ]);
  b.box('enamel', { at: [0, y0 - 0.018, -r * 0.86], size: [w * 2.02, 0.066, r * 0.3], bevel: 0, tint: PAINT.ebony });
}

/** Horizontal trumpet, its mouth toward -z; the origin is where it is held. */
export function trumpet(b, { len = 1.15, r = 0.19 } = {}) {
  const out = [-Math.PI / 2, 0, 0];
  const line = curve([[0.03, -0.2], [0.034, 0.1], [0.058, len * 0.55], [0.08, len * 0.76], [0.108, len * 0.88], [r * 0.84, len * 0.965], [r, len]], 2); // prettier-ignore
  b.lathe('brass', { rot: out, profile: line, seg: 18, vseg: 99, crease: 1.2, tint: TINT.brass, gloss: 0.8 });
  b.torus('brass', { rot: out, at: [0, 0, -len], R: r, r: 0.011, seg: 18, tubeSeg: 5, tint: TINT.brass });
  // inside of the bell: dark at the bottom, warm when it speaks
  const inner = [[0, len * 0.72], [0.06, len * 0.74], [0.1, len * 0.88], [r * 0.82, len * 0.966], [r - 0.004, len - 0.002]]; // prettier-ignore
  b.lathe('brass', { rot: out, profile: inner, seg: 18, vseg: 99, crease: 1.2, tint: TINT.brassOld });
  b.sphere('glowing', {
    rot: out,
    at: [0, 0, -len * 0.75],
    r: 0.05,
    sy: 0.3,
    from: 0,
    to: Math.PI / 2,
    seg: 8,
    rings: 2,
    tint: TINT.ember,
    power: 1.1,
  });
  // boot, tuning wire and collar
  b.lathe('walnut', { rot: out, at: [0, 0, 0.12], profile: [[0, -0.16], [0.05, -0.16], [0.066, -0.13], [0.066, 0.02], [0.045, 0.06], [0.03, 0.08]], seg: 12, crease: 0.6, tint: PAINT.walnut }); // prettier-ignore
  for (const q of [0.2, 0.52])
    b.torus('brass', { rot: out, at: [0, 0, -len * q], R: lerp(0.038, 0.06, q), r: 0.012, seg: 12, tubeSeg: 5, tint: PAINT.gilt });
}

/** One octave of keys, half of them: naturals and sharps whose number is odd or even. Back edge at the origin, fronts at -z. */
export function octave(b, { w, depth, half }) {
  const k = w / 7;
  for (let i = 0; i < 7; i++) {
    if (i % 2 !== half) continue;
    const x = -w / 2 + (i + 0.5) * k;
    b.box('enamel', { at: [x, -0.022, -depth / 2], size: [k - 0.005, 0.022, depth], bevel: 0, skip: 'y- z+', tint: TINT.ivory, gloss: 0.45 });
    b.box('walnut', { at: [x, -0.044, -depth / 2], size: [k - 0.007, 0.022, depth - 0.008], bevel: 0, skip: 'y- y+ z+', tint: PAINT.walnut });
  }
  [1, 2, 4, 5, 6].forEach((i, n) => {
    if (n % 2 !== half) return;
    const x = -w / 2 + i * k;
    b.box('enamel', {
      at: [x, 0, -depth * 0.32],
      size: [k * 0.52, 0.022, depth * 0.62],
      bevel: b.lod < 1 ? 0 : 0.005,
      skip: 'y- z+',
      tint: PAINT.ebony,
      gloss: 0.4,
    });
  });
}

/** A swell shade: a tall slat standing on its pivot, which is the y axis. */
export function slat(b, { w, h, t = 0.034 }) {
  const e = t / 2;
  const x = w / 2;
  b.extrude('enamel', { rot: [-Math.PI / 2, 0, 0], d: h, bevel: 0.004, tint: PAINT.bottle, gloss: 0.7, crease: 0.9, shape: [[-x, -e * 0.4], [-x * 0.5, -e], [x * 0.5, -e], [x, -e * 0.4], [x, e * 0.4], [x * 0.5, e], [-x * 0.5, e], [-x, e * 0.4]] }); // prettier-ignore
  b.box('brass', { at: [0, h * 0.5, 0], size: [w * 0.34, h * 0.8, t + 0.006], center: true, bevel: 0.002, tint: PAINT.gilt });
  b.box('enamel', {
    at: [0, h * 0.5, 0],
    size: [w * 0.34 - 0.014, h * 0.8 - 0.014, t + 0.01],
    center: true,
    bevel: 0.002,
    tint: PAINT.bottle,
    gloss: 0.7,
  });
  for (const y of [0, h]) b.cyl('brass', { at: [0, y - 0.018, 0], r: 0.013, h: 0.036, seg: 8, bevel: 0, tint: TINT.brass });
}

/** Hotter toward the tip. */
const FIRE = [
  { tint: [0.8, 0.1, 0.01], power: 1 },
  { tint: [1, 0.24, 0.03], power: 1.5 },
  { tint: [1, 0.42, 0.1], power: 2.2 },
];
/**
 * Lung lying on its side: a pleated bag that swells toward -z, with leather bands. There is a fire in it and it shows through
 * the skin, and on the wall behind it (`back`: width and height), so that an open chest is a lit window from any distance.
 */
export function lung(b, { w, h, d, pleats = 5, back }) {
  const out = [-Math.PI / 2, 0, 0];
  const flat = (p) => {
    p.x *= w;
    p.y *= h;
  };
  const line = [];
  for (let i = 0; i <= pleats; i++) {
    const t = i / pleats;
    const r = 0.5 * Math.sqrt(1 - (t * 0.86) ** 2);
    line.push([r * 0.86, t * d - 0.02], [r, t * d + d / pleats / 2]);
  }
  line.push([0.12, d * 1.16], [0, d * 1.18]);
  const cuts = [0, 4, 8, line.length - 1];
  b.bend(flat, () => {
    FIRE.forEach((f, i) => b.lathe('glowing', { rot: out, profile: line.slice(cuts[i], cuts[i + 1] + 1), seg: 22, vseg: 99, crease: 0.4, gloss: 0.9, ...f })); // prettier-ignore
    for (let i = 0; i <= pleats; i++) {
      const [r, y] = line[i * 2 + 1];
      b.lathe('leather', { rot: out, profile: [[r - 0.012, y - 0.024], [r + 0.012, y], [r - 0.012, y + 0.024]], seg: 22, vseg: 99, crease: 1.4, tint: [0.09, 0.02, 0.013] }); // prettier-ignore
    }
    b.lathe('brass', { rot: out, at: [0, 0, -d * 1.16], profile: [[0, 0], [0.15, 0], [0.15, 0.025], [0.05, 0.05], [0, 0.05]], seg: 14, crease: 0.6, tint: TINT.brass }); // prettier-ignore
  });
  b.box('glowing', {
    at: [0, 0, -0.04],
    size: [...back, 0.01],
    center: true,
    bevel: 0,
    skip: 'z+ x- x+ y- y+',
    tint: [0.75, 0.075, 0.008],
    power: 0.9,
  });
}

/** Turned walnut column hanging down -y from the origin, with gilded rings. */
export function column(b, len, r) {
  const L = len;
  const line = [[r * 0.6, -L + 0.12], [r * 0.95, -L + 0.17], [r * 0.7, -L + 0.23], [r * 0.82, -L * 0.62], [r * 1.18, -L * 0.36], [r * 1.12, -L * 0.24], [r * 0.72, -L * 0.17], [r * 0.9, -0.1], [r * 0.7, -0.02]]; // prettier-ignore
  const flute = (p) => {
    const y = -p.y / L;
    if (y < 0.36 || y > 0.8) return;
    const a = Math.atan2(p.x, p.z);
    const f = 1 - 0.05 * (0.5 + 0.5 * Math.cos(a * 12)) * Math.sin(((y - 0.36) / 0.44) * Math.PI);
    p.x *= f;
    p.z *= f;
  };
  b.bend(flute, () => b.lathe('walnut', { profile: curve(line, 2), seg: 24, vseg: 0.16, crease: 0.8, tint: PAINT.walnut, gloss: 0.8 }));
  for (const [y, k] of [
    [-0.13, 1.0],
    [-L * 0.19, 0.86],
    [-L + 0.2, 1.02],
  ])
    b.torus('brass', { at: [0, y, 0], R: r * k * 0.88, r: 0.026, seg: 20, tubeSeg: 6, tint: PAINT.gilt });
}

/** A swell pedal big enough to stand on: rocks about the origin, toe toward -z. */
export function shoe(b, { w = 0.6, len = 1.3 } = {}) {
  const line = [];
  const N = 22;
  for (let i = 0; i < N; i++) {
    const a = (TAU * i) / N;
    const toe = Math.cos(a) > 0;
    const z = Math.cos(a) * len * 0.5;
    const x = Math.sin(a) * w * 0.5 * (toe ? 1 : 0.84) * (1 - 0.16 * Math.exp(-(((z + 0.12) / 0.2) ** 2)));
    line.push([x, z]);
  }
  const slab = (k, y, h, mat, tint, bevel, gloss) => {
    const shape = line.map(([x, z]) => [x * k, z * (1 - (1 - k) * 0.5)]).reverse();
    b.extrude(mat, { at: [0, y + h / 2, 0], rot: [-Math.PI / 2, 0, 0], d: h, center: true, bevel, tint, gloss, crease: 1, shape });
  };
  slab(1.06, -0.05, 0.075, 'brass', TINT.brass, 0.02);
  slab(0.99, 0.02, 0.03, 'rubber', [0.02, 0.02, 0.021], 0.008, 1.1);
  const ribs = b.lod < 1 ? 7 : 15;
  for (let i = 0; i < ribs; i++) {
    const z = lerp(-0.42, 0.42, i / (ribs - 1)) * len;
    const x = 0.5 * w * Math.sqrt(Math.max(0, 1 - (z / (len * 0.5)) ** 2)) * (z < 0 ? 0.94 : 0.78);
    b.box('rubber', { at: [0, 0.046, z], size: [x * 1.9, 0.022, len * 0.026], bevel: b.lod < 1 ? 0 : 0.006, tint: [0.016, 0.016, 0.017] });
  }
  for (const s of [-1, 1]) for (const z of [-0.3, 0.3]) rivet(b, [s * w * 0.4, 0.05, z * len], 0.016, null, PAINT.gilt);
}

/** Carved S-shaped bracket, w thick, standing on the origin and reaching h up; its bulge is toward -z. */
export function scroll(b, { h, d, w, tint = PAINT.walnut }) {
  const mid = curve([[0.55, 0], [0.95, 0.12], [0.98, 0.3], [0.6, 0.5], [0.42, 0.7], [0.62, 0.9], [0.45, 1]], 4); // prettier-ignore
  const front = mid.map(([x, y]) => [x * d, y * h]);
  const shape = [[0, 0], ...front, [0, h]];
  b.at({ ry: Math.PI / 2 }, () => {
    b.extrude('walnut', { d: w, center: true, bevel: 0.012, crease: 0.9, tint, shape });
    b.extrude('brass', { d: w + 0.012, center: true, bevel: 0.004, crease: 0.9, tint: PAINT.gilt, shape: [...front.map(([x, y]) => [x + 0.004, y]), ...front.map(([x, y]) => [x - 0.022, y]).reverse()] }); // prettier-ignore
  });
  for (const [x, y, r] of [
    [0.66, 0.2, 0.17],
    [0.42, 0.88, 0.12],
  ])
    // prettier-ignore
    for (const s of [-1, 1]) {
      const R = r * h * 0.42;
      b.torus('brass', { at: [s * (w / 2 + 0.004), y * h, -x * d], rot: [0, 0, Math.PI / 2], R, r: 0.012, seg: 16, tubeSeg: 5, tint: PAINT.gilt });
      b.sphere('brass', { at: [s * (w / 2 - R * 0.2), y * h - R * 0.4, -x * d], r: R * 0.4, seg: 10, rings: 5, tint: PAINT.gilt });
    }
}

/** Gilded star with little bells on its points: an organ toy that turns when it is pleased with itself. Spins about z. */
export function bellStar(b, r) {
  const shape = [];
  for (let i = 0; i < 16; i++) {
    const a = (TAU * i) / 16;
    const q = i % 2 ? r * 0.42 : r;
    shape.push([Math.sin(a) * q, Math.cos(a) * q]);
  }
  b.extrude('brass', { d: 0.03, center: true, bevel: 0.01, crease: 0.2, tint: PAINT.gilt, shape: shape.reverse() });
  b.sphere('enamel', { at: [0, -r * 0.26, 0], r: r * 0.26, seg: 14, rings: 7, tint: PAINT.oxide, gloss: 0.5 });
  for (let i = 0; i < 8; i++) {
    const a = (TAU * i) / 8;
    b.sphere('brass', { at: [Math.sin(a) * r * 1.06, Math.cos(a) * r * 1.06 - 0.03, 0], r: 0.03, seg: 8, rings: 5, tint: TINT.brass });
  }
}

/** Velvet hung in swags from a rail: radius(angle) of the rail, y of the rail, how deep it falls. arc in lathe angles. */
export function swags(b, { R, y, drop, count, arc, flat }) {
  const span = arc[1] - arc[0];
  const push = (p) => {
    const a = Math.atan2(p.x, p.z);
    let t = ((a < 0 ? a + TAU : a) - arc[0]) / span;
    t = clamp(t) * count;
    const u = Math.abs((t % 1) - 0.5) * 2; // 1 where it is pinned up
    const k = clamp((y - p.y) / drop);
    const hang = 1 - 0.62 * u * u * u;
    p.y = y - (y - p.y) * hang;
    const r = Math.hypot(p.x, p.z);
    const f = r + 0.05 * k * (1 - u) + 0.013 * Math.sin(k * 16 + u * 4) * (1 - u * 0.4) + 0.02 * u * k;
    p.x = Math.sin(a) * f;
    p.z = Math.cos(a) * f;
    flat(p);
  };
  b.bend(push, () => {
    b.lathe('cloth', { profile: [[R, y - drop], [R + 0.015, y - drop * 0.55], [R, y]], seg: count * 8, vseg: 0.045, arc, crease: 1.5, tint: PAINT.velvet }); // prettier-ignore
    b.lathe('cloth', { profile: [[R - 0.012, y], [R + 0.004, y - drop * 0.55], [R - 0.012, y - drop]], seg: count * 5, vseg: 0.2, arc, crease: 1.5, tint: shade(PAINT.velvet, 0.5) }); // prettier-ignore
    b.lathe('cloth', { profile: [[R - 0.006, y - drop - 0.045], [R + 0.016, y - drop - 0.05], [R + 0.02, y - drop], [R + 0.004, y - drop + 0.012]], seg: count * 8, vseg: 99, arc, crease: 0.7, tint: [0.62, 0.4, 0.11] }); // prettier-ignore
  });
}

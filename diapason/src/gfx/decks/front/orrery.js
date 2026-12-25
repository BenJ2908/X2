// The brass model of the station. Everything that turns is a function that also works with a ModelBuilder.
//   const mb = new ModelBuilder(); orreryStation(mb); const mesh = new THREE.Mesh(mb.geometry(), mats.actor(...));
import { TAU, frameOf, isModel, lod, mt, prop, shine } from './util.js';

const HALF = Math.PI / 2;

/** Flat graduated ring lying in the xz plane. o: r, w (width), h, ticks, tint. About 700 triangles. */
export function orreryRing(b, o = {}) {
  const r = o.r || 2.5;
  const w = o.w || 0.1;
  const h = o.h || 0.045;
  const seg = o.seg || lod(b, 64, 40);
  b.lathe('brass', { profile: [[r - w / 2, h], [r - w / 2, 0], [r + w / 2, 0], [r + w / 2, h]], seg, crease: 0.4, gloss: 0.8 });
  b.lathe('enamel', { profile: [[r + w / 2 - 0.004, h - 0.004], [r - w / 2 + 0.004, h - 0.004]], seg, tint: o.tint || 0x16282b, gloss: 0.6 });
  const n = o.ticks ?? 72;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU;
    const L = i % 6 ? 0.34 : 0.72;
    b.box('brass', {
      at: [Math.sin(a) * (r + w * (0.5 - L / 2) - 0.004), h - 0.004, Math.cos(a) * (r + w * (0.5 - L / 2) - 0.004)], ry: a,
      size: [i % 6 ? 0.007 : 0.014, 0.004, w * L], bevel: 0, skip: 'y- x- x+',
    });
  }
}

/** The Diapason in cream and brass, 4.3 m long. Origin at the yoke, tines running toward -z. About 3000 triangles. */
export function orreryStation(b, o = {}) {
  const s0 = o.s || 1;
  b.at({ s: s0 }, () => {
    const gap = 0.62; // centre of each tine from the middle line
    const L = 3.1;
    const box = (mat, x, y, z, w, h, d, q = {}) => b.box(mat, { at: [x, y, z], center: true, size: [w, h, d], bevel: 0.012, ...q });
    // the yoke: a bend between the tines, as a fat square tube
    const n = lod(b, 14, 9);
    for (let i = 0; i < n; i++) {
      const a0 = (i / n) * Math.PI;
      const a1 = ((i + 1) / n) * Math.PI;
      const a = (a0 + a1) / 2;
      const len = gap * (a1 - a0) + 0.05;
      b.at({ x: Math.cos(a) * gap, z: Math.sin(a) * gap, ry: -a }, () => {
        b.box('enamel', { center: true, size: [0.28, 0.32, len], tint: i % 3 === 1 ? 'bone' : 'cream', gloss: 0.7, bevel: 0.014 });
        if (i % 2) b.box('brass', { center: true, size: [0.3, 0.34, 0.024], bevel: 0.006 });
      });
    }
    for (const s of [-1, 1]) {
      const x = s * gap;
      box('enamel', x, 0, -L / 2 + 0.01, 0.27, 0.3, L, { tint: 'cream', gloss: 0.7, seg: 0.8, bevel: 0.02 });
      // brass ribs, a keel line, and decks that step in toward the tip
      for (let i = 0; i <= 11; i++) box('brass', x, 0, -0.03 - i * (L / 11.4), 0.292, 0.322, i % 3 ? 0.016 : 0.036, { bevel: 0.005 });
      box('brass', x, 0.158, -L / 2, 0.07, 0.03, L * 0.96);
      box('brass', x, -0.158, -L / 2, 0.07, 0.03, L * 0.96);
      box('enamel', x, 0, -L - 0.09, 0.2, 0.22, 0.2, { tint: 'bone', gloss: 0.7 });
      b.lathe('brass', {
        at: [x, 0, -L - 0.17], rot: [-HALF, 0, 0], profile: [[0.105, 0], [0.09, 0.05], [0.03, 0.08], [0.012, 0.22], [0, 0.23]], seg: 10,
      });
      // lit windows on the faces that look at each other, and a few out to sea
      for (let k = 0; k < 11; k++)
        for (let j = 0; j < 3; j++) {
          if ((k * 5 + j * 3) % 7 === 0) continue;
          const z = -0.13 - k * (L / 11.4);
          const lit = (q, len) =>
            shine(b, 'box', {
              at: [x + q * 0.1362, -0.07 + j * 0.06, z], center: true, size: [0.005, 0.011, len], tint: 0xffcf86, power: 3, bevel: 0,
              skip: `z- z+ y- y+ x${q > 0 ? '-' : '+'}`,
            });
          lit(-s, 0.15 - ((k + j) % 3) * 0.035);
          if ((k + j) % 3 === 0) lit(s, 0.1);
        }
      for (let k = 0; k < 4; k++) b.cyl('brass', { at: [x, 0.16, -0.5 - k * 0.72], r: 0.006, h: 0.16 - (k % 2) * 0.05, seg: 5 });
    }
    // stem: drum, gallery, long shaft, and the little engine bells
    b.lathe('enamel', {
      at: [0, 0, gap - 0.02], rot: [HALF, 0, 0], tint: 'cream', gloss: 0.7,
      profile: [[0.24, 0], [0.26, 0.05], [0.26, 0.22], [0.16, 0.32], [0.13, 0.4], [0.12, 0.72], [0.15, 0.76], [0.15, 0.84], [0.05, 0.9]],
      seg: lod(b, 18, 12), crease: 0.5,
    });
    for (const [z, r] of [[0.1, 0.275], [0.17, 0.275], [0.5, 0.135], [0.62, 0.135], [0.8, 0.165]]) b.lathe('brass', {
      at: [0, 0, gap + z - 0.02], rot: [HALF, 0, 0], profile: [[r - 0.02, -0.014], [r, -0.01], [r, 0.01], [r - 0.02, 0.014]], seg: lod(b, 18, 12),
    });
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * TAU;
      b.lathe('brass', {
        at: [Math.cos(a) * 0.085, Math.sin(a) * 0.085, gap + 0.84], rot: [HALF, 0, 0],
        profile: [[0.02, 0], [0.022, 0.03], [0.042, 0.1], [0.036, 0.1], [0.0, 0.04]], seg: 8,
      });
    }
  });
}

/** Tacet: a pale moon in a brass cradle. Origin at its centre. About 700 triangles. */
export function orreryMoon(b, o = {}) {
  const r = o.r || 0.3;
  b.sphere('enamel', { at: [0, -r, 0], r, seg: lod(b, 24, 16), rings: lod(b, 14, 9), tint: 0xd9e2da, gloss: 0.75 });
  // seas, as shallow darker discs just proud of the surface
  for (const [a, e, q] of [
    [0.4, 0.3, 0.3], [-0.5, -0.1, 0.22], [1.3, -0.4, 0.26], [2.6, 0.2, 0.34], [-1.7, 0.35, 0.24], [3.6, -0.5, 0.2], [-0.9, 0.75, 0.16],
  ]) {
    const cap = [];
    for (let i = 0; i <= 3; i++) cap.push([Math.sin(q * (1 - i / 3)) * (r + 0.0015), Math.cos(q * (1 - i / 3)) * (r + 0.0015)]);
    b.lathe('enamel', { rot: [HALF - e, a, 0], profile: cap, seg: 12, tint: 0xa9bab4, gloss: 0.85, crease: 1.4 });
  }
  b.lathe('brass', {
    rot: [0, 0, 0.35], profile: [[r + 0.02, -0.008], [r + 0.034, -0.008], [r + 0.034, 0.008], [r + 0.02, 0.008], [r + 0.02, -0.008]],
    seg: lod(b, 32, 20),
  });
  b.cyl('brass', { at: [0, -r - 0.2, 0], r: 0.009, h: 0.2, seg: 6 });
}
/** Ottava, cream and rose, with her rings. Origin at the centre. About 1200 triangles. */
export function orreryPlanet(b, o = {}) {
  const r = o.r || 0.36;
  const n = 11;
  const T = [0xe9d3b4, 0xd9a68c, 0xf0dfc2, 0xcf8f7c, 0xe6c3a2, 0xdba58e, 0xf2e3c8, 0xcb8d79, 0xe8ceb0, 0xd39a83, 0xe4c9ab];
  for (let i = 0; i < n; i++) {
    const p = [];
    for (let k = 0; k <= 2; k++) {
      const a = -HALF + (Math.PI * (i + k / 2)) / n;
      p.push([Math.max(0, Math.cos(a) * r), Math.sin(a) * r]);
    }
    b.lathe('enamel', { profile: p, seg: lod(b, 22, 14), tint: T[i], gloss: 0.7, crease: 1.4 });
  }
  b.at({ rz: 0.32, rx: 0.12 }, () => {
    for (const [a, c, t] of [[1.32, 1.62, 0xd9b58e], [1.67, 1.78, 0xb98a70], [1.83, 2.1, 0xead7b8]]) {
      b.lathe(mt(b, 'brass'), { profile: [[r * c, 0.004], [r * a, 0.004]], seg: lod(b, 40, 26), tint: t });
      b.lathe(mt(b, 'brass'), { profile: [[r * a, -0.004], [r * c, -0.004]], seg: lod(b, 40, 26), tint: t });
    }
  });
}
/** A toothed wheel lying in the xz plane. */
export function gear(b, o) {
  const r = o.r;
  const n = o.teeth || Math.round(r * 110);
  const h = o.h || 0.02;
  prop(b, o, () => {
    b.lathe('brass', { profile: [[r * 0.7, 0], [r, 0], [r, h], [r * 0.7, h], [r * 0.7, 0]], seg: Math.max(14, n >> 1), crease: 0.4 });
    b.lathe('brass', { profile: [[0, -0.004], [r * 0.18, -0.004], [r * 0.18, h + 0.012], [0, h + 0.012]], seg: 9, crease: 0.4 });
    for (let i = 0; i < 5; i++) b.box('brass', {
      at: [0, h * 0.25, 0], rot: [0, (i / 5) * TAU, 0], size: [r * 0.09, h * 0.5, r * 0.72 * 2], bevel: 0, skip: 'z- z+',
    });
    for (let i = 0; i < n; i++) b.box('brass', {
      at: [Math.sin((i / n) * TAU) * (r + 0.006), 0.001, Math.cos((i / n) * TAU) * (r + 0.006)], ry: (i / n) * TAU,
      size: [(r * TAU * 0.45) / n, h - 0.002, 0.02], bevel: 0, skip: 'z-',
    });
  });
}

/**
 * The whole instrument hung from above. Origin at the centre of the rings.
 * o: at, ry, up (metres of rod to the ceiling), pitch, roll, live (leave the station, moon and planet out)
 * Returns { hub, moon, planet, tilt } frames: put the moving parts at them and turn them about their own y.
 */
export function orrery(b, o = {}) {
  const F = {};
  const up = o.up || 5;
  const R = 2.75;
  prop(b, o, () => {
    // mount: ceiling rose, a stem, and three stays down to the horizon ring
    b.lathe('brass', {
      at: [0, up - 0.5, 0], profile: [[0.05, -0.3], [0.1, -0.1], [0.16, 0.0], [0.42, 0.28], [0.5, 0.42], [0.5, 0.5]], seg: lod(b, 20, 12),
      crease: 0.6,
    });
    b.lathe('brass', { profile: [[0.028, 0.34], [0.028, up - 0.78]], seg: 8 });
    b.lathe('brass', { at: [0, 1.15, 0], profile: [[0.03, -0.2], [0.09, -0.1], [0.11, 0], [0.09, 0.1], [0.03, 0.2]], seg: 12, crease: 1.2 });
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * TAU + 0.5;
      b.tube('brass', {
        path: [[0, 1.5, 0], [Math.sin(a) * R * 0.55, 0.78, Math.cos(a) * R * 0.55], [Math.sin(a) * R, 0.04, Math.cos(a) * R]], r: 0.013,
        radial: 5, bend: 0.5,
      });
      b.sphere('brass', { at: [Math.sin(a) * R, -0.02, Math.cos(a) * R], r: 0.045, seg: 9, rings: 6 });
    }
    // the clockwork that turns it, in plain view
    gear(b, { at: [0, 0.62, 0], r: 0.34, teeth: 36 });
    gear(b, { at: [0.45, 0.62, 0.02], r: 0.115, teeth: 13 });
    gear(b, { at: [0.45, 0.7, 0.02], r: 0.24, teeth: 26 });
    gear(b, { at: [0.45 - 0.06, 0.7, 0.4], r: 0.135, teeth: 15 });
    for (const [x, z] of [[0.45, 0.02], [0.39, 0.4]]) b.cyl('brass', { at: [x, 0.52, z], r: 0.012, h: 0.32, seg: 6 });
    b.lathe('brass', { at: [0.2, 0.5, 0.12], profile: [[0.0, -0.012], [0.52, -0.012], [0.52, 0.0], [0.0, 0.0]], seg: 20, crease: 0.4 });
    orreryRing(b, { r: R, w: 0.17, h: 0.05 });
    const T = { x: 0, y: -0.02, z: 0, rx: -(o.pitch ?? 0.5), rz: o.roll ?? 0.2 };
    b.at(T, () => {
      F.tilt = frameOf(b);
      F.hub = frameOf(b, [0, -0.2, 0.35]);
      F.moon = frameOf(b, [0, -0.2, -3.75], { arm: 4.1 });
      if (!o.live) {
        b.at({ y: -0.2, z: 0.35 }, () => orreryStation(b));
        b.at({ y: -0.2, z: -3.75 }, () => orreryMoon(b));
      }
      // meridian ring standing across the horizon, and the arm the moon rides on
      b.at({ rz: HALF, ry: 0 }, () => orreryRing(b, { r: R * 0.86, w: 0.08, h: 0.03, ticks: 48 }));
      b.tube('brass', { path: [[0, -0.75, 0.4], [0, -0.95, -1.4], [0, -0.7, -3.75]], r: 0.012, radial: 5, bend: 1.2 });
      b.cyl('brass', { at: [0, -0.76, 0.4], r: 0.014, h: 0.34, seg: 6 });
    });
    b.at({ x: 2.05, y: -0.72, z: 1.3 }, () => {
      F.planet = frameOf(b);
      if (!o.live) orreryPlanet(b);
      b.tube('brass', { path: [[0, 0, 0], [0.0, 0.66, 0], [-0.25, 0.76, -0.2]], r: 0.011, radial: 5, bend: 0.12 });
    });
    if (!isModel(b) && o.light !== false) b.light({
      type: 'spot', at: [0, -5.2, 7.5], dir: [0, 0.52, -0.85], angle: 0.42, soft: 0.5, color: 0xfff0d8, power: o.power ?? 60, range: 22,
      clear: 0.4,
    });
  });
  return F;
}

// What the blocks are made of: buttoned cushions round an iron frame. One geometry for each kind, pale, so that the colour of the
// room can be laid over it.
import { ModelBuilder } from '../../gfx/builder.js';
import { KIT } from './map.js';

const PALE = 0xf4efe4;
const N = 4; // how finely a cushion is modelled

/** One cushion on a face. It fills [-w/2, w/2] x [0, h] of the local frame and bulges toward +z. Seams are darker than bellies. */
function cushion(b, o) {
  const { w, h, puff = 0.07, button = true } = o;
  const pos = [];
  const nor = [];
  const idx = [];
  const shade = [];
  const swell = (s) => 1 - Math.pow(Math.abs(2 * s - 1), 3.2);
  const at = (s, t) => {
    const dip = button ? 0.55 * Math.exp(-(((s - 0.5) * w) ** 2 + ((t - 0.5) * h) ** 2) / 0.012) : 0;
    return puff * (swell(s) * swell(t) - dip);
  };
  const e = 0.02;
  for (let j = 0; j <= N; j++)
    for (let i = 0; i <= N; i++) {
      // closer together at the seams, where it curves most
      const s = 0.5 - 0.5 * Math.cos((Math.PI * i) / N);
      const t = 0.5 - 0.5 * Math.cos((Math.PI * j) / N);
      const z = at(s, t);
      const cs = Math.min(1 - e, Math.max(e, s));
      const ct = Math.min(1 - e, Math.max(e, t));
      const dx = (at(cs + e, ct) - at(cs - e, ct)) / (2 * e * w);
      const dy = (at(cs, ct + e) - at(cs, ct - e)) / (2 * e * h);
      const l = Math.hypot(dx, dy, 1);
      pos.push((s - 0.5) * w, t * h, z);
      nor.push(-dx / l, -dy / l, 1 / l);
      shade.push(0.42 + 0.58 * Math.min(1, z / (puff * 0.62) + 0.05));
    }
  for (let j = 0; j < N; j++)
    for (let i = 0; i < N; i++) {
      const q = j * (N + 1) + i;
      idx.push(q, q + 1, q + N + 2, q, q + N + 2, q + N + 1);
    }
  const bk = b.bucket('model');
  const from = bk.nv;
  b.mesh(o.mat || 'leather', { pos, nor, idx, tint: o.tint ?? PALE, gloss: o.gloss ?? 1.1 });
  for (let i = 0; i < shade.length; i++) for (let k = 0; k < 3; k++) bk.col[(from + i) * 4 + k] *= shade[i];
  if (button) b.sphere('brass', { at: [0, h / 2 - 0.028, puff * 0.44], r: 0.028, seg: 6, rings: 4 });
}

/** A face of nx by ny cushions, w by h. */
const quilt = (b, w, h, nx, ny, o = {}) => {
  for (let i = 0; i < nx; i++)
    for (let j = 0; j < ny; j++) b.at({ x: -w / 2 + ((i + 0.5) * w) / nx, y: (j * h) / ny }, () => cushion(b, { w: w / nx, h: h / ny, ...o }));
};
/** All four sides of a block, from y0 up. */
function sides(b, w, d, y0, h, nx, nz, ny, o) {
  const T = Math.PI / 2;
  b.at({ y: y0, z: d / 2 }, () => quilt(b, w, h, nx, ny, o));
  b.at({ y: y0, z: -d / 2, ry: 2 * T }, () => quilt(b, w, h, nx, ny, o));
  b.at({ y: y0, x: w / 2, ry: T }, () => quilt(b, d, h, nz, ny, o));
  b.at({ y: y0, x: -w / 2, ry: -T }, () => quilt(b, d, h, nz, ny, o));
}
/** The iron shoe a block stands in, and what shows of the ram under it. */
const shoe = (b, w, d) => b.box('iron', { at: [0, 0, 0], size: [w - 0.02, 0.1, d - 0.02], tint: 0x4a4a46, bevel: 0.012, skip: 'y-' });
/** A top you can stand on: rubber with ribs, in an iron frame. */
function tread(b, w, d, y) {
  b.box('rubber', { at: [0, y - 0.05, 0], size: [w - 0.1, 0.05, d - 0.1], tint: 0x8d8a80, bevel: 0.01, skip: 'y-' });
  for (const s of [-1, 1]) {
    b.box('iron', { at: [0, y - 0.07, s * (d / 2 - 0.035)], size: [w, 0.074, 0.07], tint: 0xb9b2a2, bevel: 0.014, skip: 'y-' });
    b.box('iron', { at: [s * (w / 2 - 0.035), y - 0.07, 0], size: [0.07, 0.074, d - 0.14], tint: 0xb9b2a2, bevel: 0.014, skip: 'y-' });
  }
}

const MAKE = {
  low(b, { w, d, h }) {
    shoe(b, w, d);
    sides(b, w, d, 0.1, h - 0.1, 3, 1, 1);
    b.at({ y: h, z: d / 2, rx: -Math.PI / 2 }, () => quilt(b, w, d, 3, 1, { puff: 0.05 }));
  },
  wall(b, { w, d, h }) {
    shoe(b, w, d);
    sides(b, w, d, 0.1, h - 0.1, 3, 1, 3);
    b.at({ y: h, z: d / 2, rx: -Math.PI / 2 }, () => quilt(b, w, d, 3, 1, { puff: 0.05 }));
  },
  deck(b, { w, d, h }) {
    shoe(b, w, d);
    sides(b, w, d, 0.1, h - 0.17, 3, 3, 2, { puff: 0.06 });
    tread(b, w, d, h);
  },
  step(b, { w, d, h }) {
    shoe(b, w, d);
    sides(b, w, d, 0.1, h - 0.17, 2, 2, 2, { puff: 0.06 });
    tread(b, w, d, h);
  },
  slab(b, { w, d, h }) {
    sides(b, w, d, 0, h - 0.07, 3, 3, 1, { puff: 0.05, button: false });
    b.at({ y: 0, z: -d / 2, rx: Math.PI / 2 }, () => quilt(b, w, d, 3, 3, { puff: 0.09 }));
    tread(b, w, d, h);
  },
  pad(b, { w, d, h }) {
    sides(b, w, d, 0, h, 2, 1, 1, { puff: 0.06 });
    b.at({ y: h, z: d / 2, rx: -Math.PI / 2 }, () => quilt(b, w, d, 2, 1, { puff: 0.05 }));
    b.at({ y: 0, z: -d / 2, rx: Math.PI / 2 }, () => quilt(b, w, d, 2, 1, { puff: 0.05, button: false }));
  },
  /** Climbs toward -z. */
  ramp(b, { w, d, h }) {
    const x = w / 2;
    for (const s of [-1, 1])
      b.at({ x: s * x, ry: (s * Math.PI) / 2 }, () => {
        const p = s > 0 ? [[-d / 2, 0], [d / 2, 0], [d / 2, h - 0.06]] : [[-d / 2, 0], [d / 2, 0], [-d / 2, h - 0.06]]; // prettier-ignore
        b.extrude('leather', { shape: p, d: 0.03, bevel: 0.01, tint: PALE });
      });
    const a = Math.atan2(h, d);
    const l = Math.hypot(h, d);
    b.at({ y: 0, z: d / 2, rx: -Math.PI / 2 + a }, () => {
      b.box('rubber', { at: [0, 0, -0.05], size: [w - 0.1, l, 0.05], tint: 0x8d8a80, bevel: 0.01 });
      for (let i = 1; i < 12; i++) b.box('iron', { at: [0, (l * i) / 12, 0.002], size: [w - 0.24, 0.045, 0.018], tint: 0xb9b2a2, bevel: 0.006, skip: 'z-' });
      for (const s of [-1, 1]) b.box('iron', { at: [s * (x - 0.035), 0, -0.055], size: [0.07, l, 0.075], tint: 0xb9b2a2, bevel: 0.014 });
    });
  },
  bag(b, { w, h }) {
    const r = w / 2;
    b.lathe('leather', { tint: PALE, gloss: 1, seg: 16, crease: 0.9, profile: [[0, 0], [r * 0.72, 0.01], [r * 0.96, 0.09], [r, 0.3], [r * 0.985, h * 0.5], [r, h - 0.34], [r * 0.93, h - 0.1], [r * 0.6, h], [0, h + 0.02]] }); // prettier-ignore
    for (const y of [0.42, h * 0.5, h - 0.46]) b.lathe('leather', { tint: 0x8a8377, seg: 16, crease: 0.4, at: [0, y, 0], profile: [[r + 0.002, 0], [r + 0.02, 0.012], [r + 0.02, 0.09], [r + 0.002, 0.102]] }); // prettier-ignore
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + 0.4;
      b.tube('iron', { r: 0.014, radial: 5, bend: 0.02, tint: 0x9a958a, path: [[Math.cos(a) * r * 0.7, h - 0.04, Math.sin(a) * r * 0.7], [0, h + 0.62, 0]] }); // prettier-ignore
    }
    b.torus('iron', { at: [0, h + 0.6, 0], R: 0.05, r: 0.014, tint: 0x9a958a, seg: 10 });
  },
};

export function cushionOf(kind) {
  const b = new ModelBuilder();
  MAKE[kind](b, KIT[kind]);
  return b.geometry();
}

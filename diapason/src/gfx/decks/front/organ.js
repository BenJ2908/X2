// The Precentor's organ console: four bowed manuals, two angled jambs of drawstops, pedals, bench and music desk.
// The player sits on the +z side and faces -z. Origin on the floor under the middle of the keys.
import { cushion, frameOf, frameMould, isModel, label, lod, mt, prop } from './util.js';
import { keys, knob, readingLamp, tablet } from './parts.js';

const HALF = Math.PI / 2;
const K = { n: 36, kw: 0.0235, d: 0.15, y: 0.77, z: 0.3, dy: 0.066, dz: 0.108, curve: 1.9 };

/** One bank of drawstops in its own frame: x across, y up, +z out of the board. */
function jamb(b, cols, rows, F, s, live) {
  const px = 0.082;
  const py = 0.072;
  for (let c = 0; c < cols; c++) {
    for (let r = 0; r < rows; r++) {
      const x = (c - (cols - 1) / 2) * px;
      const y = 0.075 + r * py;
      const drawn = (c * 7 + r * 5 + (s > 0 ? 3 : 0)) % 4 === 0;
      knob(b, { cheap: true, at: [x, y, 0], r: 0.0185, out: drawn ? 0.055 : 0.018, face: (c + r) % 5 === 0 ? 0xe9c9b4 : 'ivory' });
    }
  }
  F.stops ||= [];
  F.stops.push(frameOf(b, [0, 0.075 + ((rows - 1) * py) / 2, 0], { w: cols * px, h: rows * py }));
}

/** Bench with a buttoned seat. The lid lifts: something is kept inside. o.live leaves the lid out. Returns its hinge frame. */
export function organBench(b, o = {}) {
  let f;
  const w = 1.18;
  const d = 0.4;
  const h = 0.52;
  prop(b, o, () => {
    for (const s of [-1, 1]) {
      const end = [
        [-d / 2, 0], [-d / 2 + 0.07, 0], [-d / 2 + 0.12, 0.05], [d / 2 - 0.12, 0.05], [d / 2 - 0.07, 0], [d / 2, 0], [d / 2, 0.06],
        [d / 2 - 0.05, 0.16], [d / 2 - 0.07, 0.3], [d / 2 - 0.02, h - 0.12], [-d / 2 + 0.02, h - 0.12], [-d / 2 + 0.07, 0.3],
        [-d / 2 + 0.05, 0.16], [-d / 2, 0.06],
      ];
      b.at({ x: s * (w / 2 - 0.05), ry: HALF }, () => b.extrude('walnut', { shape: end, d: 0.05, center: true, bevel: 0.007 }));
    }
    b.box('walnut', { at: [0, 0.14, 0], size: [w - 0.1, 0.05, 0.07], bevel: 0.008 });
    // the box under the lid
    b.box('burl', { at: [0, h - 0.15, 0], size: [w, 0.115, d], bevel: 0.01 });
    b.box('brass', { at: [0, h - 0.105, d / 2], size: [0.05, 0.035, 0.008], bevel: 0.002 });
    f = frameOf(b, [0, h - 0.035, -d / 2], { w, d });
    if (!o.live) b.at({ y: h - 0.035, z: -d / 2 }, () => organBenchLid(b));
    if (!isModel(b)) b.wall({ size: [w, h + 0.05, d], noNav: true, surf: 'wood' });
  });
  return f;
}
/** Lid and cushion. Origin on the hinge along the back edge; lies toward +z; turn about x by a negative angle to open. */
export function organBenchLid(b) {
  const w = 1.18;
  const d = 0.4;
  b.box('walnut', { at: [0, 0, d / 2], size: [w + 0.02, 0.022, d + 0.02], bevel: 0.006 });
  cushion(b, mt(b, 'tufted'), { at: [0, 0.022, d / 2], size: [w - 0.05, 0.075, d - 0.04], tint: 'oxblood', square: 9, puff: 0.5 });
}

/** Radiating pedals, 32 notes. Naturals start on C. */
function pedals(b) {
  const n = 19;
  const S = [1, 1, 0, 1, 1, 1, 0];
  b.box('iron', { at: [0, 0, 0.62], size: [1.34, 0.03, 0.78], tint: 'ink', bevel: 0.006, skip: 'y-' });
  b.box('walnut', { at: [0, 0, 0.215], size: [1.3, 0.13, 0.05], bevel: 0.008, skip: 'y-' });
  b.box('walnut', { at: [0, 0, 1.0], size: [1.44, 0.075, 0.06], bevel: 0.01, skip: 'y-' });
  for (let i = 0; i < n; i++) {
    const a = (i - (n - 1) / 2) * 0.0255;
    b.at({ x: Math.sin(a) * 2.6, z: 3.18 - Math.cos(a) * 2.6 + 0.0, ry: -a }, () => {
      b.box('walnut', { at: [0, 0.05, 0.02], size: [0.026, 0.03, 0.74], bevel: 0.005, skip: 'y- z-' });
      if (i < n - 1 && S[i % 7]) b.at({ x: 0.034, ry: -0.0127 }, () => b.box('walnut', {
        at: [0, 0.06, -0.16], size: [0.024, 0.055, 0.32], tint: 'ink', bevel: 0.007, skip: 'y- z-',
      }));
    });
  }
  // three balanced swell shoes and a row of toe studs
  for (let i = -1; i <= 1; i++) {
    b.at({ x: i * 0.135, y: 0.2, z: 0.2, rx: 0.62 + (i === 0 ? 0.25 : 0) }, () => {
      b.box('rubber', { at: [0, 0, 0], center: true, size: [0.1, 0.024, 0.26], bevel: 0.008, tint: 'ink' });
      for (let k = -3; k <= 3; k++) b.box('brass', { at: [0, 0.012, k * 0.033], size: [0.084, 0.003, 0.007], bevel: 0, skip: 'y-' });
    });
  }
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) b.lathe('brass', {
    at: [s * (0.29 + i * 0.075), 0.155 + (i % 2) * 0.05, 0.236], rot: [HALF, 0, 0],
    profile: [[0.021, 0], [0.018, 0.022], [0.008, 0.028], [0, 0.029]], seg: 9,
  });
}

/** Sloping desk pierced with a lyre, with somebody's music on it. */
export function musicDesk(b, o = {}) {
  const w = o.w || 0.86;
  const h = o.h || 0.36;
  prop(b, o, () =>
    b.at({ rx: -0.3 }, () => {
      const f = 0.05;
      b.box('walnut', { at: [0, 0, 0], size: [w, f, 0.022], bevel: 0.005 });
      b.box('walnut', { at: [0, h - f, 0], size: [w, f, 0.022], bevel: 0.005 });
      for (const x of [-w / 2 + f / 2, -w * 0.18, w * 0.18, w / 2 - f / 2]) b.box('walnut', {
        at: [x, f, 0], size: [f * 0.8, h - f * 2, 0.02], bevel: 0.004,
      });
      b.box('walnut', { at: [0, -0.012, 0.04], size: [w, 0.02, 0.08], bevel: 0.006 });
      // lyre in the middle, fret of rods either side
      for (const s of [-1, 1]) {
        const P = [];
        for (let i = 0; i <= 12; i++) {
          const t = i / 12;
          P.push([s * (0.012 + 0.075 * Math.sin(Math.PI * Math.pow(t, 0.75)) + 0.045 * t * t * t), f + t * (h - 2 * f), 0]);
        }
        b.tube('brass', { path: P, r: 0.0055, radial: 5, bend: 0 });
        for (let i = 1; i <= 4; i++) b.cyl('brass', {
          at: [s * (w * 0.2 + i * ((w * 0.27) / 5) + 0.01), f, 0], r: 0.004, h: h - f * 2, seg: 5, caps: false,
        });
      }
      for (let i = -1; i <= 1; i++) b.cyl('brass', { at: [i * 0.016, f, 0], r: 0.0016, h: h - f * 2, seg: 4, caps: false });
      if (!isModel(b) && o.sheets !== false) {
        for (const [x, r, t] of [[-0.12, 0.015, 'I'], [0.115, -0.02, 'II']])
          b.quad('decal', {
            at: [x, 0.0, 0.017], rot: [0, 0, r], p: [[-0.11, 0, 0], [0.11, 0, 0], [0.11, 0.3, 0], [-0.11, 0.3, 0]],
            uv01: b.signs.region(t, 'music', 0.22, 0.3, { px: 420 }),
          });
      }
    }),
  );
}

/**
 * o: at, ry, bench (true), live (leave the bench lid and flat pipe's slider out), step (true: stands on a low platform)
 * Returns frames: manuals (centre of the lowest keyboard), stops[2], music, bench (hinge), seat, stand.
 * playable: leave out the keys of the two lower manuals and return their frames as decks[2] ({ n, kw, d, curve }: see levels/w5/manuals.js).
 * About 17000 triangles at high detail, 11000 on low.
 */
export function organConsole(b, o = {}) {
  const F = {};
  const wide = K.n * K.kw;
  prop(b, o, () => {
    const y0 = o.step === false ? 0 : 0.17;
    if (y0) {
      b.box('walnut', { at: [0, 0, 0.42], size: [3.5, y0, 2.75], bevel: 0.02, skip: 'y-', seg: 0.9 });
      b.quad('parquet', { p: [[-1.6, y0 + 0.003, 1.64], [1.6, y0 + 0.003, 1.64], [1.6, y0 + 0.003, -0.8], [-1.6, y0 + 0.003, -0.8]], seg: 0.8 });
      for (const x of [-1.61, 1.61]) b.box('brass', { at: [x, y0, 0.42], size: [0.022, 0.005, 2.46], bevel: 0, skip: 'y-' });
      for (const z of [-0.81, 1.65]) b.box('brass', { at: [0, y0, z], size: [3.242, 0.005, 0.022], bevel: 0, skip: 'y-' });
      b.sweep('brass', {
        path: [[-1.765, 0.05, -0.97], [-1.765, 0.05, 1.81], [1.765, 0.05, 1.81], [1.765, 0.05, -0.97]].reverse(), closed: false,
        profile: [[-0.015, 0], [0.004, 0.004], [0.004, 0.026], [-0.015, 0.03]], seg: 3,
      });
      if (!isModel(b)) b.wall({ at: [0, 0, 0.42], size: [3.5, y0, 2.75], surf: 'wood' });
    }
    b.at({ y: y0 }, () => {
      // case: a panelled chest with a tall back, seen from every side
      const W = 2.44;
      b.box('walnut', { at: [0, 0, -0.13], size: [W, 0.1, 0.72], bevel: 0.016, skip: 'y-' });
      b.box('burl', { at: [0, 0.1, -0.3], size: [W - 0.06, 1.12, 0.32], bevel: 0.012, skip: 'y-' });
      b.at({ z: -0.46, ry: Math.PI }, () => {
        for (let i = 0; i < 3; i++) frameMould(b, 'walnut', {
          x0: -W / 2 + 0.08 + i * 0.765, x1: -W / 2 + 0.08 + i * 0.765 + 0.74, y0: 0.18, y1: 1.12,
        });
        frameMould(b, 'brass', { x0: -0.31, x1: 0.31, y0: 0.27, y1: 1.03, profile: [[0, 0], [0.003, 0.012], [0.016, 0.014], [0.022, 0.003]] });
        for (const s of [-1, 1]) {
          const P = [];
          for (let i = 0; i <= 12; i++) {
            const t = i / 12;
            P.push([s * (0.03 + 0.11 * Math.sin(Math.PI * Math.pow(t, 0.8)) + 0.07 * t * t * t), 0.42 + t * 0.46, 0.012]);
          }
          b.tube('brass', { path: P, r: 0.011, radial: 6, bend: 0, caps: true });
        }
        for (let i = -1; i <= 1; i++) b.cyl('brass', { at: [i * 0.024, 0.45, 0.01], r: 0.003, h: 0.38, seg: 4, caps: false });
        b.box('brass', { at: [0, 0.8, 0.012], size: [0.24, 0.018, 0.014], bevel: 0.004 });
        b.box('brass', { at: [0, 0.41, 0.012], size: [0.11, 0.05, 0.02], bevel: 0.008 });
      });
      // side cheeks with a sweep to them
      const side = [
        [-0.46, 0], [0.24, 0], [0.24, 0.1], [0.12, 0.2], [0.1, 0.56], [0.36, 0.72], [0.4, 0.78], [0.4, 0.84], [0.3, 0.9], [0.12, 0.98],
        [0.02, 1.22], [-0.46, 1.22],
      ];
      for (const s of [-1, 1]) {
        b.at({ x: s * (W / 2 - 0.02), ry: -HALF }, () => b.extrude('walnut', {
          shape: side.map(([z, y]) => [z, y]), d: 0.07, center: true, bevel: 0.012, crease: 0.5,
        }));
        b.lathe('brass', {
          at: [s * (W / 2 - 0.02), 0.06, 0.2],
          profile: [[0.052, 0], [0.05, 0.03], [0.03, 0.05], [0.024, 0.3], [0.036, 0.36], [0.03, 0.44], [0.05, 0.5]], seg: lod(b, 12, 8),
          crease: 1,
        });
      }
      b.box('walnut', { at: [0, 1.22, -0.27], size: [W + 0.1, 0.05, 0.46], bevel: 0.014 });
      // gallery rail along the top
      const top = [[-W / 2 + 0.02, 1.33, -0.44], [W / 2 - 0.02, 1.33, -0.44]];
      b.tube('brass', { path: top, r: 0.011, radial: 6, caps: true });
      for (let i = 0; i <= 12; i++) b.lathe('brass', {
        at: [-W / 2 + 0.02 + ((W - 0.04) * i) / 12, 1.268, -0.44],
        profile: [[0.014, 0], [0.006, 0.012], [0.01, 0.03], [0.006, 0.045], [0.007, 0.062]], seg: 6,
      });
      // knee panel and key bed
      b.box('burl', { at: [0, 0.1, 0.13], size: [W - 0.12, 0.6, 0.04], bevel: 0.006, skip: 'z- y-' });
      b.box('walnut', { at: [0, K.y - 0.095, 0.235], size: [W - 0.16, 0.07, 0.36], bevel: 0.012 });
      // four manuals, each set back and up from the last
      for (let i = 0; i < 4; i++) {
        const y = K.y + i * K.dy;
        const z = K.z - i * K.dz;
        b.at({ y, z, rx: i * 0.035 }, () => {
          // o.playable: the level hangs the keys of the two lower manuals itself, because they go down
          if (o.playable && i < 2) (F.decks ||= []).push(frameOf(b, [0, 0, 0], { keys: K.n, kw: K.kw, d: K.d, curve: K.curve }));
          else keys(b, { n: K.n, kw: K.kw, d: K.d, curve: K.curve, fine: !!b.detail });
          // cheeks, and the slip below with its row of ivory pistons
          for (const s of [-1, 1]) b.at({ x: s * (wide / 2 + 0.045), z: 0.045, ry: s * -0.23 }, () => b.box('walnut', {
            at: [0, -0.035, -K.d / 2 - 0.02], size: [0.075, 0.052, K.d + 0.05], bevel: 0.009,
          }));
          b.at({ z: 0.004 }, () => {
            const m = 8;
            for (let k = 0; k < m; k++) {
              const t0 = ((k / m) * 2 - 1) * (wide / 2 + 0.02);
              const t1 = (((k + 1) / m) * 2 - 1) * (wide / 2 + 0.02);
              const a = (t0 + t1) / 2 / K.curve;
              b.at({ x: Math.sin(a) * K.curve, z: K.curve - Math.cos(a) * K.curve, ry: -a }, () => {
                b.box('walnut', { at: [0, -0.052, -0.02], size: [t1 - t0 + 0.002, 0.031, 0.04], bevel: 0.004, skip: 'x- x+ z-' });
                for (const q of [-0.03, 0, 0.03]) b.lathe('enamel', {
                  at: [q, -0.0365, 0.0005], rot: [HALF, 0, 0], tint: 'ivory', gloss: 0.5, profile: [[0.0066, 0], [0.006, 0.0045], [0, 0.0055]],
                  seg: 6,
                });
              });
            }
          });
        });
      }
      F.manuals = frameOf(b, [0, K.y, K.z], { w: wide });
      // tablets over the top manual, in an arc
      const ty = K.y + 4 * K.dy + 0.028;
      const tz = K.z - 4 * K.dz + 0.06;
      b.box('walnut', { at: [0, ty - 0.01, tz - 0.055], size: [1.02, 0.1, 0.06], bevel: 0.01 });
      for (let i = 0; i < 26; i++) {
        const x = (i - 12.5) * 0.0335;
        tablet(b, {
          at: [x, ty + 0.062, tz - 0.022], on: (i * 5) % 7 < 3, w: 0.024, h: 0.055, tint: i % 9 > 5 ? 0xd98a7c : i % 9 > 2 ? 'ivory' : 0xf0dfae,
        });
      }
      // jambs at forty-five degrees
      for (const s of [-1, 1])
        b.at({ x: s * 0.83, y: K.y - 0.02, z: 0.17, ry: s * -0.7 }, () => {
          b.box('burl', { at: [0, 0, -0.05], size: [0.5, 0.52, 0.1], bevel: 0.012 });
          b.box('brass', { at: [0, 0.52, -0.05], size: [0.52, 0.012, 0.11], bevel: 0.004 });
          frameMould(b, 'brass', { x0: -0.24, x1: 0.24, y0: 0.015, y1: 0.505, profile: [[0, 0], [0.002, 0.005], [0.008, 0.006], [0.011, 0]] });
          jamb(b, 5, 6, F, s, o.live);
        });
      musicDesk(b, { at: [0, ty + 0.1, tz - 0.05] });
      F.music = frameOf(b, [0, ty + 0.25, tz], { w: 0.86, h: 0.36 });
      pedals(b);
      for (const s of [-1, 1]) readingLamp(b, { at: [s * 0.62, 1.27, -0.2], w: 0.34, h: 0.4, power: 1.5, range: 3.6 });
      label(b, 'THE PRECENTOR ONLY', { at: [0, K.y - 0.082, 0.416], h: 0.034, w: 0.36, bg: '#c79a45', fg: '#1b1d1c', px: 90 });
      if (o.bench !== false) F.bench = organBench(b, { at: [0, 0.0, 0.86], live: o.live });
      F.seat = frameOf(b, [0, 0.56, 0.86]);
      if (!isModel(b)) {
        b.wall({ at: [0, 0, -0.18], size: [W, 1.27, 0.62], noNav: true, surf: 'wood' });
        for (const s of [-1, 1]) b.wall({ at: [s * 0.98, 0, 0.24], size: [0.48, 1.27, 0.5], noNav: true, surf: 'wood' });
        b.wall({ at: [0, 0.55, 0.2], size: [1.5, 0.45, 0.4], noNav: true, surf: 'wood' });
      }
    });
    F.stand = frameOf(b, [0.0, 0, 2.3]);
  });
  return F;
}

/**
 * One speaking pipe on a windchest for the tuning beat: foot at the origin, slider collar near the top. o: h, r, live. Returns the collar's frame.
 */
export function tuningPipe(b, o = {}) {
  const h = o.h || 1.9;
  const r = o.r || 0.075;
  let f;
  prop(b, o, () => {
    b.box('walnut', { size: [0.42, 0.34, 0.42], bevel: 0.014, skip: 'y-' });
    b.box('brass', { at: [0, 0.34, 0], size: [0.44, 0.014, 0.44], bevel: 0.004 });
    const y = 0.354;
    b.lathe('brass', {
      at: [0, y, 0], profile: [[r * 0.25, 0], [r * 0.32, 0.03], [r * 0.98, h * 0.2], [r, h * 0.21], [r, h * 0.5], [r, h - 0.02], [r * 0.97, h]],
      seg: lod(b, 18, 12), crease: 0.5,
    });
    b.at({ y: y + h * 0.21 }, () => {
      b.box('iron', { at: [0, 0, r * 0.9], size: [r * 1.35, r * 0.34, r * 0.22], tint: 'ink', bevel: 0 });
      b.mesh('brass', {
        gloss: 0.8,
        pos: [
          -r * 0.68, r * 0.34, r * 0.79, r * 0.68, r * 0.34, r * 0.79, r * 0.52, r * 1.3, r * 0.93, 0, r * 2.4, r * 1.02, -r * 0.52, r * 1.3,
          r * 0.93,
        ],
        nor: [-0.2, -0.2, 0.96, 0.2, -0.2, 0.96, 0.3, 0, 0.95, 0, 0, 1, -0.3, 0, 0.95], idx: [0, 1, 2, 0, 2, 4, 4, 2, 3],
      });
    });
    f = frameOf(b, [0, y + h * 0.86, 0], { r, range: h * 0.09 });
    if (!o.live) b.at({ y: y + h * 0.88 }, () => tuningCollar(b, { r }));
    label(b, 'A. As in all.', { at: [0, 0.13, 0.211], h: 0.05, w: 0.26, bg: '#c79a45', fg: '#1b1d1c', px: 90 });
    if (!isModel(b)) b._solidCyl(0, 0, 0, 0.24, h, { noNav: true });
  });
  return f;
}
/** Sliding collar that sharpens or flattens the pipe. Origin at its middle, moves along y. */
export function tuningCollar(b, o = {}) {
  const r = (o.r || 0.075) * 1.04;
  b.lathe('steel', { profile: [[r, -0.06], [r + 0.006, -0.055], [r + 0.006, 0.055], [r, 0.06]], seg: 18, crease: 0.8 });
  for (const s of [-1, 1]) b.lathe('brass', {
    at: [s * (r + 0.004), 0, 0], rot: [0, 0, -s * HALF], profile: [[0.008, 0], [0.008, 0.016], [0.015, 0.02], [0.015, 0.03], [0, 0.034]], seg: 8,
  });
}

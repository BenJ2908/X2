// Furniture and ornament for the bridge, its antechamber and any other grand room.
import { TAU, cushion, frameMould, frameOf, isModel, label, lod, mt, prop, shine, surface, polished } from './util.js';
import { dial, mug, roundScreen, tubeCluster } from './desks.js';
import { jewel, lever, pictureLamp } from './parts.js';

const HALF = Math.PI / 2;

// ---- the commander's chair -----------------------------------------------------------------------------------
/**
 * High-backed tub chair on a brass pedestal; whoever sits in it faces -z. o: at, ry, tubes (true).
 * Returns { seat, tubes:[...], panel, stand }. About 4200 triangles.
 */
export function commandChair(b, o = {}) {
  const F = {};
  prop(b, o, () => {
    // plinth and pedestal
    b.lathe('walnut', { profile: [[0.98, 0], [0.98, 0.1], [0.94, 0.13]], seg: lod(b, 36, 22) });
    b.lathe('brass', { profile: [[0.985, 0.03], [0.998, 0.035], [0.998, 0.06], [0.985, 0.065]], seg: lod(b, 36, 22), crease: 1 });
    b.lathe('carpet', { profile: [[0.94, 0.13], [0.0, 0.13]], seg: lod(b, 36, 22) });
    b.lathe('brass', {
      at: [0, 0.13, 0.05], profile: [[0.34, 0], [0.33, 0.03], [0.14, 0.07], [0.075, 0.13], [0.075, 0.22], [0.16, 0.27], [0.2, 0.3]],
      seg: lod(b, 20, 12), crease: 0.8,
    });
    if (!isModel(b)) b._solidCyl(0, 0, 0, 0.98, 0.13, { surf: 'wood' });
    // footrest
    b.box('walnut', { at: [0, 0.2, -0.62], rot: [0.3, 0, 0], size: [0.5, 0.03, 0.3], bevel: 0.01 });
    b.box('tread', { at: [0, 0.232, -0.61], rot: [0.3, 0, 0], size: [0.44, 0.006, 0.24], bevel: 0, skip: 'y-', tint: 'brass' });
    for (const s of [-1, 1]) b.tube('brass', {
      path: [[s * 0.2, 0.24, -0.02], [s * 0.2, 0.19, -0.35], [s * 0.2, 0.2, -0.6]], r: 0.014, radial: 6, bend: 0.1,
    });
    b.at({ y: 0.42 }, () => {
      // seat
      b.box('walnut', { at: [0, 0, -0.02], size: [0.78, 0.07, 0.72], bevel: 0.02 });
      cushion(b, mt(b, 'tufted'), { at: [0, 0.06, -0.06], size: [0.64, 0.15, 0.64], tint: 'oxblood', square: 6, puff: 0.42 });
      // the shell: a curved back with wings, leather inside, veneer outside
      const top = (u) => 1.16 - 0.52 * Math.pow(Math.abs(u), 2.6);
      const at = (u, v, k) => {
        const a = u * 1.42;
        const lean = 0.1 * v * (1 - 0.5 * Math.abs(u));
        const R = 0.375 + k;
        return [Math.sin(a) * R * (1.02 + 0.05 * v), 0.03 + v * top(u), 0.0 + Math.cos(a) * (R - 0.02) + lean];
      };
      const nu = lod(b, 20, 12);
      const nv = lod(b, 6, 4);
      surface(
        b, mt(b, 'tufted'), nu, nv, (u, v) => at(u * 2 - 1, 0.08 + v * 0.9, -0.012 * Math.sin(v * Math.PI)),
        { flip: true, tint: 'oxblood', us: 1.28, vs: 1.12 }
      );
      surface(b, 'burl', nu, nv, (u, v) => at(u * 2 - 1, v, 0.06), { us: 1.3, vs: 1.17, gloss: 0.8 });
      const rim = [];
      for (let i = 0; i <= nu + 4; i++) {
        const p = at((i / (nu + 4)) * 2 - 1, 0.985, 0.028);
        rim.push(p);
      }
      b.tube('leather', {
        path: [at(-1, 0.05, 0.028), at(-1, 0.6, 0.028), ...rim, at(1, 0.6, 0.028), at(1, 0.05, 0.028)], r: 0.037, radial: lod(b, 8, 6), bend: 0,
        tint: 'oxblood', caps: true,
      });
      // a line of brass studs just outside the piping
      for (let i = 1; i < 30; i++) {
        const u = (i / 30) * 2 - 1;
        const p = at(u, 0.945, 0.0615);
        b.sphere('brass', { at: [p[0], p[1] - 0.008, p[2]], r: 0.0085, seg: 6, rings: 3 });
      }
      // arms
      for (const s of [-1, 1]) {
        b.at({ x: s * 0.42, y: 0.29, z: -0.12 }, () => {
          b.box('walnut', { at: [0, 0, 0], size: [0.12, 0.055, 0.62], bevel: 0.018 });
          cushion(b, 'leather', { at: [0, 0.05, 0.1], size: [0.115, 0.045, 0.36], tint: 'oxblood', square: 5, n: 4 });
          b.box('walnut', { at: [0, -0.27, -0.22], size: [0.055, 0.28, 0.07], bevel: 0.014 });
          b.box('brass', { at: [0, 0.055, -0.2], size: [0.115, 0.012, 0.2], bevel: 0.004 });
          b.at({ y: 0.067, z: -0.2 }, () => {
            if (s > 0) {
              for (let i = 0; i < 3; i++) b.at({ x: -0.032 + i * 0.032, z: -0.055, rx: -HALF }, () => jewel(b, {
                r: 0.0085, tint: [0x7fe0a8, 0xffb648, 0xff6a48][i], on: i < 2,
              }));
              lever(b, { at: [0.02, 0, 0.03], h: 0.075, lean: 0.25 });
            } else b.at({ rx: -HALF, z: -0.02 }, () => dial(b, { r: 0.042, needle: 0.45, ticks: 7 }));
          });
        });
      }
      // the mark, inlaid in the back where the whole bridge comes in and sees it
      const p = at(0, 0.62, 0.062);
      b.at({ x: p[0], y: p[1], z: p[2] + 0.004, rx: -0.09 }, () => {
        b.torus('brass', { rot: [HALF, 0, 0], R: 0.12, r: 0.008, seg: lod(b, 28, 18), tubeSeg: 5 });
        b.box('brass', { center: true, size: [0.19, 0.012, 0.012], bevel: 0.003 });
        b.sphere('brass', { at: [0, -0.03, 0], r: 0.036, sy: 0.8, seg: 10, rings: 6 });
        b.box('brass', { at: [0.03, 0, 0], size: [0.009, 0.095, 0.009], bevel: 0.002 });
      });
    });
    F.seat = frameOf(b, [0, 0.62, -0.05]);
    F.panel = frameOf(b, [0.42, 0.79, -0.32]);
    F.stand = frameOf(b, [0, 0.13, -0.85]);
    if (!isModel(b)) {
      b.wall({ at: [0, 0.13, 0.34], size: [0.95, 1.5, 0.3], noNav: true });
      for (const s of [-1, 1]) b.wall({ at: [s * 0.42, 0.13, -0.05], size: [0.16, 0.65, 0.7], noNav: true });
      b.wall({ at: [0, 0.13, -0.05], size: [0.7, 0.5, 0.64], noNav: true });
    }
    if (o.tubes !== false) F.tubes = tubeCluster(b, { at: [-0.98, 0, -0.42], ry: 0.9 + Math.PI * 0, h: 1.12, names: ['ENGINES', 'CHOIR', 'TEA'] });
  });
  return F;
}

// ---- pictures -----------------------------------------------------------------------------------------------------
const GILT = [[0, 0], [0.004, 0.03], [0.03, 0.055], [0.055, 0.05], [0.07, 0.028], [0.092, 0.03], [0.108, 0.018], [0.112, 0.004]];
/**
 * Framed picture on a wall, bottom edge at y. o: at, ry, w, h, art ('portrait'|'landscape'|'chart'), name (seeds the picture),
 * line (small text on the plate), look (sitter: 'plain'|'beard'|'glasses'|'bun'|'cap'), lamp (true), missing (true: only the pale patch and a plate).
 * About 200 triangles, 420 with its lamp.
 */
export function picture(b, o) {
  const w = o.w || 0.9;
  const h = o.h || 1.2;
  prop(b, o, () => {
    if (o.missing) {
      b.quad('burl', { tint: 0xf4dcc0, gloss: 1.5, p: [[-w / 2, 0, 0.003], [w / 2, 0, 0.003], [w / 2, h, 0.003], [-w / 2, h, 0.003]] });
      for (const s of [-1, 1]) b.cyl('iron', { at: [s * w * 0.2, h - 0.03, 0], rot: [HALF, 0, 0], r: 0.006, h: 0.03, seg: 5 });
    } else {
      const m = 0.112;
      frameMould(b, 'brass', { x0: -w / 2, x1: w / 2, y0: 0, y1: h, profile: GILT, gloss: 1.5 });
      const uv = b.signs ? b.signs.region(o.name || 'sitter', o.art || 'portrait', w - m * 2, h - m * 2, {
        px: o.px || (o.art === 'landscape' ? 260 : 300), art: o.look,
      }) : null;
      if (uv) b.quad('decal', {
        p: [[-w / 2 + m, m, 0.006], [w / 2 - m, m, 0.006], [w / 2 - m, h - m, 0.006], [-w / 2 + m, h - m, 0.006]], uv01: uv, gloss: 0.6, nu: 2,
        nv: 2,
      });
      b.quad('iron', {
        tint: 'ink', p: [[-w / 2 + m, m, 0.0015], [w / 2 - m, m, 0.0015], [w / 2 - m, h - m, 0.0015], [-w / 2 + m, h - m, 0.0015]], nu: 1, nv: 1,
      });
    }
    if (o.line) {
      b.box('brass', { at: [0, -0.115, 0], size: [Math.min(w * 0.8, 0.52), 0.075, 0.012], bevel: 0.003, skip: 'z-' });
      label(b, o.line, { at: [0, -0.111, 0.0085], h: 0.067, w: Math.min(w * 0.8, 0.52) - 0.02, bg: '#c79a45', fg: '#1b1d1c', px: 110 });
    }
    if (o.lamp !== false && !o.missing) pictureLamp(b, { at: [0, h + 0.05, 0], w: w * 0.55, power: o.power });
  });
}

// ---- seats, cabinets, trolley ---------------------------------------------------------------------------------------
/** Buttoned bench against a wall (back at z = 0). o: at, ry, w. About 260 triangles a metre. */
export function banquette(b, o) {
  const w = o.w || 2.4;
  prop(b, o, () => {
    b.box('walnut', { at: [0, 0, 0.29], size: [w, 0.24, 0.5], bevel: 0.012, skip: 'y- z-' });
    b.box('brass', { at: [0, 0.0, 0.545], size: [w - 0.02, 0.07, 0.012], bevel: 0.003, skip: 'z- y-' });
    surface(b, 'tufted', Math.max(3, Math.round(w / 0.4)), lod(b, 9, 6), (u, v) => {
      // one skin over the seat and up the back, with a roll at the front and at the head
      const S = [
        [0.24, 0.55], [0.34, 0.585], [0.43, 0.555], [0.445, 0.4], [0.43, 0.24], [0.5, 0.17], [0.75, 0.115], [0.98, 0.09], [1.05, 0.05],
        [1.05, 0.0],
      ];
      const f = v * (S.length - 1);
      const i = Math.min(S.length - 2, Math.floor(f));
      const t = f - i;
      return [(u - 0.5) * w, S[i][0] + (S[i + 1][0] - S[i][0]) * t, S[i][1] + (S[i + 1][1] - S[i][1]) * t];
    }, { tint: o.tint || 'oxblood', us: w, vs: 1.28 });
    for (const s of [-1, 1]) {
      const P = [[-0.0, 0], [0.56, 0], [0.56, 0.5], [0.5, 0.62], [0.3, 0.66], [0.18, 0.8], [0.14, 1.09], [0, 1.09]];
      b.at({ x: s * (w / 2 + 0.03), ry: -HALF }, () => b.extrude('walnut', { shape: P, d: 0.06, center: true, bevel: 0.012 }));
    }
    b.box('walnut', { at: [0, 1.05, 0.05], size: [w + 0.12, 0.045, 0.13], bevel: 0.012 });
    if (!isModel(b)) {
      b.wall({ at: [0, 0, 0.29], size: [w + 0.12, 0.44, 0.58], noNav: true });
      b.wall({ at: [0, 0.44, 0.08], size: [w + 0.12, 0.64, 0.16], noNav: true });
    }
  });
}
/** Plan chest: shallow drawers with brass pulls, a chart left out on top. o: at, ry, w, rows. About 900 triangles. */
export function chartCabinet(b, o) {
  const w = o.w || 1.5;
  const rows = o.rows || 7;
  const d = 0.72;
  const dh = 0.115;
  const h = 0.12 + rows * dh + 0.05;
  prop(b, o, () => {
    b.box('walnut', { size: [w, 0.12, d - 0.05], at: [0, 0, 0], bevel: 0.01, skip: 'y-' });
    b.box('burl', { at: [0, 0.12, 0], size: [w, h - 0.17, d], bevel: 0.012, skip: 'y-' });
    b.box('walnut', { at: [0, h - 0.05, 0], size: [w + 0.06, 0.05, d + 0.06], bevel: 0.014 });
    for (let i = 0; i < rows; i++) {
      const y = 0.13 + i * dh;
      const out = i === (o.open ?? 4) ? 0.09 : 0;
      b.box('burl', { at: [0, y, d / 2 + 0.004 + out / 2], size: [w - 0.08, dh - 0.014, 0.018 + out], bevel: 0.004, skip: 'z-' });
      for (const s of [-1, 1]) b.tube('brass', {
        path: [
          [s * w * 0.27 - 0.05, y + 0.05, d / 2 + 0.012 + out], [s * w * 0.27 - 0.05, y + 0.044, d / 2 + 0.036 + out],
          [s * w * 0.27 + 0.05, y + 0.044, d / 2 + 0.036 + out], [s * w * 0.27 + 0.05, y + 0.05, d / 2 + 0.012 + out],
        ],
        r: 0.0045, radial: 5, bend: 0.012,
      });
      b.box('brass', { at: [0, y + 0.03, d / 2 + 0.0125 + out], size: [0.09, 0.04, 0.004], bevel: 0.001, skip: 'z-' });
    }
    if (b.signs && o.chart !== false)
      b.quad('decal', {
        at: [0.05, h + 0.004, 0], ry: 0.08, p: [[-0.5, 0, 0.3], [0.5, 0, 0.3], [0.5, 0, -0.3], [-0.5, 0, -0.3]],
        uv01: b.signs.region(o.chart || 'OTTAVA, NORTH', 'chart', 1.0, 0.6, { px: 330 }),
      });
    b.cyl('brass', { at: [-0.36, h + 0.012, 0.2], rot: [0, 0, -HALF], r: 0.011, h: 0.16, seg: 7 });
    b.lathe('brass', { at: [0.42, h, -0.18], profile: [[0.05, 0], [0.05, 0.03], [0.03, 0.045], [0, 0.048]], seg: 12 });
    // rolled charts leaning in a brass-hooped stand at one end
    if (o.rolls !== false)
      b.at({ x: w / 2 + 0.24, z: 0 }, () => {
        b.lathe('walnut', { profile: [[0.17, 0], [0.17, 0.04], [0.15, 0.05], [0.0, 0.05]], seg: 14 });
        for (const y of [0.3, 0.58]) b.torus('brass', { at: [0, y, 0], R: 0.155, r: 0.008, seg: 16, tubeSeg: 5 });
        for (let i = 0; i < 4; i++) b.cyl('brass', {
          at: [Math.cos(i * HALF + 0.4) * 0.155, 0.04, Math.sin(i * HALF + 0.4) * 0.155], r: 0.007, h: 0.55, seg: 5,
        });
        const T = ['ivory', 'cream', 'sky', 'ivory', 'cream', 'celadon'];
        for (let i = 0; i < 6; i++) {
          const a = i * 1.1;
          b.cyl('cloth', {
            at: [Math.cos(a) * 0.075, 0.055, Math.sin(a) * 0.075], rot: [Math.sin(a) * 0.09, 0, -Math.cos(a) * 0.09], r: 0.03,
            h: 0.72 + (i % 3) * 0.13, seg: 8, tint: T[i],
          });
        }
      });
    if (!isModel(b)) b.wall({ size: [w + 0.06, h, d + 0.06], noNav: true, surf: 'wood' });
  });
}
/** Two-tier brass trolley with an urn, a pot and cups. About 1900 triangles. */
export function teaTrolley(b, o) {
  prop(b, o, () => {
    const w = 0.78;
    const d = 0.46;
    for (const y of [0.24, 0.76]) {
      b.box('walnut', { at: [0, y, 0], size: [w, 0.022, d], bevel: 0.006 });
      b.sweep('brass', {
        path: [[-w / 2, y + 0.022, -d / 2], [w / 2, y + 0.022, -d / 2], [w / 2, y + 0.022, d / 2], [-w / 2, y + 0.022, d / 2]].reverse(),
        loop: true, profile: [[-0.004, 0], [0.004, 0], [0.004, 0.032], [-0.004, 0.034]], seg: 3,
      });
    }
    for (const x of [-1, 1])
      for (const z of [-1, 1]) {
        b.cyl('brass', { at: [x * (w / 2 - 0.02), 0.09, z * (d / 2 - 0.02)], r: 0.011, h: 0.78, seg: 6 });
        b.torus('rubber', {
          at: [x * (w / 2 - 0.02), 0.05, z * (d / 2 - 0.02)], rot: [0, 0, HALF], R: 0.042, r: 0.011, seg: 12, tubeSeg: 5, tint: 'ink',
        });
        b.cyl('brass', { at: [x * (w / 2 - 0.02) - 0.012, 0.05, z * (d / 2 - 0.02)], rot: [0, 0, -HALF], r: 0.012, h: 0.024, seg: 6 });
      }
    b.tube('brass', {
      path: [
        [-w / 2 - 0.0, 0.86, -d / 2 + 0.02], [-w / 2 - 0.12, 0.94, -d / 2 + 0.02], [-w / 2 - 0.12, 0.94, d / 2 - 0.02],
        [-w / 2 - 0.0, 0.86, d / 2 - 0.02],
      ],
      r: 0.012, radial: 6, bend: 0.06,
    });
    // the urn
    b.at({ x: 0.16, y: 0.782 }, () => {
      b.lathe('brass', {
        profile: [
          [0.1, 0], [0.1, 0.02], [0.04, 0.05], [0.05, 0.08], [0.135, 0.16], [0.15, 0.27], [0.12, 0.36], [0.1, 0.375], [0.105, 0.39], [0.07, 0.43],
          [0.02, 0.45], [0.02, 0.47], [0.0, 0.485],
        ],
        seg: lod(b, 18, 12), crease: 0.8, gloss: 0.7,
      });
      b.tube('brass', { path: [[0, 0.13, 0.12], [0, 0.13, 0.19], [0, 0.1, 0.2]], r: 0.011, radial: 6, bend: 0.02 });
      b.box('walnut', { at: [0, 0.145, 0.175], size: [0.05, 0.011, 0.011], bevel: 0.003 });
    });
    for (let i = 0; i < 4; i++) mug(b, {
      at: [-0.12 - (i % 2) * 0.11, 0.782, -0.12 + (i >> 1) * 0.13], ry: i * 1.4 + 0.5, tint: i === 3 ? 'bottle' : 'cream',
    });
    b.box('cloth', { at: [0.1, 0.262, 0], size: [0.36, 0.05, 0.3], tint: 'cream', bevel: 0.014 });
    b.box('enamel', { at: [-0.22, 0.262, 0], size: [0.2, 0.13, 0.28], tint: 'celadon', bevel: 0.014 });
    label(b, 'BISCUITS\ncounted', { at: [-0.22, 0.285, 0.141], h: 0.08, w: 0.16, bg: '#efe6d2', px: 150 });
    if (!isModel(b)) b.wall({ size: [w + 0.1, 0.8, d], noNav: true, see: true });
  });
}
/** A globe on a floor stand with a dust sheet over it. About 700 triangles. */
export function sheetedGlobe(b, o) {
  prop(b, o, () => {
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * TAU + 0.5;
      b.tube('walnut', {
        path: [
          [Math.sin(a) * 0.1, 0.5, Math.cos(a) * 0.1], [Math.sin(a) * 0.17, 0.28, Math.cos(a) * 0.17],
          [Math.sin(a) * 0.36, 0.02, Math.cos(a) * 0.36],
        ],
        r: 0.026, radial: 7, bend: 0.14, caps: true,
      });
      b.sphere('brass', { at: [Math.sin(a) * 0.37, 0, Math.cos(a) * 0.37], r: 0.026, seg: 7, rings: 5 });
    }
    const nu = lod(b, 36, 24);
    surface(b, 'cloth', nu, 9, (u, v) => {
      const a = -u * TAU;
      // over the top of the ball, then hanging in folds to just above the floor
      const t = v;
      let r;
      let y;
      if (t > 0.45) {
        const q = ((t - 0.45) / 0.55) * HALF;
        r = 0.44 * Math.cos(q);
        y = 0.92 + 0.44 * Math.sin(q);
      } else {
        const q = 1 - t / 0.45;
        const f = 0.5 + 0.5 * Math.sin(a * 7 + Math.sin(a * 3) * 1.3);
        r = 0.44 + q * (0.02 + 0.13 * f) - 0.03 * Math.sin(q * 3.1);
        y = 0.92 - q * (0.6 + 0.05 * Math.sin(a * 2));
      }
      return [Math.sin(a) * r, y, Math.cos(a) * r];
    }, { wrapU: true, flip: true, tint: 0xd8cdb8, both: false, us: 2.8, vs: 1.4 });
    // tied round the middle with cord, and labelled
    b.torus('cloth', { at: [0, 0.77, 0], R: 0.456, r: 0.009, seg: 28, tubeSeg: 5, tint: 'ochre' });
    label(b, 'TACET\nDo not remove cover', { at: [0, 0.62, 0.505], rot: [-0.06, 0, 0.05], h: 0.12, w: 0.24, bg: '#efe6d2', fg: '#7c2118', px: 230 });
    if (!isModel(b)) b._solidCyl(0, 0, 0, 0.5, 1.36, { noNav: true });
  });
}
/** Flat rug: carpet, a plain border and a brass-coloured line. Lies 7 mm proud. o: at, ry, w, d, border (tint). */
export function rug(b, o) {
  const w = o.w || 2.4;
  const d = o.d || 1.6;
  const y = o.y || 0.007;
  const m = 0.13;
  prop(b, o, () => {
    b.quad('carpet', {
      tint: o.tint, p: [[-w / 2 + m, y, d / 2 - m], [w / 2 - m, y, d / 2 - m], [w / 2 - m, y, -d / 2 + m], [-w / 2 + m, y, -d / 2 + m]],
      seg: o.seg,
    });
    const edge = (x0, z0, x1, z1) => b.quad('cloth', {
      tint: o.border || 'deepgreen', p: [[x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0]], seg: o.seg,
    });
    edge(-w / 2, -d / 2, w / 2, -d / 2 + m);
    edge(-w / 2, d / 2 - m, w / 2, d / 2);
    edge(-w / 2, -d / 2 + m, -w / 2 + m, d / 2 - m);
    edge(w / 2 - m, -d / 2 + m, w / 2, d / 2 - m);
  });
}

/** Tall brass floor lamp with a milk-glass bowl that lights the ceiling. o: at, h (1.9), power. About 260 triangles. */
export function torchere(b, o = {}) {
  const h = o.h || 1.95;
  prop(b, o, () => {
    const seg = lod(b, 12, 8);
    b.lathe('brass', {
      profile: [
        [0.19, 0], [0.185, 0.025], [0.1, 0.05], [0.045, 0.1], [0.026, 0.2], [0.024, h * 0.45], [0.045, h * 0.47], [0.024, h * 0.5],
        [0.02, h - 0.14], [0.05, h - 0.09], [0.1, h - 0.05],
      ],
      seg, crease: 0.9,
    });
    shine(b, 'lathe', {
      at: [0, h - 0.05, 0], tint: 0xffe3bc, power: o.glow || 2.4,
      profile: [[0.09, 0], [0.19, 0.07], [0.25, 0.17], [0.235, 0.17], [0.12, 0.08], [0, 0.06]], seg: lod(b, 16, 10), crease: 1.2, group: o.group,
    });
    if (!isModel(b)) {
      b._solidCyl(0, 0, 0, 0.17, h, { noNav: true, see: true });
      if (o.light !== false) b.light({ at: [0, h + 0.3, 0], color: 0xffd6a2, power: o.power || 9, range: o.range || 11, size: 0.25, clear: 0.42 });
    }
  });
}

// ---- the back wall --------------------------------------------------------------------------------------------------
/**
 * Station clock in a sunburst of horizontal trumpets, for the wall over a door. Faces +z. o: at, ry, r (clock), n, reach, spread.
 * About 90 triangles a trumpet.
 */
export function trumpetClock(b, o) {
  const r = o.r || 0.95;
  const n = o.n || 21;
  let f;
  prop(b, o, () => {
    b.lathe('walnut', {
      rot: [HALF, 0, 0], profile: [[r * 1.5, 0], [r * 1.5, 0.12], [r * 1.42, 0.17], [r * 1.18, 0.2]], seg: lod(b, 40, 26), crease: 0.6,
    });
    b.lathe('burl', { rot: [HALF, 0, 0], profile: [[r * 1.42, 0.172], [r * 1.08, 0.215]], seg: lod(b, 40, 26) });
    b.lathe('brass', {
      rot: [HALF, 0, 0], profile: [[r * 1.12, 0.19], [r * 1.13, 0.27], [r * 1.05, 0.3], [r * 0.985, 0.28], [r * 0.97, 0.2]], seg: lod(b, 40, 26),
      crease: 0.8,
    });
    roundScreen(b, { at: [0, 0, 0.215], r: r * 0.985, kind: 'clock', tint: 0xffe9c8, power: o.power || 3.4, n: lod(b, 36, 24) });
    f = frameOf(b, [0, 0, 0.22], { r });
    const S = o.spread || 1.62;
    for (let i = 0; i < n; i++) {
      const t = n > 1 ? (i / (n - 1)) * 2 - 1 : 0;
      const a = t * S; // from straight up, leaning to each side
      const L = (o.reach || 2.5) * (0.62 + 0.38 * Math.cos(a)) * (i % 2 ? 0.86 : 1);
      const k = i % 2;
      b.at({ x: Math.sin(a) * r * 1.3, y: Math.cos(a) * r * 1.3, z: 0.13 }, () =>
        b.at({ rz: -a }, () =>
          b.at({ rx: k ? 0.95 : 0.72 }, () =>
            b.lathe('brass', {
              profile: [
                [0.03, 0], [0.036, 0.12], [0.024, 0.16], [0.03, 0.2], [0.05, L * 0.6], [0.075, L * 0.9], [0.115, L * 0.985], [0.125, L],
                [0.112, L], [0.05, L * 0.86], [0.0, L * 0.7],
              ],
              seg: lod(b, 11, 7),
              crease: 0.7,
              vseg: 1.4,
              gloss: 0.85,
              tint: k ? 0xe6d0ae : null,
            }),
          ),
        ),
      );
    }
  });
  return f;
}

const PRECENTORS = [
  ['PRECENTOR MARCHBANKS', 'beard'],
  ['PRECENTOR LUCIA VANE', 'bun'],
  ['PRECENTOR ORM', 'glasses'],
  ['PRECENTOR DOWDE', 'cap'],
  ['PRECENTOR TILLY', 'plain'],
  ['PRECENTOR AMBRY', 'plain'],
];
/**
 * Dress a Plan room of style `console` as the Precentors' antechamber: portraits in the middle of every other bay down the two long walls, one of
 * them only a pale patch and a plate, benches between, lamps in the corners. Call it from the room's `dress`.
 * o: people [[name, look], ...], missing (the plate's words, or false), south (true: a clock over the far door).
 * Returns { portraits: [frame], missing, vergers: [frame, frame] }: the Vergers stand either side of the north door. (4.6k for 11 x 13 m)
 */
export function antechamber(b, r, o = {}) {
  const F = { portraits: [], missing: null, vergers: [] };
  const list = o.people || PRECENTORS;
  const gone = o.missing ?? 'CAESURA. On loan.';
  const n = Math.max(1, Math.round(r.d / (r.bay || 3.6)));
  const k = r.d / n;
  const h = Math.min(1.6, r.h * 0.36);
  let who = 0;
  polished(b, () => {
    for (const s of [-1, 1])
      b.at({ x: s > 0 ? r.x[1] : r.x[0], y: r.y, z: (r.z[0] + r.z[1]) / 2, ry: (-s * Math.PI) / 2 }, () => {
        for (let i = 0; i < n; i++) {
          const x = (i - (n - 1) / 2) * k;
          const at = [x, 1.42, 0.04];
          // the gap is on the port side, one from the door, where you cannot miss it
          if (s < 0 && i === Math.min(1, n - 1) && gone) {
            picture(b, { at, w: h * 0.75, h, missing: true, line: gone });
            F.missing = frameOf(b, [x, 1.42 + h / 2, 0.06]);
          } else {
            const [name, look] = list[who++ % list.length];
            picture(b, { at, w: h * 0.75, h, name, line: name, look });
            F.portraits.push(frameOf(b, [x, 1.42 + h / 2, 0.08], { name }));
          }
          if (i % 2 === (s > 0 ? 0 : 1)) banquette(b, { at: [x, 0, 0.1], w: Math.min(2.2, k - 0.9) });
        }
      });
    for (const s of [-1, 1]) {
      const x = (r.x[0] + r.x[1]) / 2 + s * (r.w / 2 - 0.62);
      torchere(b, { at: [x, r.y, r.z[0] + 0.62], h: 1.9, power: 4 });
      torchere(b, { at: [x, r.y, r.z[1] - 0.62], h: 1.9, power: 4 });
      F.vergers.push(frameOf(b, [(r.x[0] + r.x[1]) / 2 + s * 2.35, r.y, r.z[0] + 0.75]));
    }
    if (o.south) b.at({
      x: (r.x[0] + r.x[1]) / 2, y: r.y + Math.min(3.75, r.h - 0.85), z: r.z[1] - 0.02, ry: Math.PI,
    }, () => trumpetClock(b, { at: [0, 0, 0], r: 0.4, n: 13, reach: 1.0, spread: 2.1 }));
  });
  return F;
}

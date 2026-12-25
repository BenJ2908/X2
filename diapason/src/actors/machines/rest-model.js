// The Rest: a mountain of old felt with a crook for a neck, and a bell in a quilted cosy hanging from the end of it where a
// head would be. Its clapper is the eye. The arms end in two piano dampers. Five wax seals hold it all shut.
// Joints: root > hips > belly > chest > neck > bell > clap
//           hips > hemF hemB hemR hemL (the skirts);  root > upR loR fiR thR shR ftR, and the same with L
//           chest > padR padL (the shoulders);  arms and legs all hang from root and are placed by hand, one joint after another
//           sealN > saN sbN (the two halves of the wax), tailN (its ribbons);  patches stay behind when a seal goes
import { TAU, clamp, lerp, smooth } from '../../core/util.js';
import { TINT, shade } from './rig.js';
import { arch, band, facing, glassEye, rivet, stitchRing, stitches } from './parts.js';
import { curve } from './fipple-model.js';

/** Rest pose, metres, in the body's frame. */
export const JOINT = {
  hips: [0, 1.46, 0.06],
  belly: [0, 1.95, 0.04],
  chest: [0, 2.6, -0.02],
  neck: [0, 3.42, 0.02],
  bell: [0, 4.3, -1.02],
  pad: [0.86, 3.14, -0.14],
  arm: [1.02, 3.02, -0.14],
  leg: [0.44, 1.4, 0.04],
};
export const UP = 1.04;
export const LO = 0.86;
export const TH = 0.6;
export const SH = 0.62;
export const ANKLE = 0.24;
/** How far below the bell's hook its lip is, and the eye. */
export const LIP = 1.1;
export const EYE_Y = -1.17;
/** Where the five seals sit: joint they hang from, height, angle round the body (0 is the back, PI the front), size. */
export const SEALS = [
  { on: 'chest', y: 2.52, a: Math.PI + 0.1, r: 0.21 },
  { on: 'padR', at: [0.24, 0.2, -0.24], up: [0.5, 0.62, -0.75], r: 0.18 },
  { on: 'padL', at: [-0.24, 0.2, -0.24], up: [-0.5, 0.62, -0.75], r: 0.18 },
  { on: 'belly', y: 1.6, a: Math.PI - 0.24, r: 0.23 },
  { on: 'chest', y: 2.5, a: 0.06, r: 0.24 },
];

const DEEP = 0.9;
const INDIGO = [0.034, 0.038, 0.079];
const NIGHT = [0.016, 0.018, 0.038];
const ASH = [0.078, 0.084, 0.138];
const DUST = [0.092, 0.084, 0.096];
const PLUM = [0.043, 0.027, 0.057];
const YARN = [0.4, 0.355, 0.265];
const LEATHER = [0.13, 0.034, 0.024];
const LACQUER = [0.012, 0.011, 0.012];
const BRONZE = [0.3, 0.215, 0.105];
const lean = (y) => -0.2 * smooth(clamp((y - 1.7) / 1.9));

// outlines of the layers, bottom edge first
const SKIRT = curve([[1.02, 0.3], [1.05, 0.5], [1.03, 0.85], [0.97, 1.15], [0.88, 1.42]], 2); // prettier-ignore
const BELLY = curve([[1.07, 1.2], [1.1, 1.42], [1.09, 1.7], [1.02, 1.95], [0.9, 2.18]], 2); // prettier-ignore
const CHEST = curve([[1.09, 1.94], [1.1, 2.12], [1.05, 2.45], [0.96, 2.75], [0.82, 2.98]], 2); // prettier-ignore
const CAPE = curve([[1.1, 2.76], [1.06, 2.9], [0.93, 3.12], [0.7, 3.36], [0.42, 3.54], [0.3, 3.62]], 2); // prettier-ignore

const V = [Math.PI + 0.3, Math.PI * 3 - 0.3]; // the skirts are open in front
const onOutline = (line, y) => {
  for (let i = 1; i < line.length; i++)
    if (line[i][1] >= y) return lerp(line[i - 1][0], line[i][0], (y - line[i - 1][1]) / (line[i][1] - line[i - 1][1]));
  return line[line.length - 1][0];
};

export function buildRest(rb) {
  joints(rb);
  rb.on('root', body, drape);
  rb.on('neck', crook, (p) => [['chest', 1 - smooth(clamp((p.y - 0.02) / 0.34))], ['neck', smooth(clamp((p.y - 0.02) / 0.34)) + 0.001]]); // prettier-ignore
  rb.on('bell', bell);
  rb.on('clap', clapper);
  for (const k of [1, -1]) {
    const n = k > 0 ? 'R' : 'L';
    rb.on(`pad${n}`, (b) => shoulder(b, k));
    rb.on(`up${n}`, (b) => sleeve(b, k), bends(`up${n}`, `lo${n}`, UP, 0.24));
    rb.on(`lo${n}`, wrist);
    rb.on(`fi${n}`, fist);
    rb.on(`th${n}`, trouser, bends(`th${n}`, `sh${n}`, TH, 0.2));
    rb.on(`ft${n}`, shoe);
  }
  SEALS.forEach((s, i) => {
    rb.on(s.on, (b) => seat(b, s, i));
    for (const k of [-1, 1]) rb.on(k < 0 ? `sa${i}` : `sb${i}`, (b) => wax(b, s.r, k, i));
    rb.on(`tail${i}`, (b) => ribbons(b, s.r, i));
  });
  return { ao: { res: 72, reach: 5, floor: 0, power: 0.85 } };
}

function joints(rb) {
  const J = JOINT;
  const from = (a, b) => a.map((v, i) => v - b[i]);
  rb.joint('hips', 'root', J.hips);
  rb.joint('belly', 'hips', from(J.belly, J.hips));
  rb.joint('chest', 'belly', from(J.chest, J.belly));
  rb.joint('neck', 'chest', from(J.neck, J.chest));
  rb.joint('bell', 'neck', from(J.bell, J.neck));
  rb.joint('clap', 'bell', [0, -0.34, 0]);
  const hem = { F: [0, -0.85], B: [0, 0.85], R: [0.9, 0], L: [-0.9, 0] };
  for (const [n, [x, z]] of Object.entries(hem)) rb.joint(`hem${n}`, 'hips', [x, -0.3, z]);
  for (const k of [1, -1]) {
    const n = k > 0 ? 'R' : 'L';
    const side = (p) => [p[0] * k, p[1], p[2]];
    rb.joint(`pad${n}`, 'chest', from(side(J.pad), J.chest));
    rb.joint(`up${n}`, 'root', side(J.arm));
    rb.joint(`lo${n}`, 'root', side([J.arm[0], J.arm[1] - UP, J.arm[2]]));
    rb.joint(`fi${n}`, 'root', side([J.arm[0], J.arm[1] - UP - LO, J.arm[2]]));
    rb.joint(`th${n}`, 'root', side(J.leg));
    rb.joint(`sh${n}`, 'root', side([J.leg[0], J.leg[1] - TH, J.leg[2]]));
    rb.joint(`ft${n}`, 'root', [J.leg[0] * k, 0, J.leg[2]]);
  }
  SEALS.forEach((s, i) => {
    const o = J[s.on] || J.pad;
    let at = s.at;
    let up = s.up;
    if (s.y) {
      const r = skin(s.y) + (s.a < 1 ? 0.045 : 0.02);
      at = from([Math.sin(s.a) * r, s.y, Math.cos(s.a) * r * DEEP + lean(s.y)], o);
      up = [Math.sin(s.a), i === 4 ? 0.24 : 0.04, Math.cos(s.a)];
    }
    rb.joint(`seal${i}`, s.on, at, facing(up, [0, -1, 0]));
    rb.joint(`sa${i}`, `seal${i}`);
    rb.joint(`sb${i}`, `seal${i}`);
    rb.joint(`tail${i}`, `seal${i}`, [0, 0.02, s.r * 0.35]);
  });
}
/** Radius of whichever layer is outermost at a height. */
function skin(y) {
  let r = 0;
  for (const l of [SKIRT, BELLY, CHEST, CAPE]) if (y >= l[0][1] && y <= l[l.length - 1][1]) r = Math.max(r, onOutline(l, y));
  return r;
}
const bends = (a, b, L, soft) => (p) => {
  const k = smooth(clamp((-p.y - L + soft) / (2 * soft)));
  return [[a, 1 - k], [b, k]]; // prettier-ignore
};

/** Which joints the layers round the body follow. */
function drape(p) {
  const y = p.y;
  const top = smooth(clamp((y - 1.9) / 0.62));
  const low = 1 - smooth(clamp((y - 1.15) / 0.5));
  const mid = Math.max(0, 1 - top - low);
  const h = smooth(clamp((1.38 - y) / 0.8));
  if (h <= 0.001) return [['chest', top], ['belly', mid + 0.001], ['hips', low]]; // prettier-ignore
  const a = Math.atan2(p.x, p.z);
  const c = Math.cos(a);
  const s = Math.sin(a);
  const k = h * low;
  return [[c > 0 ? 'hemB' : 'hemF', k * c * c], [s > 0 ? 'hemR' : 'hemL', k * s * s], ['hips', low - k], ['belly', mid + 0.001]]; // prettier-ignore
}

// ---- the layers --------------------------------------------------------------------------------
/** Diamond quilting: puffed between the seams, pulled in where they cross. */
function quilt(n, h, depth) {
  return (a, y) => {
    const u = (a / TAU) * n;
    const v = y / h;
    const d = (q) => Math.abs(q - Math.round(q));
    const p = d(u + v);
    const q = d(u - v);
    const seam = Math.min(p, q);
    return depth * (1.7 * Math.sqrt(seam) - 0.75) - depth * 0.9 * Math.exp(-(p * p + q * q) * 90);
  };
}
/**
 * One layer of felt round the body. line: its outline from the bottom edge up. o: { tint, seg, vseg, arc, folds: [how many, how
 * deep], tilt: [metres, angle] lower on one side, scallop: [how many, how deep], puff(angle, y), pull(p, k) }
 */
function layer(b, line, o) {
  const y0 = line[0][1];
  const y1 = line[line.length - 1][1];
  const push = (p) => {
    const a = Math.atan2(p.x, p.z);
    const r = Math.hypot(p.x, p.z) || 1e-6;
    const k = clamp((y1 - p.y) / (y1 - y0)); // 0 at the top, 1 at the hem
    let d = o.puff ? o.puff(a, p.y) * Math.min(1, k * 6) : 0;
    if (o.folds) d += Math.cos(o.folds[0] * a + 0.7 * Math.sin(2 * a + 1) + 0.6 * Math.sin(3 * a)) * o.folds[1] * k * k;
    d += 0.02 * Math.sin(2 * a + y0 * 7) + 0.014 * Math.sin(5 * a + p.y * 3 + y0);
    let y = p.y;
    if (o.tilt) y -= o.tilt[0] * Math.cos(a - o.tilt[1]) * k * k;
    if (o.scallop) y += o.scallop[1] * Math.abs(Math.sin((o.scallop[0] * a) / 2)) * Math.pow(k, 4) - o.scallop[1] * 0.5 * k ** 4;
    p.x = Math.sin(a) * (r + d);
    p.z = Math.cos(a) * (r + d) * DEEP + lean(p.y);
    p.y = y;
    o.pull?.(p, k, a);
  };
  const seg = o.seg || 56;
  const arc = o.arc;
  const T = o.thick || 0.05;
  const [r, y] = line[0];
  b.bend(push, () => {
    b.lathe('felt', { profile: line, seg, arc, vseg: o.vseg || 0.14, crease: 1.6, tint: o.tint });
    // the edge is cut thick, and turns under
    b.lathe('felt', { profile: [[r - 0.13, y + 0.14], [r - T, y + 0.012], [r - T * 0.5, y - 0.012], [r, y]], seg, arc, crease: 1.1, tint: shade(o.edge || o.tint, o.edge ? 1 : 1.7) }); // prettier-ignore
    if (arc)
      for (const a of arc) b.tube('felt', { path: line.map(([q, h]) => [Math.sin(a) * (q - 0.02), h, Math.cos(a) * (q - 0.02)]), r: 0.034, bend: 0, radial: 6, seg: 0.4, tint: shade(o.edge || o.tint, 1.5) }); // prettier-ignore
    // blanket stitch: a line, and a short leg down over the edge from every loop
    const n = o.stitch ?? 58;
    if (!n || b.lod < 1) return;
    const [a0, a1] = arc || [0, TAU];
    const up = y + 0.085;
    const q = onOutline(line, up) + 0.006;
    for (let i = 0; i < n; i++) {
      const a = a0 + ((a1 - a0) * (i + 0.5)) / n;
      const s = Math.sin(a);
      const c = Math.cos(a);
      b.box('cloth', {
        at: [s * (q + r) * 0.5, (up + y) / 2, c * (q + r) * 0.5],
        ry: a,
        size: [0.013, 0.09, 0.012],
        center: true,
        bevel: 0,
        skip: 'z- y-',
        tint: YARN,
      });
      b.box('cloth', {
        at: [s * q, up, c * q],
        ry: a,
        size: [((a1 - a0) * q) / n + 0.004, 0.013, 0.012],
        center: true,
        bevel: 0,
        skip: 'z- x- x+',
        tint: YARN,
      });
    }
  });
}

function body(b) {
  layer(b, SKIRT, {
    tint: DUST,
    edge: [0.2, 0.185, 0.18],
    arc: V,
    seg: 60,
    folds: [11, 0.075],
    stitch: 0,
    thick: 0.07,
    // short in front, a train behind, and never quite the same length twice
    pull: (p, k, a) => {
      const back = Math.cos(a) * 0.5 + 0.5;
      p.y += k * k * (0.2 - 0.38 * back + 0.05 * Math.sin(3 * a + 1) + 0.03 * Math.sin(8 * a));
      p.z += k * k * back * back * 0.34;
      p.y = Math.max(0.03, p.y);
    },
  });
  b.bend((p) => ((p.z = p.z * DEEP), p), () => b.lathe('felt', { profile: [[0.1, 1.5], [0.86, 1.3], [0.95, 0.9], [0.94, 0.42]], seg: 36, arc: V, crease: 1.4, tint: NIGHT })); // prettier-ignore
  layer(b, BELLY, { tint: INDIGO, seg: 84, vseg: 0.075, puff: quilt(9, 0.56, 0.062), tilt: [0.1, Math.PI * 0.8], thick: 0.06 });
  layer(b, CHEST, { tint: PLUM, seg: 60, vseg: 0.13, folds: [7, 0.03], tilt: [0.13, Math.PI * 1.28], thick: 0.055 });
  layer(b, CAPE, { tint: ASH, seg: 72, vseg: 0.1, scallop: [12, 0.075], folds: [12, 0.018], thick: 0.05, stitch: 72 });
  straps(b);
  patches(b);
  spine(b);
  keepsakes(b);
}

const around = (b, y, out, a) => {
  const r = skin(y) + out;
  return [Math.sin(a) * r, y, Math.cos(a) * r * DEEP + lean(y)];
};
/** Two leather straps, buckled in front, such as movers use. */
function straps(b) {
  for (const [y, w, at] of [
    [1.61, 0.11, Math.PI + 0.72],
    [2.51, 0.095, Math.PI - 0.7],
  ]) {
    const r = onOutline(y < 2 ? BELLY : CHEST, y) + 0.03;
    const wob = (p) => {
      const a = Math.atan2(p.x, p.z);
      p.z = p.z * DEEP + lean(p.y);
      p.y += 0.03 * Math.sin(a * 2) * Math.sin(a);
    };
    b.bend(wob, () => {
      b.lathe('leather', { profile: [[r - 0.03, y - w / 2], [r, y - w / 2 + 0.008], [r + 0.004, y], [r, y + w / 2 - 0.008], [r - 0.03, y + w / 2]], seg: 56, crease: 0.9, tint: LEATHER, gloss: 0.85 }); // prettier-ignore
      b.at({ x: Math.sin(at) * (r + 0.012), y, z: Math.cos(at) * (r + 0.012), ry: at }, () => {
        const h = w * 0.95;
        for (const s of [-1, 1])
          b.box('brass', { at: [s * 0.075, 0, 0.004], size: [0.024, h * 1.32, 0.03], center: true, bevel: 0.007, tint: TINT.brassOld });
        for (const s of [-1, 1])
          b.box('brass', { at: [0, s * h * 0.6, 0.004], size: [0.17, 0.024, 0.03], center: true, bevel: 0.007, tint: TINT.brassOld });
        b.box('brass', { at: [-0.02, 0, 0.02], size: [0.11, 0.016, 0.014], center: true, bevel: 0.004, tint: TINT.brass });
        // the loose end
        b.box('leather', {
          at: [-0.21, -0.012, 0.018],
          rot: [0, -0.16, 0.08],
          size: [0.26, w * 0.86, 0.016],
          center: true,
          bevel: 0.004,
          tint: shade(LEATHER, 1.3),
        });
        for (let i = 0; i < 3; i++)
          b.cyl('steel', {
            at: [-0.14 - i * 0.055, -0.006 - i * 0.004, 0.026 + i * 0.008],
            rot: [Math.PI / 2, 0, 0],
            r: 0.007,
            h: 0.004,
            seg: 6,
            bevel: 0,
            tint: [0.01, 0.01, 0.01],
          });
      });
    });
  }
}
/** Mended places: squares of other cloth, sewn on in a hurry. */
function patches(b) {
  for (const [a, y, w, h, tint, rz] of [
    [Math.PI + 1.02, 2.2, 0.3, 0.26, ASH, 0.12],
    [Math.PI - 1.15, 1.46, 0.34, 0.3, DUST, -0.1],
    [0.95, 1.6, 0.3, 0.34, PLUM, 0.2],
    [Math.PI * 1.72, 2.18, 0.26, 0.3, INDIGO, -0.15],
  ]) {
    const p = around(b, y, 0.028, a);
    b.at({ x: p[0], y: p[1], z: p[2], ry: a, rz }, () => {
      b.box('felt', { size: [w, h, 0.03], center: true, bevel: 0.01, skip: 'z-', tint });
      const x = w / 2 - 0.02;
      const v = h / 2 - 0.02;
      const line = [[-x, -v, 0.017, 0, 0, 1], [x, -v, 0.017, 0, 0, 1], [x, v, 0.017, 0, 0, 1], [-x, v, 0.017, 0, 0, 1]]; // prettier-ignore
      stitches(b, line, { len: 0.036, gap: 0.026, w: 0.011, loop: true });
    });
  }
}
/** The seam up its back, laced with cord like a boot. */
function spine(b) {
  const at = (y, a) => around(b, y, 0.03, a);
  for (const k of [-1, 1]) {
    const path = [];
    for (let i = 0; i <= 12; i++) path.push(at(2.98 + i * 0.045, ((i % 2 ? 1 : -1) * k * 0.09) / (0.6 + onOutline(CAPE, 2.98 + i * 0.045) * 0.4)));
    b.tube('cloth', { path, r: 0.012, bend: 0, radial: 5, seg: 1, tint: YARN });
    for (let i = 0; i <= 12; i += 2) {
      const p = at(2.98 + i * 0.045, k * 0.1);
      b.torus('brass', { at: p, rot: [Math.PI / 2 - 0.7, 0, 0], R: 0.021, r: 0.007, seg: 10, tubeSeg: 5, tint: TINT.brassOld });
    }
  }
}
/** Small bells it has collected, each tied up in a cloth so that it cannot speak. */
function keepsakes(b) {
  for (const [a, y, s, tint] of [
    [Math.PI + 1.25, 1.2, 1, INDIGO],
    [Math.PI + 1.5, 1.12, 1.3, DUST],
    [Math.PI + 1.73, 1.22, 0.9, PLUM],
    [Math.PI - 1.42, 1.16, 1.2, PLUM],
    [Math.PI - 1.66, 1.24, 0.95, INDIGO],
  ]) {
    const p = around(b, 1.3, 0.09, a);
    b.at({ x: p[0], y: y - 0.1, z: p[2], ry: a, s }, () => {
      b.tube('cloth', { path: [[0, 0.14, 0], [0, 0.26, -0.01], [0, 0.42, -0.05]], r: 0.009, bend: 0, radial: 5, tint: YARN }); // prettier-ignore
      b.lathe('felt', { profile: [[0.02, -0.075], [0.075, -0.07], [0.098, -0.045], [0.083, 0.02], [0.055, 0.09], [0.03, 0.125], [0.052, 0.17], [0.03, 0.185]], seg: 14, crease: 0.9, tint }); // prettier-ignore
      b.lathe('brass', { profile: [[0.06, -0.088], [0.088, -0.092], [0.1, -0.078], [0.09, -0.06]], seg: 14, crease: 0.9, tint: BRONZE }); // prettier-ignore
      b.torus('cloth', { at: [0, 0.125, 0], R: 0.033, r: 0.01, seg: 10, tubeSeg: 5, tint: YARN });
    });
  }
}

// ---- neck and bell -----------------------------------------------------------------------------
/** The crook, in the neck's frame: felt collars one over the other like the plates of a woodlouse, and an iron hook. */
function crook(b) {
  const J = JOINT;
  const P = arch([[0, -0.02, 0.05], [0, 0.42, 0.14], [0, 0.86, 0.02], [0, 1.13, -0.34], [0, 1.12, -0.76], [0, J.bell[1] - J.neck[1] + 0.05, J.bell[2] - J.neck[2]]], 6); // prettier-ignore
  const n = P.length - 1;
  const R = (t) => lerp(0.4, 0.125, Math.pow(t, 0.75));
  b.tube('felt', { path: P.slice(0, -1), r: 0.1, bend: 0, radial: 10, seg: 0.3, tint: NIGHT });
  const count = 13;
  for (let i = 0; i < count; i++) {
    const t = Math.pow(i / (count - 0.4), 0.94) * 0.93;
    const k = Math.min(n - 1, Math.floor(t * n));
    const f = t * n - k;
    const at = P[k].map((v, q) => lerp(v, P[k + 1][q], f));
    const up = P[Math.min(n, k + 1)].map((v, q) => v - P[Math.max(0, k - 1)][q]);
    const r = R(t);
    const h = 0.23 - 0.09 * t;
    b.at({ x: at[0], y: at[1], z: at[2] }, () => {
      const rot = facing(up, [0, 0, 1]);
      const tint = [INDIGO, PLUM, ASH][i % 3];
      b.lathe('felt', { rot, profile: [[r * 0.72, -h * 0.3], [r * 1.02, -h * 0.36], [r * 1.09, -h * 0.22], [r * 1.0, h * 0.3], [r * 0.8, h * 0.62], [0.09, h * 0.7]], seg: 24, crease: 0.9, tint }); // prettier-ignore
    });
  }
  const e = P[n];
  b.tube('iron', { path: [P[n - 4], P[n - 2], [e[0], e[1] - 0.03, e[2] - 0.02], [e[0], e[1] - 0.1, e[2] + 0.02], [e[0], e[1] - 0.09, e[2] + 0.1]], r: 0.034, bend: 0.03, radial: 8, tint: TINT.gun }); // prettier-ignore
  b.torus('brass', { at: P[n - 3], rot: facing([0, -0.5, -1]), R: 0.1, r: 0.026, seg: 18, tubeSeg: 7, tint: TINT.brassOld });
}

// outline of the cosy, from just over the lip to the crown, in the bell's frame
const COSY = curve([[0.56, -LIP + 0.1], [0.52, -LIP + 0.2], [0.455, -0.72], [0.415, -0.5], [0.375, -0.32], [0.29, -0.2], [0.13, -0.145]], 2); // prettier-ignore
const LOBES = 12;
function bell(b) {
  const lobe = (p) => {
    const a = Math.atan2(p.x, p.z);
    const r = Math.hypot(p.x, p.z);
    const k = clamp((r - 0.1) / 0.2);
    const f = r + k * 0.034 * (Math.pow(Math.abs(Math.cos((a * LOBES) / 2)), 0.6) - 0.75) + 0.01 * k * Math.sin(2 * a + p.y * 3);
    p.x = Math.sin(a) * f;
    p.z = Math.cos(a) * f;
  };
  b.bend(lobe, () => {
    b.lathe('felt', { profile: COSY, seg: 60, vseg: 0.11, crease: 1.4, tint: ASH });
    b.lathe('felt', { profile: [[0.5, -LIP + 0.11], [0.55, -LIP + 0.085], [0.572, -LIP + 0.1], [0.555, -LIP + 0.125]], seg: 60, crease: 1.2, tint: INDIGO }); // prettier-ignore
  });
  for (let i = 0; i < LOBES; i++) {
    const a = (TAU * (i + 0.5)) / LOBES;
    const path = COSY.filter((_, k) => k % 2 === 0).map(([r, y]) => [Math.sin(a) * (r - 0.018), y, Math.cos(a) * (r - 0.018)]);
    b.tube('cloth', { path, r: 0.008, bend: 0, radial: 4, seg: 0.4, tint: shade(YARN, 0.7) });
  }
  b.lathe('brass', {
    seg: 56,
    crease: 0.8,
    tint: BRONZE,
    gloss: 1.25,
    profile: [
      [0.5, -LIP + 0.02],
      [0.575, -LIP],
      [0.6, -LIP + 0.018],
      [0.592, -LIP + 0.05],
      [0.568, -LIP + 0.062],
      [0.566, -LIP + 0.076],
      [0.55, -LIP + 0.088],
      [0.546, -LIP + 0.13],
      [0.5, -LIP + 0.2],
    ],
  });
  // quilted inside too; the eye lights it a little
  b.lathe('glowing', { profile: [[0.02, -0.22], [0.27, -0.26], [0.36, -0.46], [0.42, -0.72], [0.52, -LIP + 0.03]], seg: 40, crease: 1.4, tint: [0.01, 0.05, 0.05], power: 0.26, gloss: 1.6 }); // prettier-ignore
  // the strap over the crown, and the loops the hook goes through
  for (const ry of [0, Math.PI / 2])
    b.at({ ry }, () => {
      const path = COSY.slice(2, -1).map(([r, y]) => [0, y, r + 0.02]);
      const all = [...path, [0, -0.1, 0.1], [0, -0.1, -0.1], ...path.map(([x, y, z]) => [x, y, -z]).reverse()];
      band(b, 'leather', all, { side: [1, 0, 0], w: 0.062, t: 0.014, tint: LEATHER, gloss: 0.85 });
    });
  for (const s of [-1, 1])
    b.torus('brass', { at: [s * 0.05, -0.07, 0], rot: [0, 0, Math.PI / 2], R: 0.07, r: 0.022, seg: 18, tubeSeg: 7, tint: BRONZE });
  b.lathe('brass', { at: [0, -0.16, 0], profile: [[0, 0], [0.12, 0], [0.125, 0.025], [0.09, 0.045], [0, 0.05]], seg: 20, crease: 0.7, tint: BRONZE }); // prettier-ignore
}
/** The eye on its rod. In the clapper's frame, whose origin is up inside the bell. */
function clapper(b) {
  const y = EYE_Y + 0.34;
  b.cyl('brass', { at: [0, y + 0.1, 0], r: 0.02, h: -y - 0.1, seg: 8, bevel: 0, tint: BRONZE });
  b.at({ y }, () => {
    b.sphere('felt', { at: [0, -0.02, 0.012], r: 0.178, from: 0, to: Math.PI * 0.42, seg: 26, rings: 5, tint: NIGHT });
    b.lathe('brass', { rot: [-Math.PI / 2, 0, 0], at: [0, 0, 0], profile: [[0.12, -0.12], [0.168, -0.05], [0.176, 0.0], [0.176, 0.03], [0.163, 0.045], [0.15, 0.035]], seg: 28, crease: 0.7, tint: TINT.brassOld }); // prettier-ignore
    b.sphere('felt', { at: [0, -0.165, 0.02], r: 0.165, seg: 22, rings: 9, tint: INDIGO });
    glassEye(b, { r: 0.158, seg: 30, power: 1.25 });
    b.lathe('brass', { at: [0, 0.13, 0], profile: [[0.05, 0], [0.06, 0.02], [0.045, 0.06], [0.025, 0.08], [0.02, 0.1]], seg: 14, crease: 0.7, tint: TINT.brassOld }); // prettier-ignore
  });
}

// ---- arms --------------------------------------------------------------------------------------
/** Two thick petals over each shoulder. k: 1 right, -1 left. */
function shoulder(b, k) {
  const petal = (r, y, drop, tint, seg) => {
    const line = curve([[r, y - drop], [r * 1.0, y - drop * 0.55], [r * 0.86, y - drop * 0.12], [r * 0.5, y + 0.1], [0.02, y + 0.17]], 2); // prettier-ignore
    const push = (p) => {
      const a = Math.atan2(p.x, p.z);
      const h = clamp((y - p.y) / drop);
      const f = 1 + 0.05 * h * Math.cos(5 * a + r * 20);
      p.x *= f * 0.94;
      p.z *= f * 1.12;
      p.y += 0.05 * h * h * Math.sin(3 * a + r * 9);
      p.x += -k * 0.1 * h;
    };
    b.at({ rz: k * -0.36, rx: 0.05 }, () =>
      b.bend(push, () => {
        b.lathe('felt', { profile: line, seg, crease: 1.4, tint });
        b.lathe('felt', { profile: [[r - 0.12, y - drop + 0.1], [r - 0.045, y - drop - 0.004], [r, y - drop]], seg, crease: 1.1, tint: shade(tint, 1.6) }); // prettier-ignore
        const q = r + 0.004;
        stitchRing(
          b,
          (a) => [Math.sin(a) * q, y - drop + 0.07, Math.cos(a) * q, Math.sin(a), 0, Math.cos(a)],
          { len: 0.05, gap: 0.045, w: 0.012 },
          30,
        );
      }),
    );
  };
  petal(0.47, 0.02, 0.44, PLUM, 30);
  petal(0.41, 0.09, 0.3, INDIGO, 26);
}
/** The whole sleeve in one piece, shoulder to wrist, in the upper arm's frame. */
function sleeve(b, k) {
  const L = UP + LO;
  const line = curve([[0.17, -L + 0.12], [0.2, -L + 0.2], [0.245, -L + 0.42], [0.255, -UP - 0.1], [0.25, -UP + 0.1], [0.275, -UP + 0.45], [0.26, -0.2], [0.16, 0.12]], 2); // prettier-ignore
  const push = (p) => {
    const a = Math.atan2(p.x, p.z);
    const r = Math.hypot(p.x, p.z) || 1e-6;
    const e = Math.exp(-(((p.y + UP) / 0.24) ** 2));
    let f = r + 0.02 * e * Math.sin(p.y * 46 + Math.sin(a) * 1.2);
    f += 0.012 * Math.sin(3 * a + p.y * 4);
    // rolled and tied: a slow spiral like a bandage
    f += 0.017 * (((((a / TAU) * k + p.y * 5.2) % 1) + 1) % 1) - 0.008;
    p.x = Math.sin(a) * f;
    p.z = Math.cos(a) * f;
  };
  b.bend(push, () => b.lathe('felt', { profile: line, seg: 26, vseg: 0.062, crease: 1.5, tint: INDIGO }));
  for (const y of [-UP - 0.34, -UP - 0.56]) strapRing(b, y, onOutline(line, y) + 0.016, 0.07, k);
}
function strapRing(b, y, r, w, k) {
  b.lathe('leather', { profile: [[r - 0.03, y - w / 2], [r + 0.004, y - w / 2 + 0.006], [r + 0.004, y + w / 2 - 0.006], [r - 0.03, y + w / 2]], seg: 26, crease: 0.8, tint: LEATHER, gloss: 0.85 }); // prettier-ignore
  b.at({ y, ry: k * 0.9 + Math.PI }, () => {
    b.torus('brass', { at: [0, 0, r + 0.012], rot: [Math.PI / 2, 0, 0], R: 0.036, r: 0.0085, seg: 14, tubeSeg: 5, tint: TINT.brass });
    b.box('leather', {
      at: [0.05, -0.07, r + 0.004],
      rot: [0.12, 0.2, 0.3],
      size: [w * 0.7, 0.14, 0.012],
      center: true,
      bevel: 0.003,
      tint: shade(LEATHER, 1.3),
    });
  });
}
/** Brass cuff at the end of the sleeve, and the two wires that carry the damper. In the forearm's frame. */
function wrist(b) {
  b.lathe('brass', {
    at: [0, -LO, 0],
    seg: 24,
    crease: 0.6,
    tint: TINT.brass,
    profile: [
      [0, -0.06],
      [0.13, -0.06],
      [0.155, -0.045],
      [0.158, -0.01],
      [0.14, 0.006],
      [0.14, 0.05],
      [0.17, 0.065],
      [0.18, 0.11],
      [0.165, 0.14],
      [0.12, 0.15],
    ],
  });
  for (let i = 0; i < 8; i++) {
    const a = (TAU * i) / 8;
    rivet(b, [Math.sin(a) * 0.176, -LO + 0.09, Math.cos(a) * 0.176], 0.014, [Math.PI / 2, a, 0], TINT.brass);
  }
}
/** A piano's damper the size of a trunk: lacquered wood, red undercloth, two wedges of pale felt. Wrist's frame, -y down. */
export const FIST = { top: -0.24, wood: -0.6, felt: -0.86, w: 0.44, d: 0.82 };
function fist(b) {
  const F = FIST;
  for (const k of [-1, 1]) {
    b.cyl('steel', { at: [0, F.top - 0.03, k * 0.075], r: 0.027, h: -F.top + 0.02, seg: 12, bevel: 0, tint: TINT.steel });
    b.cyl('brass', { at: [0, F.top, k * 0.075], r: 0.05, h: 0.05, seg: 14, bevel: 0.012, tint: TINT.brass });
  }
  b.box('brass', { at: [0, F.top - 0.012, 0], size: [0.17, 0.022, 0.36], bevel: 0.006, tint: TINT.brass });
  for (const z of [-0.145, 0.145]) for (const x of [-0.055, 0.055]) rivet(b, [x, F.top + 0.01, z], 0.013, null, TINT.brass);
  // the block, waisted like the real thing
  const h = F.top - 0.012 - F.wood;
  const waist = (p) => {
    const t = clamp((p.y - F.wood) / h);
    p.x *= 1 - 0.24 * smooth(t);
    p.z *= 1 - 0.1 * smooth(t);
  };
  b.bend(waist, () => b.box('enamel', { at: [0, F.wood, 0], size: [F.w, h, F.d], bevel: 0.035, seg: 0.13, tint: LACQUER, gloss: 0.42 }));
  b.box('brass', {
    at: [F.w * 0.445, F.wood + 0.15, 0],
    rot: [0, 0, 0.145],
    size: [0.012, 0.085, 0.3],
    center: true,
    bevel: 0.004,
    tint: TINT.brassOld,
  });
  b.box('brass', {
    at: [-F.w * 0.445, F.wood + 0.15, 0],
    rot: [0, 0, -0.145],
    size: [0.012, 0.085, 0.3],
    center: true,
    bevel: 0.004,
    tint: TINT.brassOld,
  });
  b.box('cloth', { at: [0, F.wood - 0.05, 0], size: [F.w + 0.02, 0.055, F.d + 0.02], bevel: 0.014, tint: [0.24, 0.026, 0.022] });
  for (const k of [-1, 1]) {
    const len = F.d * 0.485;
    const w = F.w * 0.5;
    const y0 = F.wood - 0.045;
    b.at({ z: k * F.d * 0.253 }, () => {
      const sag = (p) => {
        const t = clamp((y0 - p.y) / (y0 - F.felt));
        p.x += 0.008 * Math.sin(p.z * 14 + k) * t;
        p.y += 0.012 * Math.sin(p.z * 9 + k * 2) * t;
      };
      b.bend(sag, () =>
        b.extrude('felt', {
          at: [0, 0, 0],
          d: len,
          center: true,
          bevel: 0.022,
          tint: [0.5, 0.455, 0.36],
          shape: [
            [-w, y0],
            [-w * 0.86, (y0 + F.felt) / 2],
            [-w * 0.34, F.felt],
            [w * 0.34, F.felt],
            [w * 0.86, (y0 + F.felt) / 2],
            [w, y0],
          ],
        }),
      );
    });
  }
  // tied on as well, because this is the third set
  for (const z of [-0.27, 0.27]) {
    const w = F.w / 2 + 0.018;
    const t = F.w * 0.38 + 0.012;
    const path = [[-w, F.wood - 0.09, z], [-w, F.wood + 0.02, z], [-t, F.top - 0.03, z], [-t * 0.7, F.top + 0.004, z], [t * 0.7, F.top + 0.004, z], [t, F.top - 0.03, z], [w, F.wood + 0.02, z], [w, F.wood - 0.09, z]]; // prettier-ignore
    band(b, 'leather', path, { side: [0, 0, 1], w: 0.06, t: 0.013, tint: LEATHER, gloss: 0.85 });
  }
}

// ---- legs --------------------------------------------------------------------------------------
/** The leg in one piece, hip to ankle, crumpled at the bottom like a stocking. In the thigh's frame. */
function trouser(b) {
  const L = TH + SH;
  const line = curve([[0.25, -L + 0.02], [0.3, -L + 0.1], [0.31, -L + 0.3], [0.32, -TH], [0.36, -TH + 0.35], [0.34, 0.05]], 2); // prettier-ignore
  const push = (p) => {
    const a = Math.atan2(p.x, p.z);
    const r = Math.hypot(p.x, p.z) || 1e-6;
    const k = clamp((-p.y - TH * 0.7) / 0.5);
    const f = r + 0.026 * k * Math.sin(p.y * 34 + Math.sin(a + 0.5) * 1.6) + 0.012 * Math.sin(3 * a);
    p.x = Math.sin(a) * f;
    p.z = Math.cos(a) * f * 1.05;
  };
  b.bend(push, () => b.lathe('felt', { profile: line, seg: 26, vseg: 0.055, crease: 1.5, tint: NIGHT }));
}
/** A felt boot on a cork sole with a leather toe. Origin on the floor under the ankle. */
function shoe(b) {
  const sole = [];
  for (let i = 0; i < 18; i++) {
    const a = (TAU * i) / 18;
    const front = Math.cos(a) > 0;
    sole.push([Math.sin(a) * (front ? 0.265 : 0.225), Math.cos(a) * (front ? 0.43 : 0.27)]);
  }
  const flat = (y, h, k, mat, tint, bevel) =>
    b.extrude(mat, {
      at: [0, y + h / 2, 0],
      rot: [-Math.PI / 2, 0, 0],
      d: h,
      center: true,
      bevel,
      tint,
      shape: sole.map(([x, z]) => [x * k, z * k]).reverse(),
    });
  flat(0, 0.075, 1.03, 'leather', TINT.cork, 0.014);
  flat(0.075, 0.03, 1.0, 'leather', LEATHER, 0.008);
  const boot = (p) => {
    const t = clamp(p.y / 0.36);
    p.z *= p.z < 0 ? 1.62 - 0.72 * smooth(t) : 1;
    p.z -= 0.0;
  };
  b.bend(boot, () => b.lathe('felt', { at: [0, 0.1, 0], profile: [[0.24, 0], [0.262, 0.05], [0.255, 0.13], [0.235, 0.21], [0.225, 0.3], [0.24, 0.32], [0.2, 0.34]], seg: 26, crease: 1.2, tint: DUST })); // prettier-ignore
  const toe = (p) => {
    p.z = -0.13 + p.z * 1.05;
  };
  b.bend(toe, () =>
    b.sphere('leather', { at: [0, 0.1, 0], r: 0.27, sy: 0.72, from: 0.2, to: Math.PI / 2, seg: 22, rings: 5, tint: LEATHER, gloss: 0.9 }),
  );
  strapRing(b, 0.31, 0.25, 0.055, 1);
}

// ---- wax ---------------------------------------------------------------------------------------
/** What the seal leaves behind it: cloth that has not seen light for years, and the holes where it was sewn. */
function seat(b, s, i) {
  const j = b.joints[b.id(`seal${i}`)];
  const [rx, ry, rz] = j.rot;
  b.at({ x: j.at[0], y: j.at[1], z: j.at[2], rx, ry, rz }, () => {
    b.lathe('felt', { at: [0, -0.05, 0], profile: [[s.r * 1.02, 0], [s.r * 1.02, 0.05], [s.r * 0.96, 0.062], [0, 0.062]], seg: 24, crease: 0.8, tint: [0.2, 0.225, 0.36] }); // prettier-ignore
    stitchRing(
      b,
      (a) => [Math.sin(a) * s.r * 0.86, 0.0125, Math.cos(a) * s.r * 0.86, 0, 1, 0],
      { len: 0.02, gap: 0.03, w: 0.009, tint: [0.02, 0.02, 0.03] },
      24,
    );
  });
}
/** One half of a wax seal pressed on +y; it breaks along a crooked line down the middle. k: which side. */
function wax(b, r, k, i) {
  const crack = (z) => r * (0.13 * Math.sin((z / r) * 4.1 + i) + 0.07 * Math.sin((z / r) * 9.7 + i * 2));
  const rim = (a) => r * (1.06 + 0.09 * Math.sin(a * 3 + i) + 0.05 * Math.sin(a * 7 + i * 2.3));
  const T = r * 0.24;
  const N = 13;
  const cut = [];
  for (let q = 0; q <= 6; q++) {
    const z = r * 1.04 * (1 - q / 3);
    cut.push([crack(z) - k * r * 0.045, z]);
  }
  const arc = [];
  for (let q = 1; q < N; q++) {
    const a = (Math.PI * q) / N;
    arc.push([Math.sin(a) * k * rim(k * a), -Math.cos(a) * rim(k * a)]);
  }
  // counter-clockwise seen from outside, with z running down the page
  let shape = [...cut, ...arc].map(([x, z]) => [x, -z]);
  if (k < 0) shape = shape.reverse();
  const tint = [0.27, 0.014, 0.011];
  b.extrude('enamel', {
    at: [0, T * 0.32, 0],
    rot: [-Math.PI / 2, 0, 0],
    d: T * 0.64,
    center: true,
    bevel: r * 0.05,
    tint,
    gloss: 0.85,
    shape: shape.slice().reverse(),
  });
  b.tube('enamel', { path: arc.map(([x, z]) => [x * 0.88, T * 0.62, z * 0.88]), r: r * 0.125, bend: 0, radial: 7, seg: 0.4, tint, gloss: 0.75 });
  if (b.lod < 1) return;
  // the mark: a bar's rest, half on each side
  const bar = (x0, x1, z, d, h) => {
    const from = k > 0 ? Math.max(x0, crack(z) + 0.004) : x0;
    const to = k > 0 ? x1 : Math.min(x1, crack(z) - 0.004);
    b.box('enamel', { at: [(from + to) / 2, T * 0.6, z], size: [to - from, h, d], bevel: r * 0.018, tint: shade(tint, 1.35), gloss: 0.5 });
  };
  bar(-r * 0.52, r * 0.52, -r * 0.14, r * 0.08, r * 0.07);
  bar(-r * 0.27, r * 0.27, r * 0.04, r * 0.24, r * 0.09);
}
/** Two ribbons and a paper label, hanging toward +z of the seal's frame. */
function ribbons(b, r, i) {
  const strip = (x, w, L, tint, turn) =>
    b.at({ x, ry: turn }, () => {
      const path = [];
      for (let q = 0; q <= 8; q++) {
        const t = q / 8;
        path.push([r * 0.12 * Math.sin(t * 4 + i * 2 + x * 9) * t, r * (0.16 * Math.sin(t * 5.2 + i + x * 20) - 0.1) * t, L * t]);
      }
      band(b, 'cloth', path, { side: [1, 0, 0], w, t: 0.007, both: true, notch: w * 0.5, flip: true, tint });
    });
  strip(-r * 0.32, r * 0.5, r * 2.9, [0.46, 0.4, 0.28], -0.13);
  strip(r * 0.3, r * 0.46, r * 2.3, [0.2, 0.018, 0.016], 0.17);
}

// The Grand's body: a cinema organ that has got up. Horseshoe console on two piston legs in swell shoes; four manuals round
// its ribs, wind-chests in its belly and flanks, trumpets on its shoulders, a peacock's tail of painted pipes, and in the
// middle a glass bay with a seat in it. Ambry himself is an ordinary body that grand.js puts on the seat.
// Joints: root > pel > ped0..8 (pedals hanging in front)
//                pel > case > fan0..6 (pipes), bankL bankR > tr0..9 (trumpets), k{manual}{octave}{half} (keys), star,
//                             lung0..2, lv{chest}{slat}
//         root > thR shR rdR ftR > soR, the same with L (thigh, cylinder, rod, foot, rocking shoe)
import { TAU, clamp, lerp, smooth } from '../../core/util.js';
import { TINT } from './rig.js';
import { rivet, tufts } from './parts.js';
import { PAINT, bellStar, column, lung, octave, pipe, scroll, shoe, slat, swags, trumpet } from './grand-parts.js';

export const PEL = [0, 2.42, 0.06];
export const CASE = [0, 2.75, 0.04];
export const HIP = [0.74, 2.32, 0.1];
export const THIGH = 1.04;
export const SHIN = 1.06;
export const ANKLE = 0.46;
export const FAN = [0, 3.3, 0.72];
export const BANK = [1.5, 4.9, 0.02];
export const STAR = [0, 6.44, -0.5];
/** Floor of the glass bay: put the player's feet here. Its keyboard is at typing height for him. */
export const SEAT = [0, 4.36, 0.12];
export const GLASS = { r: 0.76, y0: 4.74, y1: 5.9, z: -0.02, deep: 0.92 };
export const MANUALS = 4;
export const OCTAVES = 5;
/** Trumpets of one bank from its own left to its right: across, up, splay. */
export const TRUMPETS = [
  [-0.32, -0.09, 0.15],
  [-0.16, 0.17, 0.07],
  [0, -0.09, 0],
  [0.16, 0.17, -0.07],
  [0.32, -0.09, -0.15],
];
/** The three wind-chests: middle angle round the console (0 is the front, positive to its right), half width, slats. */
export const CHESTS = [
  { a: 1.38, half: 0.46, n: 6, y0: 2.68, y1: 4.16 },
  { a: 0, half: 0.37, n: 7, y0: 2.68, y1: 3.32 },
  { a: -1.38, half: 0.46, n: 6, y0: 2.68, y1: 4.16 },
];

const DEEP = 0.8; // the horseshoe is shallower than it is wide
const RAD = 1.28;
const FRONT = 0.78; // radians to each side that belong to the manuals
const SIDE = 1.96;
const ROW = { y: 3.55, up: 0.18, r: 1.26, back: 0.105, depth: 0.21 };

/** On the horseshoe: angle from the front (positive to its right), radius along x. Local -z looks outward. */
function round(b, a, r, y, fn) {
  const x = Math.sin(a) * r;
  const z = -Math.cos(a) * r * DEEP;
  b.at({ x, y, z, ry: Math.atan2(-Math.sin(a), Math.cos(a) / DEEP) }, fn);
}
const arc = (a, c) => [Math.PI - c, Math.PI - a];
const squash = (p) => {
  p.z *= DEEP;
};

export function buildGrand(rb) {
  joints(rb);
  const lift = (at, fn) => (b) => b.at({ x: -at[0], y: -at[1], z: -at[2] }, () => fn(b));
  rb.on('case', lift(CASE, console_));
  rb.on('case', lift(CASE, bay));
  rb.on('case', lift(CASE, crown));
  rb.on('case', lift(CASE, back));
  rb.on('case', lift(CASE, valance), (p) => {
    const k = smooth(clamp((p.y + CASE[1] - 2.18) / 0.36));
    return [['case', k + 0.001], ['pel', 1 - k]]; // prettier-ignore
  });
  rb.on('pel', pelvis);
  for (let i = 0; i < 9; i++) rb.on(`ped${i}`, (b) => pedal(b, i));
  for (let i = 0; i < 7; i++) rb.on(`fan${i}`, (b) => rank(b, i));
  for (const k of [-1, 1]) rb.on(`bank${k < 0 ? 'L' : 'R'}`, (b) => shoulder(b, k));
  for (let i = 0; i < 10; i++) rb.on(`tr${i}`, (b) => trumpet(b));
  rb.on('star', (b) => bellStar(b, 0.21));
  for (let m = 0; m < MANUALS; m++)
    for (let o = 0; o < OCTAVES; o++)
      for (let h = 0; h < 2; h++) rb.on(`k${m}${o}${h}`, (b) => octave(b, { w: octaveWidth(m), depth: ROW.depth, half: h }));
  CHESTS.forEach((c, i) => {
    const size = i === 1 ? { w: 0.8, h: 0.6, d: 0.24, pleats: 4, back: [0.9, 0.66] } : { w: 0.86, h: 1.24, d: 0.2, pleats: 5, back: [0.9, 1.4] };
    rb.on(`lung${i}`, (b) => lung(b, size));
    for (let k = 0; k < c.n; k++) rb.on(`lv${i}${k}`, (b) => slat(b, { w: slatWidth(c), h: c.y1 - c.y0 - 0.04 }));
  });
  for (const n of ['R', 'L']) {
    rb.on(`th${n}`, thigh);
    rb.on(`sh${n}`, cylinder);
    rb.on(`rd${n}`, rod);
    rb.on(`ft${n}`, frame);
    rb.on(`so${n}`, (b) => shoe(b, { w: 0.62, len: 1.34 }));
  }
  return { ao: { res: 84, reach: 5, floor: 0, power: 0.85 } };
}

const octaveAngle = (o) => ((o - (OCTAVES - 1) / 2) * (FRONT * 2 - 0.1)) / OCTAVES;
const octaveWidth = (m) => (((ROW.r - m * ROW.back - ROW.depth * 0.6) * (FRONT * 2 - 0.1)) / OCTAVES) * 0.985;
const slatWidth = (c) => ((c.half * 2 * (RAD - 0.03)) / c.n) * (c.a ? 0.93 : 1.03);

function joints(rb) {
  const from = (a, o) => a.map((v, i) => v - o[i]);
  const on = (a, r, y, o) => {
    const at = from([Math.sin(a) * r, y, -Math.cos(a) * r * DEEP], o);
    return [at, [0, Math.atan2(-Math.sin(a), Math.cos(a) / DEEP), 0]];
  };
  rb.joint('pel', 'root', PEL);
  rb.joint('case', 'pel', from(CASE, PEL));
  for (let i = 0; i < 9; i++) rb.joint(`ped${i}`, 'pel', [(i - 4) * 0.128, 0.02, -0.5 - 0.1 * Math.cos((i - 4) * 0.36)], [0.16, (i - 4) * -0.07, 0]);
  for (let i = 0; i < 7; i++) rb.joint(`fan${i}`, 'case', from(FAN, CASE));
  for (const k of [-1, 1]) {
    const n = k < 0 ? 'L' : 'R';
    rb.joint(`bank${n}`, 'case', from([BANK[0] * k, BANK[1], BANK[2]], CASE));
    TRUMPETS.forEach(([x, y, turn], i) => rb.joint(`tr${k < 0 ? i : i + 5}`, `bank${n}`, [x, y, -0.14], [0, turn, 0]));
  }
  rb.joint('star', 'case', from(STAR, CASE));
  for (let m = 0; m < MANUALS; m++)
    for (let o = 0; o < OCTAVES; o++)
      for (let h = 0; h < 2; h++)
        rb.joint(`k${m}${o}${h}`, 'case', ...on(octaveAngle(o), ROW.r - m * ROW.back - ROW.depth, ROW.y + m * ROW.up, CASE));
  CHESTS.forEach((c, i) => {
    rb.joint(`lung${i}`, 'case', ...on(c.a, i === 1 ? 0.86 : 0.98, (c.y0 + c.y1) / 2, CASE));
    for (let k = 0; k < c.n; k++) rb.joint(`lv${i}${k}`, 'case', ...on(c.a + c.half * ((2 * (k + 0.5)) / c.n - 1), RAD - 0.03, c.y0 + 0.02, CASE));
  });
  for (const k of [1, -1]) {
    const n = k > 0 ? 'R' : 'L';
    const x = HIP[0] * k;
    rb.joint(`th${n}`, 'root', [x, HIP[1], HIP[2]]);
    rb.joint(`sh${n}`, 'root', [x, HIP[1] - THIGH, HIP[2]]);
    rb.joint(`rd${n}`, 'root', [x, ANKLE, HIP[2]]);
    rb.joint(`ft${n}`, 'root', [x, 0, HIP[2]]);
    rb.joint(`so${n}`, `ft${n}`, [0, 0.25, -0.1]);
  }
}

// ---- console -----------------------------------------------------------------------------------
const WOOD = { tint: PAINT.walnut, gloss: 0.8 };
/** Lathe on the horseshoe. */
const ring = (b, mat, profile, a, o = {}) =>
  b.lathe(mat, { profile, arc: a, seg: Math.max(6, Math.round((a[1] - a[0]) * 13)), vseg: 0.5, crease: 0.5, ...WOOD, ...o });
const gilt = { tint: PAINT.gilt, gloss: 1 };
const bead = (b, r, y, a, w = 0.013) => ring(b, 'brass', [[r - 0.01, y - w], [r + w, y - w * 0.5], [r + w, y + w * 0.5], [r - 0.01, y + w]], a, { ...gilt, crease: 1.2 }); // prettier-ignore

function console_(b) {
  const all = arc(-SIDE, SIDE);
  b.bend(squash, () => {
    // plinth
    ring(b, 'walnut', [[1.0, 2.5], [1.3, 2.5], [1.36, 2.53], [1.36, 2.58], [1.31, 2.62], [1.29, 2.66], [1.2, 2.66]], all); // prettier-ignore
    bead(b, 1.35, 2.555, all, 0.014);
    // inside of the wind-chests: black, so that the shutters open on something
    ring(
      b,
      'enamel',
      [
        [0.86, 2.62],
        [0.86, 4.2],
      ],
      all,
      { tint: PAINT.ebony },
    );
    front(b);
    for (const k of [-1, 1]) flank(b, k);
    // shelf on top, all the way round
    ring(
      b,
      'walnut',
      [
        [0.99, 4.6],
        [1.06, 4.63],
        [1.08, 4.68],
        [1.06, 4.72],
        [0.74, 4.74],
      ],
      all,
    );
    bead(b, 1.075, 4.675, all, 0.012);
  });
  for (const k of [-1, 1]) {
    // where the manuals end: carved brackets and a turned post
    round(b, k * (FRONT + 0.06), RAD - 0.02, 3.36, () => {
      scroll(b, { h: 1.24, d: 0.2, w: 0.1 });
      b.box('walnut', { at: [0, -0.72, 0.06], size: [0.13, 0.74, 0.16], bevel: 0.014, ...WOOD });
      b.box('brass', { at: [0, -0.62, -0.022], size: [0.07, 0.52, 0.012], bevel: 0.003, ...gilt });
      b.box('enamel', { at: [0, -0.6, -0.026], size: [0.052, 0.48, 0.012], bevel: 0.003, tint: PAINT.oxblood, gloss: 0.6 });
    });
    round(b, k * (SIDE - 0.02), RAD - 0.03, 2.64, () => {
      b.at({ y: 2.0 }, () => column(b, 2.0, 0.1));
    });
  }
}

/** Four manuals, one over the other, and the rail of stop tabs above them. */
function front(b) {
  const A = arc(-FRONT, FRONT);
  const c = CHESTS[1];
  const open = c.half + 0.02;
  // lower front: solid on either side of the belly chest
  for (const k of [-1, 1]) {
    const a = k < 0 ? arc(-FRONT, -open) : arc(open, FRONT);
    ring(
      b,
      'walnut',
      [
        [1.25, 2.64],
        [1.25, 3.38],
      ],
      a,
    );
    ring(b, 'walnut', [[1.27, 2.78], [1.285, 2.8], [1.285, 3.2], [1.27, 3.22]], a.map((v, i) => v + (i ? -0.07 : 0.07)), { tint: PAINT.dark }); // prettier-ignore
  }
  const line = [[1.24, 3.32], [1.33, 3.36], [1.345, 3.4], [1.32, 3.44], [ROW.r + 0.025, 3.46]]; // prettier-ignore
  for (let m = 0; m < MANUALS; m++) {
    const r = ROW.r - m * ROW.back;
    const y = ROW.y + m * ROW.up;
    line.push([r + 0.025, y - 0.085], [r + 0.025, y - 0.05], [r - ROW.depth, y - 0.05], [r - ROW.depth, y + ROW.up - 0.085]);
  }
  ring(b, 'walnut', line, A, { crease: 0.3 });
  for (let m = 0; m < MANUALS; m++) bead(b, ROW.r - m * ROW.back + 0.022, ROW.y + m * ROW.up - 0.068, A, 0.008);
  bead(b, 1.335, 3.4, A, 0.013);
  // the stop rail leans back over the top manual
  const r0 = 1.03;
  const y0 = ROW.y + MANUALS * ROW.up - 0.02;
  ring(b, 'walnut', [[0.8, y0 - 0.03], [r0, y0 - 0.02], [r0 + 0.02, y0], [r0 - 0.03, y0 + 0.36], [0.9, 4.62]], A, { tint: PAINT.dark }); // prettier-ignore
  const colours = [PAINT.cream, PAINT.cream, PAINT.oxide, PAINT.cream, PAINT.ochre, PAINT.ochre, PAINT.cream, PAINT.ebony, PAINT.celadon];
  for (let row = 0; row < 2; row++) {
    const n = 25;
    for (let i = 0; i < n; i++) {
      const a = lerp(-FRONT + 0.07, FRONT - 0.07, i / (n - 1));
      const t = Math.PI - a;
      const r = r0 + 0.016 - row * 0.026;
      const y = y0 + 0.05 + row * 0.155;
      const down = (i * 7 + row * 5) % 11 < 3;
      const o = {
        at: [Math.sin(t) * r, y, Math.cos(t) * r],
        rot: [down ? 0.42 : 0.1, a * -1, 0],
        size: [0.046, 0.1, 0.014],
        tint: colours[(Math.floor(i / 2.8) + row * 4) % 9],
      };
      b.box('enamel', { ...o, bevel: b.lod < 1 ? 0 : 0.004, skip: 'z+', gloss: 0.5 });
    }
  }
}

/** One side: a tall chest behind shutters, in a frame. */
function flank(b, k) {
  const c = CHESTS[1 - k];
  const span = (a, z) => (k < 0 ? arc(-z, -a) : arc(a, z));
  const a0 = Math.abs(c.a) - c.half - 0.02;
  const a1 = Math.abs(c.a) + c.half + 0.02;
  ring(b, 'walnut', [[1.27, 2.64], [1.27, 4.36]], span(FRONT, a0)); // prettier-ignore
  ring(b, 'walnut', [[1.27, 2.64], [1.27, 4.36]], span(a1, SIDE)); // prettier-ignore
  const A = span(FRONT, SIDE);
  ring(b, 'walnut', [[1.2, c.y1], [1.3, c.y1], [1.33, c.y1 + 0.03], [1.31, c.y1 + 0.08], [1.27, c.y1 + 0.1], [1.25, 4.4], [1.14, 4.54], [0.99, 4.61]], A); // prettier-ignore
  bead(b, 1.32, c.y1 + 0.045, A, 0.012);
  bead(b, 1.245, 4.41, A, 0.01);
}

// ---- the glass bay -------------------------------------------------------------------------------
const bayPlan = (p) => {
  p.z = p.z * GLASS.deep + GLASS.z;
};
function bay(b) {
  const G = GLASS;
  const A = [Math.PI - 1.75, Math.PI + 1.75];
  b.bend(bayPlan, () => {
    ring(b, 'brass', [[G.r - 0.03, G.y0 - 0.02], [G.r + 0.035, G.y0 - 0.01], [G.r + 0.035, G.y0 + 0.03], [G.r - 0.03, G.y0 + 0.045]], A, { ...gilt, tint: TINT.brass, seg: 34 }); // prettier-ignore
    ring(
      b,
      'enamel',
      [
        [0, SEAT[1] - 0.01],
        [G.r, SEAT[1] - 0.01],
        [G.r, G.y0],
      ].reverse(),
      A,
      { tint: PAINT.ebony, seg: 20 },
    );
    for (let i = 0; i < 8; i++) {
      const a = lerp(A[0] + 0.02, A[1] - 0.02, i / 7);
      const at = (y) => [Math.sin(a) * G.r, y, Math.cos(a) * G.r];
      b.tube('brass', { path: [at(G.y0), at(G.y1)], r: 0.017, bend: 0, radial: 6, seg: 9, tint: TINT.brass });
    }
  });
  // behind him, buttoned leather; over him, a dark ceiling with two lamps
  const spots = [];
  for (let r = 0; r < 5; r++) for (let c = 0; c < 5 - (r % 2); c++) spots.push([-0.48 + (r % 2) * 0.12 + c * 0.24, -0.46 + r * 0.23]);
  b.at({ y: 5.3, z: 0.5, rx: -Math.PI / 2 }, () => {
    b.bend(tufts(spots, { r: 0.15, depth: 0.035, top: 0.02 }), () => b.box('leather', { size: [1.24, 0.08, 1.2], bevel: 0.02, seg: b.lod < 1 ? 0.3 : 0.062, skip: 'y-', tint: [0.022, 0.062, 0.05], gloss: 0.8 })); // prettier-ignore
    if (b.lod >= 1) for (const [x, z] of spots) rivet(b, [x, 0.048, z], 0.016, null, PAINT.gilt);
  });
  b.box('walnut', { at: [0, G.y0 - 0.02, 0.56], size: [1.42, G.y1 - G.y0 + 0.04, 0.1], bevel: 0.02, ...WOOD });
  for (const s of [-1, 1]) {
    b.box('brass', { at: [s * 0.64, G.y0, 0.5], size: [0.03, G.y1 - G.y0, 0.05], bevel: 0.008, ...gilt });
    b.at({ x: s * 0.5, y: 5.66, z: 0.3 }, () => {
      b.sphere('glowing', { at: [0, -0.062, 0], r: 0.062, seg: 14, rings: 8, tint: TINT.lamp, power: 1.5 });
      b.cyl('brass', { at: [0, 0.05, 0], r: 0.03, h: 0.05, seg: 10, bevel: 0.008, tint: TINT.brass });
      b.tube('brass', { path: [[0, 0.08, 0], [0, 0.17, 0], [0, 0.17, 0.2]], r: 0.012, bend: 0.05, radial: 6, tint: TINT.brass }); // prettier-ignore
    });
  }
  desk(b);
}
/** What he plays: two short manuals with their backs to the glass, a row of footlights along the top, and his music. */
function desk(b) {
  const y = SEAT[1] + 0.7;
  b.box('walnut', { at: [0, y - 0.28, -0.42], size: [0.86, 0.26, 0.2], bevel: 0.02, ...WOOD });
  b.box('brass', { at: [0, y - 0.21, -0.523], size: [0.66, 0.12, 0.012], bevel: 0.004, ...gilt });
  b.box('enamel', { at: [0, y - 0.195, -0.527], size: [0.63, 0.09, 0.012], bevel: 0.004, tint: PAINT.oxblood, gloss: 0.6 });
  for (let m = 0; m < 2; m++)
    b.at({ y: y + m * 0.055, z: -0.42 + 0.04 - m * 0.075, ry: Math.PI }, () => {
      for (const h of [0, 1]) for (const x of [-0.27, 0, 0.27]) b.at({ x, z: 0.0 }, () => octave(b, { w: 0.265, depth: 0.12, half: h }));
      b.box('walnut', { at: [0, -0.06, -0.06], size: [0.84, 0.04, 0.13], bevel: 0.006, ...WOOD });
    });
  for (let i = 0; i < 7; i++)
    b.sphere('glowing', { at: [(i - 3) * 0.115, y - 0.012, -0.5], r: 0.021, seg: 8, rings: 5, tint: TINT.lamp, power: 2.2 });
}

/** Cornice, broken pediment, and the three pipes of the Vergers over the door. */
function crown(b) {
  const G = GLASS;
  const y = G.y1;
  const A = [Math.PI - 1.78, Math.PI + 1.78];
  b.bend(bayPlan, () => {
    ring(b, 'walnut', [[0, y + 0.005], [G.r - 0.02, y], [G.r + 0.04, y + 0.02], [G.r + 0.05, y + 0.06], [G.r + 0.13, y + 0.1], [G.r + 0.15, y + 0.15], [G.r + 0.1, y + 0.19], [0.3, y + 0.24], [0, y + 0.24]], A, { seg: 34 }); // prettier-ignore
    bead(b, G.r + 0.045, y + 0.04, A, 0.011);
    bead(b, G.r + 0.14, y + 0.14, A, 0.014);
    // dentils
    for (let i = 0; i < 27; i++) {
      const a = lerp(A[0] + 0.05, A[1] - 0.05, i / 26);
      b.box('brass', {
        at: [Math.sin(a) * (G.r + 0.075), y + 0.058, Math.cos(a) * (G.r + 0.075)],
        ry: a,
        size: [0.038, 0.034, 0.04],
        bevel: 0,
        skip: 'z- y+',
        ...gilt,
      });
    }
  });
  // the two halves of the pediment curl up to the star
  for (const s of [-1, 1]) {
    const top = [[0.74, 0.0], [0.74, 0.05], [0.6, 0.1], [0.44, 0.2], [0.33, 0.34], [0.27, 0.42], [0.2, 0.43], [0.165, 0.37], [0.19, 0.31], [0.24, 0.32]]; // prettier-ignore
    let shape = [...top, [0.23, 0.2], [0.22, 0]];
    shape = shape.map(([x, v]) => [x * s, v]);
    if (s < 0) shape.reverse();
    const at = [0, y + 0.19, -0.5];
    b.extrude('walnut', { at, d: 0.14, center: true, bevel: 0.014, crease: 0.8, shape, ...WOOD });
    b.tube('brass', { path: top.slice(1).map(([x, v]) => [x * s, y + 0.19 + v, -0.575]), r: 0.017, bend: 0, radial: 5, seg: 9, ...gilt });
    b.torus('brass', { at: [s * 0.215, y + 0.19 + 0.37, -0.575], rot: [Math.PI / 2, 0, 0], R: 0.036, r: 0.014, seg: 12, tubeSeg: 5, ...gilt });
  }
  // the bearing the star turns on, and a finial at each end
  b.cyl('brass', { at: [0, STAR[1], STAR[2] + 0.16], rot: [-Math.PI / 2, 0, 0], r: 0.03, h: 0.18, seg: 10, bevel: 0, tint: TINT.brass });
  b.box('walnut', { at: [0, y + 0.2, -0.38], size: [0.12, STAR[1] - y - 0.12, 0.09], bevel: 0.014, ...WOOD });
  for (const s of [-1, 1])
    b.lathe('brass', { at: [s * 0.83, y + 0.18, -0.2], profile: [[0.06, 0], [0.065, 0.02], [0.03, 0.05], [0.035, 0.08], [0.075, 0.13], [0.06, 0.19], [0.02, 0.235], [0.012, 0.28], [0, 0.29]], seg: 14, crease: 0.9, vseg: 99, ...gilt }); // prettier-ignore
}

// ---- behind -------------------------------------------------------------------------------------
function back(b) {
  const z = 0.42;
  b.box('walnut', { at: [0, 2.52, z], size: [2.36, 2.2, 0.12], bevel: 0.02, seg: 0.8, tint: PAINT.dark, gloss: 0.9 });
  for (const s of [-1, 1])
    for (const [y, h] of [
      [2.7, 0.86],
      [3.7, 0.86],
    ])
      // prettier-ignore
      b.box('walnut', { at: [s * 0.78, y, z + 0.065], size: [0.62, h, 0.03], bevel: 0.012, ...WOOD });
  // the blower, and the trunks that feed the pipes
  b.at({ x: 0, y: 3.0, z: z + 0.06 }, () => {
    b.lathe('brass', { rot: [Math.PI / 2, 0, 0], profile: [[0.4, 0], [0.42, 0.04], [0.4, 0.12], [0.33, 0.16], [0.31, 0.13]], seg: 28, crease: 0.7, vseg: 99, tint: TINT.brass }); // prettier-ignore
    for (let i = 0; i < 9; i++) {
      const a = (TAU * i) / 9;
      b.box('steel', {
        at: [Math.sin(a) * 0.17, Math.cos(a) * 0.17, 0.07],
        rot: [0.5, 0, -a],
        size: [0.09, 0.27, 0.012],
        center: true,
        bevel: 0,
        tint: TINT.steel,
      });
    }
    b.sphere('brass', { at: [0, -0.07, 0.09], r: 0.07, seg: 14, rings: 7, tint: TINT.brass });
  });
  for (const s of [-1, 1]) b.tube('brass', { path: [[s * 0.42, 3.0, z + 0.12], [s * 0.95, 3.0, z + 0.16], [s * 0.95, 3.72, z + 0.14], [s * 0.4, 3.95, z + 0.2]], r: 0.09, bend: 0.2, radial: 12, tint: TINT.brassOld }); // prettier-ignore
  b.cyl('brass', { at: [0, FAN[1], z + 0.05], rot: [Math.PI / 2, 0, 0], r: 0.16, h: 0.58, seg: 20, bevel: 0.02, tint: TINT.brass });
}

const COATS = [
  [PAINT.cream, PAINT.oxide, PAINT.cream, PAINT.bottle, PAINT.cream],
  [PAINT.bottle, PAINT.cream, PAINT.bottle, PAINT.cream, PAINT.bottle],
  [PAINT.cream, PAINT.celadon, PAINT.cream, PAINT.oxide, PAINT.cream],
  [PAINT.oxide, PAINT.cream, PAINT.oxide, PAINT.cream, PAINT.oxide],
];
/** Three pipes of the fan. In the frame of the pivot they all turn about, pointing straight up. */
function rank(b, i) {
  const c = Math.abs(i - 3);
  const start = 0.98;
  const long = [2.92, 2.62, 2.2, 1.72][c];
  [
    [-0.066, 0.16, -0.34, COATS[(c + 1) % 4]],
    [0.066, 0.16, -0.34, COATS[(c + 1) % 4]],
    [0, 0.0, 0, COATS[c % 4]],
  ].forEach(([turn, z, less, coat], n) => {
    const r = n === 2 ? 0.112 - c * 0.008 : 0.088 - c * 0.006;
    b.at({ x: Math.sin(turn) * start, y: Math.cos(turn) * start, z: z - 0.02, rz: -turn }, () => {
      pipe(b, { r, len: long + less, coat, seg: 14, mouth: 0.36 });
      b.tube('brass', { path: [[0, 0.03, 0], [0, -0.55, 0]], r: 0.02, bend: 0, radial: 6, seg: 9, tint: TINT.brass }); // prettier-ignore
    });
  });
  // a gilded comb keeps them apart
  b.box('walnut', { at: [0, start + 0.86, 0.11], size: [0.44, 0.08, 0.05], bevel: 0.012, ...WOOD });
  b.box('brass', { at: [0, start + 0.88, 0.138], size: [0.44, 0.03, 0.012], bevel: 0.003, ...gilt });
  b.box('brass', { at: [0, 0.1, 0.0], size: [0.1, 0.5, 0.03], bevel: 0.008, tint: TINT.brassOld });
}

/** A turntable of trumpets on each shoulder, under an epaulette. k: 1 right, -1 left. */
function shoulder(b, k) {
  b.lathe('walnut', { at: [0, -0.34, 0], profile: [[0.12, -0.12], [0.2, -0.08], [0.22, 0], [0.26, 0.05], [0.26, 0.1], [0.12, 0.13]], seg: 22, crease: 0.6, vseg: 99, ...WOOD }); // prettier-ignore
  b.torus('brass', { at: [0, -0.265, 0], R: 0.262, r: 0.016, seg: 22, tubeSeg: 5, ...gilt });
  // wind-chest they all stand on
  b.at({ y: -0.24, z: 0.02 }, () => {
    b.box('walnut', { at: [0, 0, 0], size: [0.94, 0.26, 0.3], bevel: 0.03, ...WOOD });
    b.box('walnut', { at: [0, 0.25, 0.02], size: [0.56, 0.24, 0.26], bevel: 0.03, ...WOOD });
    for (const s of [-1, 1])
      b.cyl('brass', { at: [s * 0.47, 0.13, 0], rot: [0, 0, (s * -Math.PI) / 2], r: 0.1, h: 0.03, seg: 16, bevel: 0.01, tint: TINT.brass });
    b.box('brass', { at: [0, 0.028, -0.152], size: [0.86, 0.024, 0.012], bevel: 0.003, ...gilt });
  });
  // epaulette
  b.bend(
    (p) => {
      p.z *= 0.86;
    },
    () => {
      b.lathe('cloth', { at: [0, 0.24, 0.08], profile: [[0.4, 0], [0.37, 0.07], [0.24, 0.13], [0, 0.16]], seg: 24, crease: 1.2, vseg: 99, tint: PAINT.velvet }); // prettier-ignore
      b.torus('brass', { at: [0, 0.24, 0.08], R: 0.4, r: 0.024, seg: 26, tubeSeg: 6, ...gilt });
      const n = b.lod < 1 ? 14 : 30;
      for (let i = 0; i < n; i++) {
        const a = (TAU * i) / n;
        if (Math.cos(a) < -0.86) continue; // clear of the bells
        const s = [Math.sin(a), Math.cos(a)];
        b.tube('cloth', { path: [[s[0] * 0.4, 0.24, s[1] * 0.4 + 0.08], [s[0] * 0.43, 0.16, s[1] * 0.43 + 0.08], [s[0] * 0.425, 0.06 + 0.02 * ((i * 5) % 3), s[1] * 0.425 + 0.08]], r: 0.014, bend: 0, radial: 4, seg: 9, tint: [0.62, 0.4, 0.11] }); // prettier-ignore
      }
    },
  );
  b.sphere('brass', { at: [0, 0.385, 0.07], r: 0.035, seg: 12, rings: 6, ...gilt });
  void k;
}

// ---- hips, pedals, legs -----------------------------------------------------------------------------
function valance(b) {
  swags(b, { R: 1.27, y: 2.52, drop: 0.36, count: 11, arc: arc(-SIDE, SIDE), flat: squash });
}
function pelvis(b) {
  b.box('walnut', { at: [0, -0.24, 0.02], size: [1.1, 0.34, 0.6], bevel: 0.04, ...WOOD });
  b.box('brass', { at: [0, -0.1, -0.285], size: [1.0, 0.03, 0.02], bevel: 0.006, ...gilt });
  b.cyl('brass', { at: [-0.96, -0.1, 0.04], rot: [0, 0, -Math.PI / 2], r: 0.13, h: 1.92, seg: 20, bevel: 0.03, tint: TINT.brassOld });
  b.lathe('iron', { at: [0, 0.05, -0.02], profile: [[0.4, 0], [0.42, 0.03], [0.42, 0.12], [0.36, 0.16], [0.3, 0.16]], seg: 28, crease: 0.6, vseg: 99, tint: TINT.gun }); // prettier-ignore
  b.box('walnut', { at: [0, -0.03, -0.55], size: [1.2, 0.08, 0.12], bevel: 0.014, ...WOOD });
}
function pedal(b, i) {
  const sharp = [1, 3, 5, 7].includes(i);
  const L = sharp ? 0.5 : 0.78;
  b.box('walnut', { at: [0, -L, 0], size: [0.07, L, 0.055], bevel: 0.012, tint: sharp ? PAINT.ebony : [0.34, 0.2, 0.09], gloss: sharp ? 0.5 : 0.8 });
  b.box('walnut', {
    at: [0, -L - 0.01, -0.03],
    size: [0.074, sharp ? 0.2 : 0.09, 0.05],
    bevel: 0.014,
    tint: sharp ? PAINT.ebony : [0.34, 0.2, 0.09],
    gloss: 0.6,
  });
  b.cyl('brass', { at: [-0.045, -0.02, 0], rot: [0, 0, -Math.PI / 2], r: 0.018, h: 0.09, seg: 8, bevel: 0, tint: TINT.brass });
}
function thigh(b) {
  column(b, THIGH, 0.27);
  for (const s of [-1, 1])
    b.cyl('brass', { at: [s * 0.05, 0, 0], rot: [0, 0, (s * -Math.PI) / 2], r: 0.27, h: 0.14, seg: 26, bevel: 0.03, tint: TINT.brass });
  for (const s of [-1, 1])
    b.cyl('walnut', { at: [s * 0.185, 0, 0], rot: [0, 0, (s * -Math.PI) / 2], r: 0.17, h: 0.03, seg: 22, bevel: 0.012, grain: 'x', ...WOOD });
  for (const s of [-1, 1]) b.sphere('brass', { at: [s * 0.2, -0.05, 0], r: 0.05, seg: 12, rings: 6, ...gilt });
}
function cylinder(b) {
  const L = SHIN;
  b.sphere('brass', { at: [0, -0.2, 0], r: 0.2, seg: 24, rings: 11, tint: TINT.brass });
  for (const s of [-1, 1])
    b.cyl('steel', { at: [s * 0.13, 0, 0], rot: [0, 0, (s * -Math.PI) / 2], r: 0.11, h: 0.09, seg: 18, bevel: 0.016, tint: TINT.steel });
  b.lathe('brass', { profile: [[0.14, -L * 0.7], [0.2, -L * 0.7], [0.215, -L * 0.67], [0.2, -L * 0.62], [0.178, -L * 0.6], [0.178, -L * 0.34], [0.2, -L * 0.32], [0.2, -L * 0.27], [0.178, -L * 0.25], [0.165, -0.16], [0.1, -0.1]], seg: 24, crease: 0.6, vseg: 99, tint: TINT.brass }); // prettier-ignore
  for (let i = 0; i < 6; i++) {
    const a = (TAU * i) / 6;
    b.tube('steel', { path: [[Math.sin(a) * 0.19, -L * 0.3, Math.cos(a) * 0.19], [Math.sin(a) * 0.19, -L * 0.66, Math.cos(a) * 0.19]], r: 0.012, bend: 0, radial: 5, seg: 9, tint: TINT.gun }); // prettier-ignore
  }
}
/** The polished rod. Origin at the ankle, +y up into the cylinder. */
function rod(b) {
  b.cyl('steel', { at: [0, 0.03, 0], r: 0.105, h: 0.74, seg: 20, bevel: 0.01, tint: [0.72, 0.72, 0.7], gloss: 0.5 });
  b.sphere('brass', { at: [0, -0.15, 0], r: 0.15, seg: 20, rings: 9, tint: TINT.brass });
  b.torus('rubber', { at: [0, 0.16, 0], R: 0.11, r: 0.03, seg: 18, tubeSeg: 6, tint: [0.03, 0.03, 0.03] });
}
/** What the shoe rocks in: an iron tray on rubber feet, and the bridge that carries the leg. */
function frame(b) {
  b.box('iron', { at: [0, 0.05, -0.08], size: [0.5, 0.09, 1.02], bevel: 0.025, tint: TINT.gun });
  for (const x of [-0.19, 0.19])
    for (const z of [-0.5, 0.32]) b.cyl('rubber', { at: [x, 0, z], r: 0.075, h: 0.06, seg: 14, bevel: 0.014, tint: [0.03, 0.03, 0.03] });
  for (const s of [-1, 1]) {
    b.extrude('iron', { at: [s * 0.36, 0, 0.02], rot: [0, Math.PI / 2, 0], d: 0.045, center: true, bevel: 0.012, tint: TINT.gun, shape: [[-0.26, 0.05], [0.26, 0.05], [0.12, 0.42], [0.06, 0.48], [-0.06, 0.48], [-0.12, 0.42]] }); // prettier-ignore
    b.cyl('brass', { at: [s * 0.335, 0.25, -0.1], rot: [0, 0, (s * -Math.PI) / 2], r: 0.045, h: 0.075, seg: 14, bevel: 0.012, tint: TINT.brass });
  }
  b.box('iron', { at: [0, 0.4, 0.02], size: [0.76, 0.085, 0.16], bevel: 0.02, tint: TINT.gun });
  for (const x of [-0.28, 0.28]) rivet(b, [x, 0.485, 0.02], 0.024, null, TINT.brass);
}

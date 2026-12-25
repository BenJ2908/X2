// The solid parts of the strobe: a drum hung between the tines of a brass fork, on a column, with the peg of one string
// where the tines meet. Pure shapes, no behaviour: strobe.js puts them together and makes them move.
//
// Three frames, all in metres with y up and +z toward the person using it:
//   stand   on the floor, under the drum                     column()
//   fork    the middle of the drum; the column holds it      fork(), key()
//   drum    the same point, tipped back to face the eyes     drum(), leaf(), bridge()
import { ModelBuilder } from '../../gfx/builder.js';
import { occlude } from '../../gfx/guns/rig.js';
import { C, block, rod, screw, soften, spindle, turn } from '../../gfx/guns/shapes.js';
import { GUNS } from '../../gfx/guns.js';
import { TAU } from '../../core/util.js';

/** How high the middle of the drum stands, and everything measured from it. */
export const EYE = 1.4;
export const R = {
  disc: 0.166, // the slotted disc
  split: 0.107, // between the rough rings and the fine ones
  hub: 0.048,
  dial: 0.2, // outside edge of the printed ring
  rim: 0.224, // outside edge of the brass
  fork: 0.252, // middle of a tine
};
export const PEG = { y: -0.316, z: 0.056, pitch: 0.17 }; // where the key goes on, and how far it is tipped up toward you
export const KEY = { s: 1.14, socket: 0.0996, bar: 0.262 }; // how much bigger than the one on your belt; its own measurements
/** Leaves of the two shutters: how many, and the radii they cover. The top 18 degrees are under the bridge. */
export const LEAVES = [
  { n: 24, r0: 0.1105, r1: 0.1645 },
  { n: 20, r0: 0.0505, r1: 0.1035 },
];
export const PARK = (9 * Math.PI) / 180;

/** Names the close-up finish of the gun makers in the fourth material channel (see src/gfx/guns/rig.js). */
const FINISH = { walnut: -1, enamel: -2, brass: -3, steel: -4, leather: -5, iron: -6 };
export class Fine extends ModelBuilder {
  constructor(o) {
    super(o);
    this.fine = true;
  }
  _ex4(mat, o) {
    super._ex4(mat, o);
    if (FINISH[mat] && o.finish !== false) this._ex[3] = FINISH[mat];
  }
}
const cache = new Map();
/** Build a part once and share it. ao: size of the grid used to darken the corners, in metres (0 for none). */
export function part(key, build, ao = 0.008) {
  let g = cache.get(key);
  if (!g) {
    const b = new Fine();
    build(b);
    g = b.geometry();
    if (ao) occlude(g, { cell: ao, power: 0.8 });
    cache.set(key, g);
  }
  return g;
}

const FACE = [Math.PI / 2, 0, 0]; // turns a lathe to face you: profile is then [radius, toward you]
/** Turned piece facing you. */
const front = (b, mat, profile, o = {}) => b.lathe(mat, { crease: 0.5, seg: 48, vseg: 9, ...o, rot: FACE, profile });

// ---- stand --------------------------------------------------------------------------------------------------------
/** Foot and fluted column, up to the gearbox. */
export function column(b, step = 0.13) {
  const top = EYE - 0.375;
  b.lathe('iron', { tint: 'soot', seg: 32, crease: 0.4, profile: [[0.2, step], [0.2, step + 0.022], [0.188, step + 0.032], [0.12, step + 0.046], [0.104, step + 0.07], [0.1, step + 0.12], [0.076, step + 0.15]] }); // prettier-ignore
  for (let i = 0; i < 6; i++) {
    const a = (TAU * (i + 0.5)) / 6;
    b.cyl('brass', { at: [Math.cos(a) * 0.166, step + 0.026, Math.sin(a) * 0.166], r: 0.014, h: 0.02, seg: 6, bevel: 0.004 });
  }
  if (step > 0) b.cyl('iron', { r: 0.06, h: step, tint: 'soot', caps: false, seg: 12 });
  const y0 = step + 0.15;
  const y1 = top - 0.07;
  // fluted shaft: a star of shallow grooves drawn in to the neck
  const n = 14;
  const pos = [];
  const nor = [];
  const uv = [];
  const idx = [];
  const rows = 6;
  const per = 6;
  const W = n * per + 1;
  for (let j = 0; j <= rows; j++) {
    const v = j / rows;
    const r = 0.066 - 0.018 * Math.pow(v, 0.8);
    for (let i = 0; i < W; i++) {
      const a = (TAU * i) / (n * per);
      const f = ((i % per) / per) * 2 - 1;
      const dip = 0.0075 * (1 - f * f);
      const d = (0.0075 * 2 * f * 2) / (TAU / n) / r; // slope of the groove
      const l = Math.hypot(1, d);
      const s = Math.sin(a);
      const c = Math.cos(a);
      pos.push(s * (r - dip), y0 + (y1 - y0) * v, c * (r - dip));
      nor.push((s - c * d) / l, 0.02, (c + s * d) / l);
      uv.push(a, v);
      if (i && j) idx.push((j - 1) * W + i - 1, (j - 1) * W + i, j * W + i, (j - 1) * W + i - 1, j * W + i, j * W + i - 1);
    }
  }
  b.mesh('enamel', { tint: 'cream', pos, nor, uv, idx, finish: false });
  const ring = (y, r, h) => b.lathe('brass', { at: [0, y, 0], seg: 28, crease: 0.9, profile: [[r, 0], [r + 0.008, 0.004], [r + 0.011, h / 2], [r + 0.008, h - 0.004], [r, h]] }); // prettier-ignore
  ring(y0 - 0.012, 0.07, 0.03);
  ring(y0 + (y1 - y0) * 0.72, 0.05, 0.018);
  // capital that turns under the gearbox
  b.lathe('brass', { at: [0, y1, 0], seg: 28, crease: 0.5, profile: [[0.047, 0], [0.056, 0.008], [0.056, 0.02], [0.046, 0.028], [0.046, 0.04], [0.064, 0.056], [0.064, 0.07], [0, 0.07]] }); // prettier-ignore
}

// ---- fork -------------------------------------------------------------------------------------------------------
/** The fork itself, its two lamp cups, the gearbox with the peg, and the horn that listens to the string. */
export function fork(b) {
  const h = 0.196;
  const w = 0.0125;
  const ro = R.fork + w;
  const ri = R.fork - w;
  const shape = [];
  const n = 26;
  // round the outside from the left tip to the right one, then back along the inside
  for (let i = 0; i <= n; i++) {
    const a = Math.PI + (Math.PI * i) / n;
    if (!i) shape.push([-ro, h]);
    shape.push([Math.cos(a) * ro, Math.sin(a) * ro]);
    if (i === n) shape.push([ro, h]);
  }
  for (let i = n; i >= 0; i--) {
    const a = Math.PI + (Math.PI * i) / n;
    if (i === n) shape.push([ri, h]);
    shape.push([Math.cos(a) * ri, Math.sin(a) * ri]);
    if (!i) shape.push([-ri, h]);
  }
  b.extrude('brass', { at: [0, 0, -0.034], tint: C.brass, shape, d: 0.036, center: true, bevel: 0.005, crease: 0.5 });
  for (const s of [-1, 1]) {
    // cup for the lamp on the end of each tine
    b.lathe('brass', { at: [s * R.fork, h - 0.004, -0.034], tint: C.gilt, seg: 20, crease: 0.6, profile: [[0.014, 0], [0.021, 0.004], [0.021, 0.012], [0.013, 0.02], [0.016, 0.028], [0.026, 0.036], [0.0275, 0.044], [0.024, 0.044], [0.012, 0.036]] }); // prettier-ignore
    // trunnion: pin through the tine, and a milled nut outside it
    const nut = [[0, 0], [0.026, 0], [0.028, 0.003], [0.028, 0.016], [0.026, 0.019], [0.014, 0.022], [0.013, 0.03], [0, 0.032]]; // prettier-ignore
    b.lathe('brass', { at: [s * (R.fork + w), 0, -0.034], rot: [0, 0, -s * (Math.PI / 2)], tint: C.gilt, seg: 22, crease: 0.5, profile: nut });
    for (let i = 0; i < 16; i++) {
      const a = (TAU * i) / 16;
      block(b, 'brass', [s * (R.fork + w + 0.0095), Math.cos(a) * 0.028, -0.034 + Math.sin(a) * 0.028],
        [0.011, 0.0032, 0.003], { rx: a, tint: C.brass, bevel: 0.0006 });
    }
    rod(b, 'steel', [s * 0.205, 0, -0.034], [s * (R.fork - w), 0, -0.034], 0.012, { n: 14, tint: C.nickel });
  }
  gearbox(b);
  horn(b);
}
/** Cast box where the tines meet. The peg of the string comes out of the front of it. */
function gearbox(b) {
  const y = PEG.y;
  b.box('enamel', { at: [0, y - 0.052, -0.03], size: [0.15, 0.104, 0.11], tint: C.green, bevel: 0.014 });
  b.box('brass', { at: [0, y - 0.042, 0.024], size: [0.128, 0.084, 0.008], tint: C.brass, bevel: 0.0024 });
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) screw(b, [sx * 0.054, y + sy * 0.032, 0.028], [0, 0, 1], 0.005);
  b.lathe('brass', { at: [0, y + 0.048, -0.034], seg: 24, tint: C.brass, crease: 0.5,
    profile: [[0.05, 0], [0.05, 0.006], [0.034, 0.012], [0.026, 0.026]] });
  // ears that cover the ends of the box, like the cheeks of a clock
  for (const s of [-1, 1])
    b.lathe('brass', { at: [s * 0.072, y, -0.03], rot: [0, 0, -s * (Math.PI / 2)], seg: 24, tint: C.brass, crease: 0.5, profile: [[0.04, 0], [0.04, 0.005], [0.034, 0.009], [0.012, 0.011], [0.012, 0.018], [0, 0.02]] }); // prettier-ignore
  b.at({ y, z: 0.028, rx: -PEG.pitch }, () => {
    front(b, 'steel', [[0.034, -0.012], [0.034, 0.004], [0.031, 0.008], [0.022, 0.009], [0.02, 0.014], [0.0135, 0.015]], { seg: 26, tint: C.nickel }); // prettier-ignore
    b.box('steel', { at: [0, -0.0095, 0.03], size: [0.019, 0.019, 0.05], tint: C.steel, bevel: 0.002 });
  });
}
/** Brass horn on the back of the drum, turned toward the string. */
function horn(b) {
  const path = [[0.05, 0.03, -0.13], [0.06, 0.05, -0.2], [0.17, 0.2, -0.235], [0.24, 0.27, -0.25]]; // prettier-ignore
  b.tube('brass', { path, r: 0.017, tint: C.brass, bend: 0.07, radial: 14, seg: 0.05 });
  for (const p of [path[0], path[2]]) b.sphere('brass', { at: [p[0], p[1] - 0.021, p[2]], r: 0.021, seg: 14, rings: 8, tint: C.gilt });
  const bell = [[0.0165, 0], [0.02, 0.03], [0.028, 0.07], [0.045, 0.11], [0.075, 0.142], [0.108, 0.158], [0.114, 0.161], [0.116, 0.166], [0.11, 0.166], [0.072, 0.148], [0.04, 0.114], [0.02, 0.06]]; // prettier-ignore
  b.lathe('brass', { at: path[3], rot: [-1.2, 0.95, 0], seg: 34, tint: C.brass, crease: 0.8, profile: bell });
}

// ---- drum -------------------------------------------------------------------------------------------------------
/** Case and brass rim. Its front face is left open: the disc, the printed ring and the glass go there. */
export function drum(b) {
  const t = { tint: C.green, seg: 56 };
  front(b, 'enamel', [[0, -0.128], [0.06, -0.126], [0.128, -0.112], [0.176, -0.086], [0.196, -0.052], [0.2, -0.024]], { ...t, crease: 1.2 });
  front(b, 'brass', [[0.2, -0.03], [0.208, -0.028], [0.21, -0.022], [0.21, -0.012], [0.214, -0.006], [R.rim, -0.002], [R.rim + 0.002, 0.004], [R.rim + 0.002, 0.017], [R.rim - 0.002, 0.024], [0.216, 0.0285], [0.208, 0.0275], [0.203, 0.022], [0.2015, 0.012], [0.2015, 0.004]], { tint: C.brass, seg: 64, crease: 0.55 }); // prettier-ignore
  // milled edge
  const n = 72;
  for (let i = 0; i < n; i++) {
    const a = (TAU * i) / n;
    block(b, 'brass', [Math.sin(a) * (R.rim + 0.0022), Math.cos(a) * (R.rim + 0.0022), 0.0105],
      [0.0072, 0.004, 0.011], { rz: -a, tint: C.gilt, bevel: 0.0012 });
  }
  for (let i = 0; i < 6; i++) {
    const a = (TAU * (i + 0.5)) / 6;
    screw(b, [Math.sin(a) * 0.2125, Math.cos(a) * 0.2125, 0.0285], [0, 0, 1], 0.0052);
  }
  // well the disc sits in, and the hoops between its rings
  front(b, 'iron', [[R.disc + 0.0005, -0.004], [R.disc + 0.0005, 0.0125], [0.1705, 0.0135]], { tint: 'soot', seg: 64 });
  const hoop = (r, w, z) => front(b, 'brass', [[r + w / 2, -0.002], [r + w / 2, z - 0.001], [r + w / 2 - 0.001, z], [r - w / 2 + 0.001, z], [r - w / 2, z - 0.001], [r - w / 2, -0.002]], { tint: C.gilt, seg: 64, crease: 0.5 }); // prettier-ignore
  hoop(0.1372, 0.0022, 0.0022);
  hoop(R.split, 0.0056, 0.0145);
  hoop(0.0775, 0.002, 0.0022);
  front(b, 'brass', [[R.hub + 0.002, -0.002], [R.hub + 0.002, 0.012], [R.hub - 0.001, 0.0155], [0.041, 0.0165], [0.039, 0.0145]], { tint: C.gilt, seg: 40, crease: 0.4 }); // prettier-ignore
  // hatch and hinge on top, where the lamp is changed
  b.box('brass', { at: [0, 0.199, -0.06], size: [0.07, 0.012, 0.05], tint: C.brass, bevel: 0.003 });
}
/** The cock that covers the parked leaves, from the rim to the hub, as on the back of a watch. */
export function bridge(b) {
  const r0 = 0.043;
  const r1 = 0.1795;
  const half = (r) => Math.sin(PARK) * r + 0.0016;
  const side = [];
  for (const r of [0.056, 0.08, R.split - 0.006, R.split + 0.006, 0.14, 0.166]) side.push([half(r) + (Math.abs(r - R.split) < 0.01 ? 0.0025 : 0), r]);
  const shape = [[0.009, r0], ...side, [0.0235, r1 - 0.004], [0.018, r1], [-0.018, r1], [-0.0235, r1 - 0.004], ...[...side].reverse().map(([x, y]) => [-x, y]), [-0.009, r0]]; // prettier-ignore
  b.extrude('brass', { at: [0, 0, 0.0125], shape: soften(shape, 0.002, 1), d: 0.0052, bevel: 0.0014, tint: C.gilt, crease: 0.5, back: false });
  for (const y of [0.0555, 0.172]) screw(b, [0, y, 0.0177], [0, 0, 1], 0.0048);
  // index: a small red pip, always at true
  b.extrude('enamel', { at: [0, 0, 0.0177], shape: [[-0.0062, 0.1515], [0, 0.1385], [0.0062, 0.1515]], d: 0.0012, bevel: 0.0004, tint: C.wax });
}
/** One leaf of a shutter, standing at the top. It is turned round the middle of the disc. */
export function leaf(b, i) {
  const { n, r0, r1 } = LEAVES[i];
  const half = ((TAU - PARK * 2) / n / 2) * 1.07;
  const shape = [];
  const k = 4;
  for (let q = 0; q <= k; q++) shape.push([Math.sin(-half + (2 * half * q) / k) * r0, Math.cos(-half + (2 * half * q) / k) * r0]);
  for (let q = k; q >= 0; q--) shape.push([Math.sin(-half + (2 * half * q) / k) * r1, Math.cos(-half + (2 * half * q) / k) * r1]);
  b.extrude('brass', { shape, d: 0.0011, bevel: 0.0003, tint: C.brass, back: false, crease: 0.3, gloss: 0.8 });
  // a rolled bead on the edge that leads
  const a = half * 0.93;
  rod(b, 'brass', [Math.sin(a) * (r0 + 0.002), Math.cos(a) * (r0 + 0.002), 0.0014],
    [Math.sin(a) * (r1 - 0.002), Math.cos(a) * (r1 - 0.002), 0.0014], 0.0011, { n: 6, tint: C.gilt });
}

// ---- small things -------------------------------------------------------------------------------------------------
/** The pitch key, a size up, with its socket at the origin and the cross-bar out toward you. */
export function key(b) {
  // the gun makers build it pointing away from you; here you stand at the other end
  b.at({ z: KEY.socket * KEY.s, ry: Math.PI, s: KEY.s }, () => GUNS.key.body(b));
}
/** Milk-glass lamp for the end of a tine. */
export const globe = (b) => b.sphere('glowing', { r: 0.027, at: [0, 0, 0], seg: 20, rings: 14, power: 1, tint: 0xffe2b0, sy: 1.08 });
export { C, block, rod, spindle, turn };

/** Ivory and white gloves burn out under a strong lamp. Keep the colour and the direction of the light, but no more than this of it. */
export function shade(u, most) {
  const s = u.uSH.value;
  const k = most / Math.max(s[0].x, s[0].y, s[0].z, 1e-3);
  if (k < 1) for (const c of s) c.multiplyScalar(k);
}

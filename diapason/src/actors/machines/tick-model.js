// The tick: a tufted footstool cushion, a sprung brass trap under it, four footstool legs hung from leaf springs.
// Joints, all children of root so that they can fly apart: pad(eye) jawF jawB, and per leg up0..3 lo0..3.
import { TAU, clamp } from '../../core/util.js';
import { TINT } from './rig.js';
import { coil, facing, rivet, stitchRing, tufts, waxSeal } from './parts.js';

/** Hips on the cushion's frame, and the two bones of a leg. Order: front right, front left, back left, back right. */
export const LEG = { hip: 0.118, y: -0.035, up: 0.165, lo: 0.3 };
export const CORNERS = [
  [1, -1],
  [-1, -1],
  [-1, 1],
  [1, 1],
];
export const PAD_Y = 0.285;
const R = 0.205; // the cushion's
const HOOP = 0.226; // the jaws'

export function buildTick(rb) {
  rb.joint('pad', 'root', [0, PAD_Y, 0]);
  rb.joint('eye', 'pad', [0, 0.018, -0.178]);
  rb.joint('jawF', 'root', [0, PAD_Y - 0.055, 0]);
  rb.joint('jawB', 'root', [0, PAD_Y - 0.055, 0]);
  CORNERS.forEach(([x, z], i) => {
    const h = [x * LEG.hip, PAD_Y + LEG.y, z * LEG.hip];
    rb.joint(`up${i}`, 'root', h);
    rb.joint(`lo${i}`, 'root', [h[0], h[1] - LEG.up, h[2]]);
  });
  rb.on('pad', cushion);
  rb.on('pad', trap);
  rb.on('eye', eye);
  rb.on('jawF', (b) => jaw(b, 1));
  rb.on('jawB', (b) => b.at({ ry: Math.PI }, () => jaw(b, 2)));
  for (let i = 0; i < 4; i++) {
    rb.on(`up${i}`, spring);
    rb.on(`lo${i}`, shin);
  }
  return { ao: { res: 50, reach: 7, floor: null, power: 0.8 } };
}

function cushion(b) {
  const spots = [[0, 0]];
  for (let i = 0; i < 6; i++) spots.push([Math.sin((TAU * i) / 6) * 0.118, Math.cos((TAU * i) / 6) * 0.118]);
  const side = [
    [0.168, -0.048],
    [0.196, -0.036],
    [R + 0.006, -0.012],
    [R + 0.004, 0.012],
    [0.196, 0.034],
  ];
  const top = [];
  for (let i = 0; i <= 13; i++) {
    const t = i / 13;
    top.push([0.194 * (1 - t), 0.036 + 0.046 * Math.sqrt(1 - (1 - t) ** 2.6)]);
  }
  b.bend(tufts(spots, { r: 0.066, depth: 0.042, top: 0.036 }), () =>
    b.lathe('felt', { profile: [...side, ...top], seg: 48, crease: 1.3, tint: TINT.felt, gloss: 1 }),
  );
  b.torus('felt', { at: [0, 0.035, 0], R: 0.197, r: 0.0085, seg: 48, tubeSeg: 7, tint: TINT.feltPale });
  b.torus('felt', { at: [0, -0.04, 0], R: 0.189, r: 0.0085, seg: 40, tubeSeg: 6, tint: TINT.feltDark });
  // the long seam round its middle, and one mended place
  stitchRing(b, (a) => [Math.sin(a) * (R + 0.0055), 0, Math.cos(a) * (R + 0.0055), Math.sin(a), 0, Math.cos(a)], { len: 0.02, gap: 0.013, w: 0.0036 }, 40);
  for (const [x, z] of spots.slice(1))
    b.lathe('felt', {
      at: [x, 0.036, z],
      seg: 12,
      crease: 1.2,
      tint: TINT.feltPale,
      profile: [
        [0.0145, 0],
        [0.016, 0.005],
        [0.012, 0.011],
        [0, 0.0135],
      ],
    });
  b.at({ y: 0.037, ry: 0.4 }, () => waxSeal(b, { r: 0.03, seed: 3 }));
}

/** Under the cushion: the ring everything is bolted to, and the teal pan that sets it off. */
function trap(b) {
  const ring = [
    [0.172, -0.076],
    [0.19, -0.074],
    [0.194, -0.068],
    [0.194, -0.052],
    [0.188, -0.046],
    [0.166, -0.046],
  ];
  b.lathe('brass', { profile: ring, seg: 40, crease: 0.6, tint: TINT.brass });
  b.lathe('iron', {
    seg: 24,
    tint: TINT.gun,
    profile: [
      [0, -0.062],
      [0.174, -0.062],
      [0.174, -0.05],
    ],
  });
  b.lathe('brass', {
    seg: 24,
    crease: 0.8,
    tint: TINT.brassOld,
    profile: [
      [0, -0.094],
      [0.062, -0.094],
      [0.076, -0.088],
      [0.078, -0.076],
      [0.05, -0.066],
    ],
  });
  b.lathe('glowing', {
    seg: 24,
    tint: TINT.teal,
    power: 2.4,
    profile: [
      [0, -0.099],
      [0.046, -0.098],
      [0.054, -0.093],
    ],
  });
  for (let i = 0; i < 4; i++) {
    const a = (TAU * i) / 4;
    b.box('brass', { at: [Math.sin(a) * 0.12, -0.078, Math.cos(a) * 0.12], ry: a, size: [0.014, 0.01, 0.11], bevel: 0.002, tint: TINT.brass });
  }
  for (let i = 0; i < 12; i++) {
    const a = (TAU * (i + 0.5)) / 12;
    const o = [Math.sin(a), 0, Math.cos(a)];
    rivet(b, [o[0] * 0.1935, -0.06, o[2] * 0.1935], 0.0056, facing(o));
  }
  for (const [x, z] of CORNERS) {
    const a = Math.atan2(x, z);
    b.at({ x: x * LEG.hip, y: LEG.y, z: z * LEG.hip, ry: a }, () => {
      b.box('brass', { at: [0, -0.038, 0], size: [0.052, 0.034, 0.05], bevel: 0.005, tint: TINT.brass });
      b.cyl('steel', { at: [-0.032, 0, 0], rot: [0, 0, -Math.PI / 2], r: 0.013, h: 0.064, seg: 12, bevel: 0.002, tint: TINT.steel });
    });
  }
  // hinges with their torsion springs, at either side
  for (const k of [-1, 1])
    b.at({ x: k * 0.196, y: -0.055 }, () => {
      b.cyl('brass', { at: [0, -0.0, 0], rot: [0, 0, k * -Math.PI / 2], r: 0.017, h: 0.034, seg: 14, bevel: 0.003, tint: TINT.brass });
      b.at({ rz: -Math.PI / 2 }, () => coil(b, { y0: k > 0 ? 0.004 : -0.026, y1: k > 0 ? 0.026 : -0.004, r: 0.0205, wire: 0.0032, turns: 4, tint: TINT.steel }));
    });
}

function eye(b) {
  const out = [-Math.PI / 2, 0, 0];
  b.lathe('brass', {
    rot: out,
    seg: 24,
    crease: 0.8,
    tint: TINT.brass,
    profile: [
      [0.05, -0.01],
      [0.052, 0.02],
      [0.056, 0.026],
      [0.056, 0.036],
      [0.05, 0.042],
      [0.042, 0.04],
      [0.041, 0.02],
    ],
  });
  b.sphere('glowing', { at: [0, 0, 0.002], rot: out, r: 0.041, from: 0.1, seg: 22, rings: 7, tint: TINT.teal, power: 1.5, gloss: 0.2 });
  b.sphere('glowing', { at: [0, 0, -0.0265], rot: out, r: 0.0135, sy: 0.7, from: 0, seg: 14, rings: 4, tint: [0.6, 1, 0.94], power: 4, gloss: 0.2 });
  b.sphere('glowing', { at: [-0.013, 0.015, -0.031], rot: out, r: 0.005, sy: 0.5, seg: 8, rings: 3, tint: 'white', power: 3 });
  // a brow of felt that makes it look as if it is thinking about you
  b.bend(
    (p) => {
      p.y += 0.052 - p.x * p.x * 9;
    },
    () => b.box('felt', { at: [0, 0, -0.02], size: [0.094, 0.013, 0.045], seg: 0.02, bevel: 0.005, tint: TINT.feltDark }),
  );
}

/** Half a trap: a sprung hoop with teeth. The teeth are tipped with cork, because it does not want to hurt you. */
function jaw(b, seed) {
  const path = [];
  const n = 22;
  for (let i = 0; i <= n; i++) {
    const a = -Math.PI / 2 + (Math.PI * i) / n;
    path.push([Math.sin(a) * HOOP, -0.011, -Math.cos(a) * HOOP]);
  }
  b.sweep('brass', {
    path,
    smooth: true,
    closed: true,
    crease: 0.4,
    tint: TINT.brass,
    profile: [
      [-0.0045, 0],
      [0.0045, 0],
      [0.0065, 0.004],
      [0.0065, 0.018],
      [0.0045, 0.022],
      [-0.0045, 0.022],
    ],
  });
  const teeth = 8;
  for (let i = 0; i < teeth; i++) {
    const a = -Math.PI / 2 + (Math.PI * (i + 0.5)) / teeth;
    const w = 0.0185;
    const h = i % 2 ? 0.036 : 0.047;
    b.at({ x: Math.sin(a) * HOOP, z: -Math.cos(a) * HOOP, ry: -a }, () => {
      b.extrude('brass', {
        at: [0, -0.009, 0],
        d: 0.007,
        center: true,
        bevel: 0.002,
        tint: TINT.brass,
        shape: [
          [-w, 0],
          [-w * 0.32, -h],
          [w * 0.32, -h],
          [w, 0],
        ],
      });
      b.sphere('leather', { at: [0, -0.021 - h, 0], r: 0.0095, seg: 8, rings: 5, tint: TINT.cork });
    });
  }
}

/** Hip to knee: three brass leaves clamped together, bowed upward. Hangs down -y, front is outward. */
function spring(b) {
  const L = LEG.up;
  const bow = (p) => {
    const t = clamp(-p.y / L);
    p.z -= Math.sin(t * Math.PI) * 0.026;
  };
  b.bend(bow, () => {
    b.box('brass', { at: [0, -L, 0], size: [0.03, L, 0.0065], seg: 0.028, bevel: 0.0015, tint: TINT.brass });
    b.box('brass', { at: [0, -L * 0.87, 0.0072], size: [0.027, L * 0.76, 0.006], seg: 0.028, bevel: 0.0015, tint: TINT.brassOld });
    b.box('brass', { at: [0, -L * 0.72, 0.0138], size: [0.024, L * 0.48, 0.006], seg: 0.028, bevel: 0.0015, tint: TINT.brass });
    for (const y of [0.32, 0.66]) b.box('steel', { at: [0, -L * y - 0.006, 0.0062], size: [0.037, 0.013, 0.029], bevel: 0.003, tint: TINT.gun });
  });
  b.cyl('brass', { at: [-0.021, 0, 0], rot: [0, 0, -Math.PI / 2], r: 0.0125, h: 0.042, seg: 12, bevel: 0.002, tint: TINT.brass });
  b.cyl('steel', { at: [-0.024, -L, 0], rot: [0, 0, -Math.PI / 2], r: 0.0135, h: 0.048, seg: 12, bevel: 0.002, tint: TINT.steel });
}

/** Knee to foot: a turned footstool leg with a coil round its neck and a cork toe. */
function shin(b) {
  const L = LEG.lo;
  b.lathe('walnut', {
    tint: TINT.walnut,
    seg: 14,
    crease: 0.75,
    profile: [
      [0.0105, -L + 0.034],
      [0.0125, -L + 0.044],
      [0.0098, -L + 0.054],
      [0.0145, -L + 0.085],
      [0.0205, -L + 0.128],
      [0.0208, -L + 0.146],
      [0.0145, -L + 0.17],
      [0.0205, -L + 0.176],
      [0.0205, -L + 0.184],
      [0.0125, -L + 0.19],
      [0.0115, -0.026],
    ],
  });
  b.lathe('brass', {
    tint: TINT.brass,
    seg: 14,
    crease: 0.7,
    profile: [
      [0.0145, -0.032],
      [0.019, -0.03],
      [0.019, -0.02],
      [0.015, -0.016],
      [0.015, 0.006],
      [0.011, 0.012],
      [0, 0.012],
    ],
  });
  coil(b, { y0: -L + 0.19, y1: -0.032, r: 0.0185, wire: 0.0032, turns: 5, tint: TINT.steel });
  b.lathe('brass', {
    tint: TINT.brass,
    seg: 14,
    crease: 0.7,
    profile: [
      [0.0165, -L + 0.014],
      [0.0175, -L + 0.018],
      [0.0125, -L + 0.04],
      [0.0105, -L + 0.042],
    ],
  });
  b.lathe('leather', {
    tint: TINT.cork,
    seg: 14,
    crease: 0.9,
    profile: [
      [0, -L - 0.006],
      [0.014, -L - 0.005],
      [0.0205, -L + 0.001],
      [0.0205, -L + 0.01],
      [0.016, -L + 0.016],
    ],
  });
}

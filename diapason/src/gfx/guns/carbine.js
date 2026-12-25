// Pressure carbine. A valve section from a brass band on a green engine-shop receiver, one organ pipe for a barrel, and a
// wind cylinder screwed into its left side.
import { escutcheons, pad, pistolGrip, trigger } from './parts.js';
import { C, band, block, dial, inset, lining, loft, needle, plate, rod, screw, seg, soften, spindle, turn } from './shapes.js';

const SHELL = soften(
  [
    [-0.078, 0.1, 0.012],
    [-0.088, 0.062, 0.012],
    [-0.052, 0.03, 0.02],
    [0.03, 0.026, 0.01],
    [0.12, 0.03, 0.012],
    [0.196, 0.05, 0.012],
    [0.204, 0.094, 0.01],
    [0.16, 0.112, 0.02],
    [-0.04, 0.112, 0.02],
  ],
  0.01,
  2,
);

/** Pistol grip and butt: walnut, one flowing piece. */
function wood(b) {
  pistolGrip(b);
  escutcheons(b);
  loft(
    b,
    'walnut',
    [
      [0, 0.074, 0.07, 0.019, 0.03, 2.6],
      [0, 0.068, 0.12, 0.0165, 0.0275, 2.5],
      [0, 0.054, 0.19, 0.0175, 0.034, 2.5],
      [0, 0.042, 0.25, 0.0195, 0.046, 2.6],
      [0, 0.038, 0.276, 0.02, 0.05, 2.6],
    ],
    { tint: C.walnut, n: 12, lo: 7 },
  );
  pad(b, [
    [0, 0.038, 0.276, 0.0205, 0.051, 2.8],
    [0, 0.0372, 0.287, 0.0215, 0.053, 2.8],
    [0, 0.0365, 0.298, 0.021, 0.052, 2.8],
  ]);
}

/** Enamel receiver with its lining, the trigger and its bow. */
function receiver(b) {
  plate(b, 'enamel', SHELL, 0.05, { tint: C.green, bevel: 0.011, crease: 0.9 });
  for (const s of [-1, 1]) lining(b, inset(SHELL, 0.0165), s * 0.0253, 0.0013, { tint: C.gilt });
  // brass sole and nose
  loft(
    b,
    'brass',
    [
      [0, 0.0735, -0.196, 0.0215, 0.0235, 3],
      [0, 0.0735, -0.21, 0.0225, 0.0245, 3],
      [0, 0.0735, -0.219, 0.0205, 0.0225, 2.4],
    ],
    { tint: C.brass, n: 14, lo: 8, sub: 1, round1: 0.005 },
  );
  trigger(b, 0.03);
  if (b.fine) {
    for (const s of [-1, 1])
      for (const [f, y] of [
        [-0.052, 0.082],
        [0.176, 0.086],
        [0.02, 0.042],
      ])
        screw(b, [s * 0.0252, y, -f], [s, 0, 0], 0.0034);
    // maker's plate, right side
    block(b, 'brass', [0.0254, 0.072, -0.075], [0.0016, 0.02, 0.05], { bevel: 0.0006, tint: C.gilt });
  }
}

/** Organ pipe: conical foot, cut-up mouth, body, tuning slide. */
function barrel(b) {
  const y = 0.0735;
  turn(
    b,
    'brass',
    [
      [0.0085, 0.215],
      [0.0095, 0.225],
      [0.017, 0.262],
      [0.0172, 0.268],
    ],
    { at: [0, y, 0], tint: C.brass, n: 16, lo: 8 },
  );
  turn(
    b,
    'brass',
    [
      [0.0168, 0.268],
      [0.0168, 0.448],
      [0.0188, 0.45],
      [0.0188, 0.5],
      [0.0202, 0.503],
      [0.0202, 0.511],
      [0.0148, 0.513],
      [0.0145, 0.46],
    ],
    { at: [0, y, 0], tint: C.gilt, n: 16, lo: 8, crease: 0.5 },
  );
  turn(
    b,
    'iron',
    [
      [0.0146, 0.47],
      [0, 0.4705],
    ],
    { at: [0, y, 0], tint: C.void, n: 12, lo: 7 },
  );
  // the mouth: a dark slot with a lip above and below, and a pair of ears
  b.at({ y: y + 0.0165, z: -0.285 }, () => {
    block(b, 'iron', [0, -0.0006, 0], [0.021, 0.002, 0.013], { tint: C.void, bevel: 0.0004 });
    b.quad('brass', {
      tint: C.brass,
      nu: 1,
      nv: 1,
      p: [
        [-0.012, 0.0006, 0.007],
        [0.012, 0.0006, 0.007],
        [0.0085, 0.0014, -0.0045],
        [-0.0085, 0.0014, -0.0045],
      ].map(([x, h, z]) => [x, h, z + 0.014]),
    });
    for (const s of [-1, 1]) block(b, 'brass', [s * 0.0118, 0, 0], [0.0016, 0.0085, 0.024], { tint: C.brass, bevel: 0.0005 });
    block(b, 'brass', [0, 0.001, -0.0095], [0.0225, 0.0024, 0.0055], { tint: C.gilt, bevel: 0.0007 });
  });
}

/** Walnut fore-end under the pipe with two brass bands. */
function foreEnd(b) {
  loft(
    b,
    'walnut',
    [
      [0, 0.047, -0.214, 0.0195, 0.0165, 2.7],
      [0, 0.0445, -0.25, 0.0205, 0.0175, 2.5],
      [0, 0.045, -0.31, 0.019, 0.0165, 2.4],
      [0, 0.0485, -0.36, 0.0165, 0.013, 2.4],
      [0, 0.052, -0.384, 0.0125, 0.0085, 2.3],
    ],
    { tint: C.walnut, n: 12, lo: 7, round1: 0.006 },
  );
  band(b, -0.226, 0.0605, 0.0212, 0.0335, 0.009, { p: 2.5 });
  band(b, -0.366, 0.064, 0.0188, 0.0305, 0.009, { p: 2.4 });
}

/** Three piston valves canted out of the top left. The buttons are separate parts. */
export const VALVES = [0.052, 0.079, 0.106];
const CANT = 0.62;
const valveAt = (f, along) => [-0.016 - Math.sin(CANT) * along, 0.094 + Math.cos(CANT) * along, -f];
function valves(b) {
  for (const f of VALVES)
    spindle(
      b,
      'brass',
      valveAt(f, -0.004),
      valveAt(f, 0.04),
      [
        [0.0118, 0],
        [0.0118, 0.24],
        [0.0104, 0.26],
        [0.0104, 0.76],
        [0.0119, 0.8],
        [0.0119, 0.94],
        [0, 1.02],
      ],
      { tint: C.brass, n: 11, lo: 6, crease: 0.4 },
    );
  if (!b.fine) return;
  // crooks between the valves and one long slide that runs forward to the pipe
  const crook = (f0, f1, h) =>
    b.tube('brass', { tint: C.gilt, r: 0.0034, radial: 5, bend: 0.009, seg: 1, path: [valveAt(f0, h), out(f0, h), out(f1, h), valveAt(f1, h)] });
  const out = (f, h) => {
    const p = valveAt(f, h);
    return [p[0] - 0.019, p[1] - 0.012, p[2]];
  };
  crook(VALVES[0], VALVES[1], 0.018);
  crook(VALVES[1], VALVES[2], 0.018);
  const s = valveAt(VALVES[2], 0.02);
  b.tube('brass', {
    tint: C.gilt,
    r: 0.0042,
    radial: 6,
    bend: 0.016,
    seg: 1,
    path: [s, [s[0] - 0.004, s[1] - 0.004, s[2] - 0.035], [-0.0255, 0.083, -0.19], [-0.0255, 0.083, -0.225], [-0.014, 0.079, -0.25]],
  });
}
const valveButton = (b) => {
  spindle(
    b,
    'brass',
    [0, 0, 0],
    [0, 0.0165, 0],
    [
      [0.0034, -0.8],
      [0.0034, 0.6],
      [0.0092, 0.7],
      [0.0092, 0.92],
    ],
    { tint: C.gilt, n: 10, lo: 5 },
  );
  spindle(
    b,
    'enamel',
    [0, 0.0158, 0],
    [0, 0.0185, 0],
    [
      [0.009, -0.2],
      [0.0066, 0.8],
      [0, 1],
    ],
    { tint: C.ivory, n: 10, lo: 5, gloss: 0.5 },
  );
};

/** The socket the cylinder screws into, on the left cheek. */
const PORT = { at: [-0.024, 0.056, -0.146], dir: [-0.88, -0.47, 0.08] };
const along = (d) => PORT.at.map((v, i) => v + PORT.dir[i] * d);
function socket(b) {
  spindle(
    b,
    'brass',
    along(-0.008),
    along(0.014),
    [
      [0.027, 0],
      [0.03, 0.2],
      [0.03, 0.5],
      [0.0275, 0.55],
      [0.0275, 1],
      [0.0225, 1.0],
      [0.0225, 0.7],
      [0, 0.7],
    ],
    { tint: C.brass, n: 16, lo: 8, crease: 0.4 },
  );
}
/** Wind cylinder, built standing up its own axis from the seat outward. */
function cylinder(b) {
  spindle(
    b,
    'enamel',
    [0, 0, 0],
    [0, 0.105, 0],
    [
      [0.0205, 0],
      [0.0205, 0.12],
      [0.0238, 0.17],
      [0.0238, 0.84],
      [0.0215, 0.93],
    ],
    { tint: C.celadon, n: 16, lo: 8, crease: 0.9 },
  );
  for (const y of [0.021, 0.081])
    spindle(
      b,
      'brass',
      [0, y, 0],
      [0, y + 0.008, 0],
      [
        [0.0252, 0],
        [0.0252, 1],
      ],
      { tint: C.brass, n: 16, lo: 8, crease: 0.4 },
    );
  spindle(
    b,
    'brass',
    [0, 0.096, 0],
    [0, 0.116, 0],
    [
      [0.022, 0],
      [0.0225, 0.15],
      [0.0165, 0.5],
      [0.0085, 0.62],
      [0.0085, 0.95],
      [0.006, 1.06],
      [0, 1.08],
    ],
    { tint: C.brass, n: 14, lo: 7, crease: 0.6 },
  );
  spindle(
    b,
    'steel',
    [0, -0.012, 0],
    [0, 0, 0],
    [
      [0, -0.02],
      [0.012, 0],
      [0.0125, 0.6],
      [0.0205, 0.62],
      [0.0205, 1],
    ],
    { tint: C.nickel, n: 14, lo: 6, crease: 0.4 },
  );
  if (!b.fine) return;
  // three bayonet lugs and a cream band with a painted note on it
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    block(b, 'steel', [Math.cos(a) * 0.0215, 0.006, Math.sin(a) * 0.0215], [0.006, 0.006, 0.009], { ry: -a, bevel: 0.001, tint: C.nickel });
  }
  spindle(
    b,
    'enamel',
    [0, 0.044, 0],
    [0, 0.062, 0],
    [
      [0.0241, 0],
      [0.0241, 1],
    ],
    { tint: C.cream, n: 16 },
  );
}

/** Ring rear sight, little tuning fork at the muzzle. */
const SIGHT_Y = 0.147;
function sights(b) {
  // spine
  loft(
    b,
    'brass',
    [
      [0, 0.1135, 0.05, 0.0055, 0.004, 3],
      [0, 0.1135, -0.17, 0.0055, 0.004, 3],
    ],
    { tint: C.brass, n: 8, lo: 6, sub: 1 },
  );
  rod(b, 'brass', [0, 0.112, 0.012], [0, SIGHT_Y - 0.0105, 0.012], 0.0028, { tint: C.brass, n: 7, lo: 5 });
  b.torus('brass', {
    at: [0, SIGHT_Y, 0.012],
    rot: [Math.PI / 2, 0, 0],
    R: 0.0105,
    r: 0.0017,
    seg: seg(b, 18, 9),
    tubeSeg: seg(b, 5, 3),
    tint: C.brass,
  });
  // front: a fork whose tines stand either side of what you are pointing at
  const z = -0.482;
  rod(b, 'steel', [0, 0.092, z], [0, SIGHT_Y - 0.016, z], 0.0024, { tint: C.nickel, n: 7, lo: 5 });
  b.tube('steel', {
    tint: C.nickel,
    r: 0.0014,
    radial: seg(b, 7, 4),
    bend: 0.006,
    seg: 1,
    caps: true,
    path: [
      [-0.0062, SIGHT_Y + 0.0105, z],
      [-0.0062, SIGHT_Y - 0.0165, z],
      [0.0062, SIGHT_Y - 0.0165, z],
      [0.0062, SIGHT_Y + 0.0105, z],
    ],
  });
}

const DIAL = { at: [0, 0.1055, 0.0905], rot: [-0.42, 0], r: 0.0185 };

export const carbine = {
  muzzle: [0, 0.0735, -0.515],
  left: [0, 0.03, -0.29],
  sight: [0, SIGHT_Y, 0.012],
  body(b) {
    wood(b);
    receiver(b);
    barrel(b);
    foreEnd(b);
    valves(b);
    socket(b);
    sights(b);
    dial(b, DIAL.at, DIAL.rot, DIAL.r);
  },
  parts: {
    needle: { at: DIAL.at, rot: [DIAL.rot[0], 0, 0], build: (b) => needle(b, DIAL.r) },
    cyl: { at: along(0.002), dir: PORT.dir, build: cylinder },
    v0: { at: valveAt(VALVES[0], 0.0405), dir: [-Math.sin(CANT), Math.cos(CANT), 0], build: valveButton },
    v1: { at: valveAt(VALVES[1], 0.0405), dir: [-Math.sin(CANT), Math.cos(CANT), 0], build: valveButton },
    v2: { at: valveAt(VALVES[2], 0.0405), dir: [-Math.sin(CANT), Math.cos(CANT), 0], build: valveButton },
  },
};

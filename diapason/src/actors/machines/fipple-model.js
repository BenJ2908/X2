// What Fipple is made of. Joints: float > body > lid bail face(eye(pupil) lidU lidL) spout(spoutTip) tag jets, and per
// side up fo ha(fi th). The body joint sits at the middle of the kettle; -z is its face.
import { TAU, clamp } from '../../core/util.js';
import { TINT } from './rig.js';

export const ARM = { x: 0.168, y: -0.02, z: -0.015, up: 0.125, fore: 0.125 };
const EYE = [0, 0.02, -0.122];
const MINT = [0.36, 0.6, 0.48];
const MILK = [0.86, 0.8, 0.66];

/** Smooth curve through [r, y] points, for lathes. */
export function curve(pts, n = 5) {
  const out = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const [a, b, c, d] = [pts[Math.max(0, i - 1)], pts[i], pts[i + 1], pts[Math.min(pts.length - 1, i + 2)]];
    for (let k = 0; k < n; k++) {
      const t = k / n;
      const f = (q) =>
        0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t ** 3);
      out.push([Math.max(0, f(0)), f(1)]);
    }
  }
  out.push(pts[pts.length - 1]);
  return out;
}

const BODY = [
  [0.122, -0.152],
  [0.152, -0.142],
  [0.179, -0.108],
  [0.187, -0.066],
  [0.179, -0.012],
  [0.152, 0.042],
  [0.112, 0.082],
  [0.096, 0.094],
];
/** How wide the kettle is at a height, dents aside. */
const OUTLINE = curve(BODY, 12);
function girth(y) {
  const i = clamp(
    OUTLINE.findIndex((p) => p[1] >= y),
    1,
    OUTLINE.length - 1,
  );
  const [a, b] = [OUTLINE[i - 1], OUTLINE[i]];
  return a[0] + ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1] || 1);
}
// where it has been dropped: direction from the middle, how wide, how deep
const DENTS = [
  { at: [0.74, 0.5, -0.36], r: 0.062, d: 0.021 },
  { at: [-0.8, -0.3, -0.5], r: 0.055, d: 0.017 },
  { at: [-0.35, 0.25, 0.88], r: 0.085, d: 0.026 },
  { at: [0.72, -0.32, 0.6], r: 0.07, d: 0.019 },
];

function dents(p) {
  const l = p.length() || 1;
  for (const e of DENTS) {
    const m = Math.hypot(...e.at);
    const k = 0.17 / m;
    const d = Math.hypot(p.x - e.at[0] * k, (p.y + 0.03 - e.at[1] * k) * 1, p.z - e.at[2] * k);
    if (d < e.r) {
      const f = 1 - (d / e.r) ** 2;
      p.multiplyScalar(1 - (e.d * f * (0.45 + 0.55 * f)) / l); // steep at the rim, the way sheet metal gives
    }
  }
}

export function buildFipple(rb) {
  const J = (n, p, at, rot) => rb.joint(n, p, at, rot);
  J('float', 'root');
  J('body', 'float');
  J('lid', 'body', [0, 0.093, 0]);
  J('bail', 'body', [0, 0.052, 0]);
  J('face', 'body', EYE, [0.2, 0, 0]); // it looks up at people
  J('eye', 'face');
  J('pupil', 'eye');
  J('lidU', 'face');
  J('lidL', 'face');
  J('spout', 'body', [0, -0.11, -0.148]);
  J('spoutTip', 'spout', [0, 0.006, -0.05]);
  J('tag', 'body', [-0.199, 0.047, 0.004]);
  J('jets', 'body', [0, -0.158, 0]);
  for (const [s, k] of [
    ['R', 1],
    ['L', -1],
  ]) {
    J(`up${s}`, 'body', [k * ARM.x, ARM.y, ARM.z]);
    J(`fo${s}`, 'body', [k * ARM.x, ARM.y - ARM.up, ARM.z]);
    J(`ha${s}`, 'body', [k * ARM.x, ARM.y - ARM.up - ARM.fore, ARM.z]);
    J(`fi${s}`, `ha${s}`, [0, -0.026, -0.012]);
    J(`th${s}`, `ha${s}`, [0, -0.02, 0.012]);
  }
  rb.on('body', kettle);
  rb.on('face', socket);
  rb.on('lid', lid);
  rb.on('bail', bail);
  eye(rb);
  spout(rb);
  rb.on('tag', tag);
  rb.on('jets', jets);
  for (const s of ['R', 'L']) arm(rb, s, s === 'R' ? 1 : -1);
  return { ao: { res: 52, reach: 7, floor: null, power: 0.75 } };
}

function kettle(b) {
  b.bend(dents, () => {
    b.lathe('enamel', { profile: curve(BODY, 4), seg: 52, crease: 1.2, vseg: 9, tint: MINT, gloss: 0.55 });
  });
  // cream band and its two pinstripes ride just proud of the belly
  const band = (y0, y1, out, tint) => {
    const n = y1 - y0 > 0.01 ? 5 : 1;
    const profile = [];
    for (let i = 0; i <= n; i++) {
      const y = y0 + ((y1 - y0) * i) / n;
      profile.push([girth(y) + out, y]);
    }
    b.bend(dents, () => b.lathe('enamel', { profile, seg: 52, crease: 1.2, vseg: 9, tint, gloss: 0.7 }));
  };
  band(-0.104, -0.076, 0.0016, 'ivory');
  band(-0.1125, -0.1075, 0.002, 'oxblood');
  band(-0.0725, -0.0675, 0.002, 'oxblood');
  // rolled brass foot, and the collar the lid sits in
  b.lathe('brass', {
    tint: TINT.brass,
    seg: 32,
    crease: 0.9,
    profile: [
      [0, -0.157],
      [0.118, -0.157],
      [0.132, -0.154],
      [0.134, -0.146],
      [0.128, -0.14],
    ],
  });
  b.torus('brass', { at: [0, 0.093, 0], R: 0.095, r: 0.0055, seg: 32, tubeSeg: 7, tint: TINT.brass });
  // a riveted repair on its left flank, chips in the enamel, lugs for the handle
  b.at({ x: -0.128, y: 0.006, z: 0.108, ry: -0.87 }, () =>
    b.at({ rx: -0.34 }, () => {
      b.extrude('brass', {
        tint: TINT.copper,
        d: 0.0045,
        bevel: 0.0015,
        shape: [
          [-0.036, -0.024],
          [0.03, -0.028],
          [0.038, 0.018],
          [-0.028, 0.026],
        ],
      });
      for (const [x, y] of [
        [-0.029, -0.018],
        [0.025, -0.021],
        [0.031, 0.013],
        [-0.022, 0.02],
      ])
        b.sphere('brass', { at: [x, y - 0.003, 0.0045], r: 0.0032, seg: 6, rings: 4, tint: TINT.brassOld });
    }),
  );
  for (const [az, y, r] of [
    [0.35, -0.128, 0.024],
    [2.1, -0.138, 0.028],
    [-1.05, -0.13, 0.021],
    [1.95, 0.062, 0.015],
    [-0.6, 0.078, 0.02],
    [-2.05, -0.122, 0.014],
  ])
    chip(b, az, y, r);
  for (const k of [-1, 1]) {
    b.sphere('brass', { at: [k * 0.158, 0.034, 0], r: 0.018, seg: 12, rings: 7, tint: TINT.brass });
    b.cyl('brass', { at: [k * 0.172, 0.052, 0], rot: [0, 0, (k * -Math.PI) / 2], r: 0.0085, h: 0.016, seg: 10, bevel: 0.002, tint: TINT.brassOld });
    // arm sockets
    b.lathe('iron', {
      at: [k * 0.166, ARM.y, ARM.z],
      rot: [0, 0, (k * -Math.PI) / 2],
      tint: TINT.gun,
      seg: 14,
      profile: [
        [0.026, -0.006],
        [0.026, 0.006],
        [0.019, 0.012],
        [0, 0.012],
      ],
    });
  }
}
/** The eye's barrel, its brass bezel, and the catchlights. */
function socket(b) {
  const out = [-Math.PI / 2, 0, 0];
  b.lathe('enamel', {
    rot: out,
    seg: 32,
    crease: 1.1,
    tint: MINT,
    gloss: 0.55,
    profile: [
      [0.099, -0.06],
      [0.0975, 0],
      [0.0945, 0.05],
    ],
  });
  b.lathe('brass', {
    rot: out,
    seg: 36,
    crease: 0.9,
    tint: TINT.brass,
    gloss: 0.8,
    profile: [
      [0.0945, 0.043],
      [0.1, 0.045],
      [0.1025, 0.051],
      [0.1015, 0.059],
      [0.0965, 0.064],
      [0.0905, 0.062],
      [0.0885, 0.05],
      [0.0885, 0.02],
    ],
  });
  for (let i = 0; i < 6; i++) {
    const a = (TAU * (i + 0.5)) / 6;
    b.sphere('brass', { at: [Math.cos(a) * 0.0962, Math.sin(a) * 0.0962 - 0.0035, -0.0625], r: 0.0036, seg: 6, rings: 4, tint: TINT.brassOld });
  }
  // they stay put while the eye moves, which is what makes it look wet
  const spark = (x, y, r) => {
    const z = -Math.sqrt(0.0838 ** 2 - x * x - y * y);
    b.sphere('glowing', { at: [x, y, z], r, sy: 0.3, rot: [-Math.PI / 2 + y * 12, -x * 12, 0], seg: 12, rings: 4, tint: 'white', power: 2.2 });
  };
  spark(-0.027, 0.031, 0.0105);
  spark(0.021, -0.024, 0.005);
}

/** Bare iron where the enamel has gone: a ragged patch laid on the surface, with a rim of primer showing. */
function chip(b, az, y, r) {
  const blot = (size, out, tint, gloss) => {
    const pos = [];
    const nor = [];
    const idx = [];
    const put = (u, v) => {
      const yy = y + v;
      const R = girth(yy) + out;
      const a = az + u / R;
      pos.push(Math.sin(a) * R, yy, Math.cos(a) * R);
      nor.push(Math.sin(a) * 0.94, 0.3, Math.cos(a) * 0.94);
    };
    put(0, 0);
    const n = 11;
    for (const k of [0.55, 1])
      for (let i = 0; i < n; i++) {
        const t = (TAU * i) / n;
        const q = size * k * (0.72 + 0.28 * Math.sin(i * 2.6 + az * 7) + 0.16 * Math.sin(i * 5.3 + az * 3));
        put(Math.cos(t) * q * 1.25, Math.sin(t) * q * 0.8);
      }
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      idx.push(0, 1 + i, 1 + j, 1 + i, 1 + n + i, 1 + n + j, 1 + i, 1 + n + j, 1 + j);
    }
    b.bend(dents, () => b.mesh('iron', { pos, nor, idx, tint, gloss }));
  };
  blot(r * 1.22, 0.0024, [0.5, 0.42, 0.3], 1.4);
  blot(r, 0.0028, [0.03, 0.027, 0.025], 1.2);
}

function lid(b) {
  b.lathe('enamel', {
    tint: 'cream',
    gloss: 0.7,
    seg: 32,
    crease: 0.8,
    profile: [
      [0.074, -0.01],
      [0.092, -0.002],
      [0.0935, 0.004],
      ...curve(
        [
          [0.088, 0.009],
          [0.072, 0.024],
          [0.044, 0.035],
          [0.02, 0.0385],
        ],
        4,
      ),
      [0, 0.0385],
    ],
  });
  b.torus('brass', { at: [0, 0.006, 0], R: 0.0905, r: 0.0032, seg: 32, tubeSeg: 6, tint: TINT.brass });
  // the whistle: a small flue pipe with its mouth cut in the front
  b.lathe('brass', {
    at: [0, 0.036, 0],
    tint: TINT.brass,
    gloss: 0.8,
    seg: 16,
    crease: 0.7,
    profile: [
      [0.02, 0],
      [0.0215, 0.004],
      [0.012, 0.01],
      [0.0165, 0.022],
      [0.0165, 0.052],
      [0.0185, 0.0535],
      [0.0185, 0.0575],
      [0.0125, 0.063],
      [0.0045, 0.067],
      [0.0055, 0.0715],
      [0, 0.0745],
    ],
  });
  b.box('iron', { at: [0, 0.062, -0.0135], size: [0.017, 0.009, 0.008], tint: [0.012, 0.011, 0.01], bevel: 0.001 });
  b.extrude('brass', {
    at: [0, 0.071, -0.0142],
    tint: TINT.brass,
    d: 0.0035,
    bevel: 0.0008,
    rot: [0.24, 0, 0],
    center: true,
    shape: [
      [-0.0095, 0],
      [0.0095, 0],
      [0.007, 0.011],
      [0, 0.0145],
      [-0.007, 0.011],
    ],
  });
}

function bail(b) {
  const arch = [];
  for (let i = 0; i <= 18; i++) {
    const a = (Math.PI * i) / 18;
    arch.push([Math.cos(a) * 0.187, Math.pow(Math.sin(a), 0.78) * 0.188, 0]);
  }
  b.tube('steel', { path: arch, r: 0.0052, bend: 0, radial: 7, tint: TINT.steel });
  for (const k of [-1, 1])
    b.torus('steel', { at: [k * 0.187, 0, 0], rot: [0, 0, Math.PI / 2], R: 0.01, r: 0.0042, seg: 12, tubeSeg: 6, tint: TINT.steel });
  b.lathe('walnut', {
    at: [-0.056, 0.188, 0],
    rot: [0, 0, -Math.PI / 2],
    tint: TINT.walnut,
    grain: 'x',
    seg: 14,
    crease: 1,
    profile: [
      [0, 0],
      [0.011, 0],
      [0.0135, 0.008],
      [0.0165, 0.03],
      [0.0175, 0.056],
      [0.0165, 0.082],
      [0.0135, 0.104],
      [0.011, 0.112],
      [0, 0.112],
    ],
  });
  for (const k of [-1, 1])
    b.cyl('brass', { at: [k * 0.06 - 0.004, 0.188, 0], rot: [0, 0, -Math.PI / 2], r: 0.0125, h: 0.008, seg: 12, bevel: 0.002, tint: TINT.brass });
}

function eye(rb) {
  const cap = (b, mat, r, from, to, o) => {
    const p = [];
    const n = o.rings || 8;
    for (let i = 0; i <= n; i++) {
      const t = to + ((from - to) * i) / n;
      p.push([Math.sin(t) * r, Math.cos(t) * r]);
    }
    b.lathe(mat, { rot: [-Math.PI / 2, 0, 0], seg: 30, crease: 1.4, vseg: 9, ...o, profile: p });
  };
  rb.on('eye', (b) => {
    cap(b, 'glowing', 0.08, 0.5, 1.75, { tint: MILK, power: 0.55, rings: 8, gloss: 0.3 });
    cap(b, 'glowing', 0.0803, 0.47, 0.53, { tint: [0.05, 0.03, 0.015], power: 0.02, rings: 1, gloss: 0.3 });
    cap(b, 'glowing', 0.0803, 0.36, 0.475, { tint: [0.62, 0.23, 0.035], power: 0.7, rings: 2, gloss: 0.3 });
    cap(b, 'glowing', 0.0805, 0, 0.37, { tint: [0.95, 0.52, 0.13], power: 1.1, rings: 3, gloss: 0.3 });
  });
  rb.on('pupil', (b) => cap(b, 'glass', 0.0815, 0, 0.385, { tint: [0.012, 0.009, 0.008], rings: 5 }));
  // lids: half shells of the body's own enamel with a dark lash line
  for (const [n, k, r] of [
    ['lidU', 1, 0.0868],
    ['lidL', -1, 0.0856],
  ])
    rb.on(n, (b) => {
      b.sphere('enamel', {
        at: [0, k > 0 ? -r : r, 0],
        rot: k > 0 ? null : [Math.PI, 0, 0],
        r,
        from: 0,
        to: Math.PI / 2,
        seg: 30,
        rings: 9,
        tint: k > 0 ? MINT.map((v) => v * 0.92) : MINT.map((v) => v * 0.8),
        gloss: 0.7,
      });
      b.torus('brass', { R: r - 0.0008, r: 0.0026, seg: 34, tubeSeg: 6, tint: TINT.brassOld });
    });
}

function spout(rb) {
  // one soft pipe across two joints, so that it can droop
  const path = [
    [0, -0.018, 0.03],
    [0, -0.012, -0.012],
    [0, 0.001, -0.042],
    [0, 0.016, -0.066],
    [0, 0.03, -0.092],
  ];
  const soft = (p) => {
    const w = clamp((-p.z - 0.024) / 0.05);
    return [
      ['spoutTip', w * w * (3 - 2 * w)],
      ['spout', 1 - w * w * (3 - 2 * w)],
    ];
  };
  rb.on(
    'spout',
    (b) => {
      b.tube('enamel', { path, r: 0.036, bend: 0.03, radial: 16, seg: 0.012, taper: (t) => 1 - 0.52 * Math.pow(t, 0.8), tint: MINT, gloss: 0.62 });
      b.torus('brass', { at: [0, -0.014, 0.004], rot: [-Math.PI / 2 + 0.2, 0, 0], R: 0.0365, r: 0.005, seg: 20, tubeSeg: 6, tint: TINT.brass });
      b.lathe('brass', {
        at: [0, 0.0245, -0.081],
        rot: [-1.09, 0, 0],
        seg: 18,
        crease: 0.9,
        tint: TINT.brass,
        profile: [
          [0.0185, 0],
          [0.0195, 0.006],
          [0.023, 0.0135],
          [0.0245, 0.0165],
          [0.0228, 0.0185],
          [0.0175, 0.012],
          [0.015, 0.002],
        ],
      });
      b.cyl('iron', { at: [0, 0.0285, -0.0885], rot: [-1.09, 0, 0], r: 0.0165, h: 0.002, bevel: 0, seg: 14, tint: [0.01, 0.009, 0.008] });
    },
    soft,
  );
}

function tag(b) {
  for (let i = 0; i < 3; i++)
    b.torus('brass', {
      at: [0, -0.007 - i * 0.0105, 0],
      rot: [Math.PI / 2, i % 2 ? Math.PI / 2 : 0, 0],
      R: 0.0052,
      r: 0.0014,
      seg: 8,
      tubeSeg: 5,
      tint: TINT.brass,
    });
  b.extrude('brass', {
    at: [0, -0.092, 0],
    ry: 1.35,
    d: 0.0036,
    center: true,
    bevel: 0.001,
    tint: TINT.brass,
    shape: [
      [-0.02, 0],
      [0.02, 0],
      [0.023, 0.003],
      [0.023, 0.043],
      [0.0105, 0.058],
      [-0.0105, 0.058],
      [-0.023, 0.043],
      [-0.023, 0.003],
    ],
  });
  for (const k of [0, Math.PI])
    b.at({ y: -0.092, ry: 1.35 + k }, () => {
      b.box('enamel', { at: [0, 0.006, 0.0018], size: [0.037, 0.034, 0.0014], bevel: 0.0005, tint: 'ivory' });
      for (const [x, w] of [
        [-0.0105, 0.003],
        [-0.003, 0.0075],
        [0.0092, 0.0042],
      ])
        b.box('enamel', { at: [x, 0.0125, 0.003], size: [w, 0.021, 0.001], bevel: 0.0002, tint: 'oxblood' });
    });
}

function jets(b) {
  b.lathe('iron', {
    tint: TINT.gun,
    seg: 24,
    profile: [
      [0.07, 0.004],
      [0.104, 0],
      [0.108, -0.008],
      [0.1, -0.014],
      [0.066, -0.01],
    ],
  });
  for (let i = 0; i < 8; i++) {
    const a = (TAU * i) / 8 + 0.2;
    const at = [Math.cos(a) * 0.086, -0.03, Math.sin(a) * 0.086];
    b.lathe('brass', {
      at,
      seg: 9,
      crease: 0.6,
      tint: TINT.brass,
      profile: [
        [0.0095, 0],
        [0.0125, 0.0015],
        [0.0105, 0.01],
        [0.009, 0.022],
      ],
    });
    // a small soft flame out of each nozzle
    b.lathe('glowing', {
      at: [at[0], -0.056, at[2]],
      seg: 7,
      crease: 1.4,
      tint: [1, 0.5, 0.13],
      power: 2.4,
      profile: [
        [0, 0.004],
        [0.0045, 0.009],
        [0.0072, 0.018],
        [0.0078, 0.027],
      ],
    });
  }
}

function arm(rb, s, k) {
  const rod = (b, len, w) => {
    for (const e of [-1, 1]) b.cyl('steel', { at: [e * w, -len, 0], r: 0.0042, h: len, seg: 7, bevel: 0.001, tint: TINT.steel });
  };
  const disc = (b, y, r, h) => b.cyl('brass', { at: [-h / 2, y, 0], rot: [0, 0, -Math.PI / 2], r, h, seg: 14, bevel: 0.0025, tint: TINT.brass });
  rb.on(`up${s}`, (b) => {
    rod(b, ARM.up, 0.0088);
    disc(b, 0, 0.0165, 0.03);
    b.cyl('walnut', { at: [0, -ARM.up * 0.7, 0], r: 0.0165, r2: 0.013, h: 0.05, seg: 12, bevel: 0.004, tint: TINT.walnut });
  });
  rb.on(`fo${s}`, (b) => {
    rod(b, ARM.fore - 0.006, 0.006);
    disc(b, 0, 0.0145, 0.034);
    // the little spring that folds it up again
    const coil = [];
    for (let i = 0; i <= 24; i++) coil.push([Math.cos(i * 1.3) * 0.0088, -0.028 - i * 0.0022, Math.sin(i * 1.3) * 0.0088]);
    b.tube('brass', { path: coil, r: 0.0016, bend: 0, radial: 4, seg: 1, tint: TINT.brass });
  });
  rb.on(`ha${s}`, (b) => {
    b.sphere('brass', { at: [0, -0.011, 0], r: 0.0135, seg: 12, rings: 7, tint: TINT.brass });
    b.lathe('rubber', {
      at: [0, -0.034, 0],
      tint: 'oxblood',
      gloss: 0.75,
      seg: 14,
      crease: 1.2,
      profile: [
        [0, 0],
        [0.0125, 0.002],
        [0.0195, 0.01],
        [0.0205, 0.018],
        [0.0155, 0.027],
        [0.0095, 0.031],
      ],
    });
  });
  // blunt rubber fingers, curved so that an open hand still looks ready to hold something
  const finger = (b, x, len, curl) => {
    const r = 0.0108;
    b.bend(
      (p) => {
        const u = clamp(-p.y / len);
        p.z += curl * u * u;
        p.x += x * 0.35 * u;
      },
      () =>
        b.lathe('rubber', {
          at: [x, -len, 0],
          tint: 'oxblood',
          gloss: 0.75,
          seg: 9,
          crease: 1.3,
          vseg: 9,
          profile: [
            [0, 0],
            [r * 0.62, r * 0.22],
            [r * 0.94, r * 0.7],
            [r, r * 1.3],
            [r * 1.02, len * 0.6],
            [r * 0.92, len + 0.004],
          ],
        }),
    );
  };
  rb.on(`fi${s}`, (b) => {
    finger(b, -0.0118, 0.044, -0.016);
    finger(b, 0.0118, 0.041, -0.016);
  });
  rb.on(`th${s}`, (b) => finger(b, k * -0.002, 0.034, 0.017));
}

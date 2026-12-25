// The damper: a tripod of pistons, a mast, a lantern with one glass eye, a heavy felt bell drawn round it like curtains, and a
// parasol of brass ribs over the top. The bell and the parasol turn opposite ways.
// Joints: root > hub > mast > bell > (cape0 neck, cape1 middle > (drL drR the curtain edges), hem, eye > (lidU lidL))
//                         mast > para > rib0..7 > wt0..7;   root > bar0..2 rod0..2 foot0..2
import { TAU, clamp, smooth } from '../../core/util.js';
import { TINT } from './rig.js';
import { coil, facing, glassEye, rivet, stitchRing, stitches, waxSeal } from './parts.js';
import { curve } from './fipple-model.js';

export const HUB = 0.98;
export const HIP = 0.15;
export const BAR = 0.56;
export const ROD = 0.6;
export const TRIPOD = [Math.PI, Math.PI + TAU / 3, Math.PI - TAU / 3]; // the first foot is in front
export const RIBS = 8;
/** Heights of the three rings the cloth hangs from, in the bell's frame. */
export const RING = { neck: 0.98, mid: 0.5, hem: -0.14 };
const EYE = [0, 0.47, -0.235];

// outline of the cloth, bell's frame, hem to neck
const CAPE = curve(
  [
    [0.6, -0.245],
    [0.575, -0.19],
    [0.5, 0.02],
    [0.44, 0.27],
    [0.405, 0.52],
    [0.36, 0.72],
    [0.27, 0.87],
    [0.15, 0.965],
    [0.105, 1.03],
  ],
  2,
);

export function buildDamper(rb) {
  rb.joint('hub', 'root', [0, HUB, 0]);
  rb.joint('mast', 'hub');
  rb.joint('bell', 'mast');
  rb.joint('cape0', 'bell', [0, RING.neck, 0]);
  rb.joint('cape1', 'bell', [0, RING.mid, 0]);
  rb.joint('drL', 'cape1');
  rb.joint('drR', 'cape1');
  rb.joint('hem', 'bell', [0, RING.hem, 0]);
  rb.joint('eye', 'bell', EYE);
  rb.joint('lidU', 'eye', [0, 0, 0.045]);
  rb.joint('lidL', 'eye', [0, 0, 0.045]);
  rb.joint('para', 'mast', [0, 1.2, 0]);
  for (let i = 0; i < RIBS; i++) {
    const a = (TAU * i) / RIBS;
    rb.joint(`rib${i}`, 'para', [Math.sin(a) * 0.05, 0.03, Math.cos(a) * 0.05], [0, a, 0]);
    rb.joint(`wt${i}`, `rib${i}`, [0, -0.2, 0.7]);
  }
  TRIPOD.forEach((a, i) => {
    const s = Math.sin(a);
    const c = Math.cos(a);
    rb.joint(`bar${i}`, 'root', [s * HIP, HUB - 0.03, c * HIP], [0, a + Math.PI, 0]);
    rb.joint(`rod${i}`, 'root', [s * HIP, HUB - 0.35, c * HIP], [0, a + Math.PI, 0]);
    rb.joint(`foot${i}`, 'root', [s * 0.56, 0, c * 0.56], [0, a + Math.PI, 0]);
  });
  rb.on('hub', hub);
  rb.on('mast', mast);
  rb.on('eye', lantern);
  lids(rb);
  rb.on('cape1', cloth, hang);
  rb.on('para', canopy, spread);
  for (let i = 0; i < RIBS; i++) {
    rb.on(`rib${i}`, rib);
    rb.on(`wt${i}`, weight);
  }
  for (let i = 0; i < 3; i++) {
    rb.on(`bar${i}`, barrel);
    rb.on(`rod${i}`, rod);
    rb.on(`foot${i}`, foot);
  }
  return { ao: { res: 56, reach: 8, floor: 0, power: 0.82 } };
}

// ---- frame -----------------------------------------------------------------------------------
function hub(b) {
  b.lathe('brass', {
    seg: 24,
    crease: 0.6,
    tint: TINT.brass,
    profile: [
      [0, -0.085],
      [0.085, -0.085],
      [0.115, -0.07],
      [0.115, -0.045],
      [0.15, -0.035],
      [0.155, 0.015],
      [0.13, 0.03],
      [0.075, 0.035],
      [0.06, 0.07],
      [0, 0.07],
    ],
  });
  // the wheel the bell turns on: cork teeth, so that it makes no noise
  for (let i = 0; i < 18; i++) {
    const a = (TAU * i) / 18;
    b.box('leather', { at: [Math.sin(a) * 0.16, -0.026, Math.cos(a) * 0.16], ry: a, size: [0.026, 0.032, 0.022], bevel: 0.004, tint: TINT.cork });
  }
  for (const a of TRIPOD)
    b.at({ x: Math.sin(a) * HIP, z: Math.cos(a) * HIP, y: -0.03, ry: a }, () => {
      for (const k of [-1, 1]) b.box('steel', { at: [k * 0.042, -0.045, 0.01], size: [0.014, 0.075, 0.075], bevel: 0.005, tint: TINT.steel });
      b.cyl('brass', { at: [-0.056, 0, 0.018], rot: [0, 0, -Math.PI / 2], r: 0.014, h: 0.112, seg: 10, bevel: 0.003, tint: TINT.brass });
    });
  // a plumb line under it, which is how it knows that it is standing straight
  b.cyl('cloth', { at: [0, -0.34, 0], r: 0.003, h: 0.26, seg: 5, bevel: 0, caps: 'none', tint: TINT.thread });
  b.lathe('iron', {
    at: [0, -0.47, 0],
    seg: 12,
    crease: 0.9,
    tint: TINT.gun,
    profile: [
      [0, 0],
      [0.012, 0.018],
      [0.03, 0.07],
      [0.032, 0.095],
      [0.022, 0.115],
      [0.01, 0.132],
      [0, 0.134],
    ],
  });
}

function mast(b) {
  b.lathe('steel', {
    seg: 12,
    crease: 0.6,
    tint: TINT.gun,
    profile: [
      [0.034, 0.05],
      [0.03, 0.09],
      [0.026, 0.55],
      [0.024, 1.18],
    ],
  });
  coil(b, { y0: 0.1, y1: 0.4, r: 0.046, wire: 0.007, turns: 6, per: 9, tint: TINT.steel });
  for (const y of [0.42, 0.6, 1.0]) b.cyl('brass', { at: [0, y, 0], r: 0.042, h: 0.03, seg: 14, bevel: 0.006, tint: TINT.brass });
  // three hoops the cloth hangs on, seen once it has gone
  for (const [y, r] of [
    [0.98, 0.1],
    [0.74, 0.24],
  ])
    b.torus('steel', { at: [0, y, 0], R: r, r: 0.0065, seg: 24, tubeSeg: 5, tint: TINT.gun });
  for (let i = 0; i < 3; i++) {
    const a = (TAU * (i + 0.5)) / 3;
    b.tube('steel', {
      path: [
        [0, 0.62, 0],
        [Math.sin(a) * 0.24, 0.74, Math.cos(a) * 0.24],
        [Math.sin(a) * 0.1, 0.98, Math.cos(a) * 0.1],
      ],
      r: 0.007,
      bend: 0,
      radial: 5,
      tint: TINT.gun,
    });
  }
}

/** The eye in its lamp housing. Looks toward -z. */
function lantern(b) {
  const out = [-Math.PI / 2, 0, 0];
  b.lathe('brass', {
    rot: out,
    seg: 28,
    crease: 0.7,
    tint: TINT.brass,
    profile: [
      [0, -0.15],
      [0.05, -0.15],
      [0.075, -0.12],
      [0.148, -0.07],
      [0.156, 0.0],
      [0.168, 0.012],
      [0.17, 0.04],
      [0.158, 0.052],
      [0.143, 0.046],
      [0.14, 0.0],
    ],
  });
  for (let i = 0; i < 8; i++) {
    const a = (TAU * (i + 0.5)) / 8;
    rivet(b, [Math.sin(a) * 0.159, Math.cos(a) * 0.159, -0.049], 0.0075, out);
  }
  b.at({ z: 0.045 }, () => glassEye(b, { r: 0.134, seg: 28, power: 1.1 }));
  // the bracket that ties it to the mast
  b.tube('steel', {
    path: [
      [0, 0, 0.14],
      [0, -0.02, 0.2],
      [0, 0.0, 0.235],
    ],
    r: 0.02,
    bend: 0.03,
    radial: 8,
    tint: TINT.gun,
  });
}

function lids(rb) {
  const r = 0.1385;
  for (const [n, k] of [
    ['lidU', 1],
    ['lidL', -1],
  ])
    rb.on(n, (b) => {
      b.sphere('felt', {
        at: [0, k > 0 ? -r : r, 0],
        rot: k > 0 ? null : [Math.PI, 0, 0],
        r,
        from: 0,
        to: Math.PI / 2,
        seg: 26,
        rings: 7,
        tint: k > 0 ? TINT.felt : TINT.feltDark,
      });
      b.torus('felt', { R: r, r: 0.0045, seg: 28, tubeSeg: 5, tint: TINT.feltPale });
    });
}

// ---- cloth -----------------------------------------------------------------------------------
const FOLDS = 15;
/** Deep pleats: nothing at the neck but gathers, full and heavy at the hem. */
function pleat(p) {
  const y = p.y + RING.mid;
  const h = clamp((1 - y) / 1.2);
  const a = Math.atan2(p.x, p.z);
  const r = Math.hypot(p.x, p.z);
  const w = Math.cos(FOLDS * a + 0.5 * Math.sin(3 * a)) + 0.3 * Math.cos(2 * FOLDS * a + 1.1);
  const f = r + w * (0.013 + 0.034 * h * h) - 0.012 * h * Math.sin(2 * a + 1);
  p.x = Math.sin(a) * f;
  p.z = Math.cos(a) * f;
  p.y += h * h * 0.018 * Math.sin(FOLDS * a) + 0.02 * h * Math.sin(2 * a);
}
let edge = 0; // set while the piping of one edge is made, so that all of it goes with its own curtain
/** Which joints a bit of cloth follows: by height, and near the opening by how close it is to the edge. */
function hang(p) {
  const y = p.y + RING.mid;
  const up = smooth(clamp((y - RING.mid) / (RING.neck - RING.mid)));
  const dn = smooth(clamp((RING.mid - y) / (RING.mid - RING.hem)));
  const mid = Math.max(0, 1 - up - dn);
  const a = edge ? 0 : Math.abs(Math.atan2(p.x, -p.z)); // 0 at the opening
  const e = Math.pow(1 - clamp(a / 1.75), 1.4) * (mid + dn * 0.62);
  const side = (edge || p.x) < 0 ? 'drL' : 'drR';
  return [
    ['cape0', up],
    [side, e],
    ['hem', Math.max(0, dn - e * 0.62 * dn)],
    ['cape1', Math.max(0.001, mid - e * mid)],
  ];
}

function cloth(b) {
  b.at({ y: -RING.mid }, () => {
    b.bend(
      (p) => {
        p.y -= RING.mid;
        pleat(p);
        p.y += RING.mid;
      },
      () => {
        const arc = [Math.PI + 0.004, Math.PI * 3 - 0.004];
        b.lathe('felt', { profile: CAPE, seg: 90, arc, crease: 1.4, tint: TINT.felt });
        // a dark lining, so that the parted curtain has an inside
        const back = CAPE.filter((_, i) => i % 2 === 0)
          .map(([r, y]) => [r - 0.022, y + 0.004])
          .reverse();
        b.lathe('felt', { profile: back, seg: 52, arc, crease: 1.4, tint: TINT.feltDark });
        const turn = (r, y, w, tint) =>
          b.lathe('felt', {
            seg: 90,
            arc,
            crease: 1.4,
            tint,
            profile: [
              [r - 0.02, y - w * 0.5],
              [r + 0.002, y - w * 0.62],
              [r + 0.013, y - w * 0.2],
              [r + 0.009, y + w * 0.5],
              [r - 0.006, y + w * 0.62],
            ],
          });
        turn(0.598, -0.238, 0.034, TINT.feltPale);
        // edges of the curtains, piped
        for (const k of [-1, 1]) {
          const a = Math.PI - k * 0.016;
          edge = k;
          b.tube('felt', {
            path: CAPE.map(([r, y]) => [Math.sin(a) * (r + 0.004), y, Math.cos(a) * (r + 0.004)]),
            r: 0.0135,
            bend: 0,
            radial: 6,
            seg: 0.2,
            tint: TINT.feltPale,
          });
        }
        edge = 0;
        needlework(b);
      },
    );
  });
}
function needlework(b) {
  const on = (y) => {
    for (let i = 1; i < CAPE.length; i++)
      if (CAPE[i][1] >= y) {
        const [p, q] = [CAPE[i - 1], CAPE[i]];
        return p[0] + ((q[0] - p[0]) * (y - p[1])) / (q[1] - p[1]);
      }
    return CAPE[CAPE.length - 1][0];
  };
  const ring = (y, out, o, n) =>
    stitchRing(b, (a) => [Math.sin(a) * (on(y) + out), y, Math.cos(a) * (on(y) + out), Math.sin(a), 0, Math.cos(a)], o, n);
  ring(-0.18, 0.002, { len: 0.034, gap: 0.028, w: 0.0065 }, 96);
  ring(0.72, 0.002, { len: 0.03, gap: 0.024, w: 0.006 }, 60);
  // long seams, and where it has been let out and mended
  for (const a of [0.42, 2.0, 4.3, 5.86]) {
    const pts = [];
    for (let y = -0.17; y <= 0.72; y += 0.06)
      pts.push([Math.sin(a) * (on(y) + 0.002), y, Math.cos(a) * (on(y) + 0.002), Math.sin(a), 0, Math.cos(a)]);
    stitches(b, pts, { len: 0.034, gap: 0.03, w: 0.006 });
  }
  for (const [a, y, w, h] of [
    [1.15, 0.22, 0.13, 0.15],
    [5.1, 0.0, 0.15, 0.12],
  ])
    patch(b, on, a, y, w, h);
  for (const [a, y, r, t] of [
    [2.45, 0.56, 0.062, 0.2],
    [3.95, 0.4, 0.05, 0.15],
    [0.9, 0.62, 0.055, 0.17],
  ])
    b.at({ x: Math.sin(a) * (on(y) + 0.012), y, z: Math.cos(a) * (on(y) + 0.012) }, () => {
      const rot = facing([Math.sin(a), 0.22, Math.cos(a)], [0, -1, 0]);
      b.at({ rx: rot[0], ry: rot[1], rz: rot[2] }, () => waxSeal(b, { r, tails: t, seed: a }));
    });
  // lead shot sewn into the hem keeps it hanging straight
  for (let i = 0; i < FOLDS; i++) {
    const a = (TAU * i) / FOLDS;
    b.cyl('iron', { at: [Math.sin(a) * 0.592, -0.292, Math.cos(a) * 0.592], r: 0.014, h: 0.05, seg: 7, bevel: 0.003, tint: TINT.gun });
  }
}
function patch(b, on, a, y, w, h) {
  const n = 4;
  const pos = [];
  const nor = [];
  const idx = [];
  const edge = [];
  for (let i = 0; i <= n; i++)
    for (let k = 0; k <= n; k++) {
      const yy = y + h * (i / n - 0.5) + 0.02 * (k / n - 0.5);
      const r = on(yy) + 0.006;
      const aa = a + (w * (k / n - 0.5)) / r;
      pos.push(Math.sin(aa) * r, yy, Math.cos(aa) * r);
      nor.push(Math.sin(aa), 0, Math.cos(aa));
      if (i < n && k < n) {
        const q = i * (n + 1) + k;
        idx.push(q, q + 1, q + n + 2, q, q + n + 2, q + n + 1);
      }
    }
  const at = (i, k) => {
    const q = (i * (n + 1) + k) * 3;
    edge.push([pos[q], pos[q + 1], pos[q + 2], nor[q], nor[q + 1], nor[q + 2]]);
  };
  for (let k = 0; k < n; k++) at(0, k);
  for (let i = 0; i < n; i++) at(i, n);
  for (let k = n; k > 0; k--) at(n, k);
  for (let i = n; i > 0; i--) at(i, 0);
  b.mesh('felt', { pos, nor, idx, tint: TINT.feltPale });
  stitches(b, edge, { len: 0.02, gap: 0.016, w: 0.0055, loop: true });
}

// ---- parasol ---------------------------------------------------------------------------------
/** The scrap of cloth between the ribs follows whichever two it is stretched over. */
function spread(p) {
  const r = Math.hypot(p.x, p.z);
  const u = ((Math.atan2(p.x, p.z) + TAU) % TAU) / (TAU / RIBS);
  const i = Math.floor(u);
  const f = u - i;
  const k = smooth(clamp((r - 0.05) / 0.22));
  return [
    [`rib${i % RIBS}`, k * (1 - f)],
    [`rib${(i + 1) % RIBS}`, k * f],
    ['para', 1 - k],
  ];
}
const LINE = (z) => 0.05 + 0.1 * z - 0.62 * z * z; // height of a rib, z metres out from its hinge
function canopy(b) {
  const sag = (p) => {
    const a = Math.atan2(p.x, p.z);
    const r = Math.hypot(p.x, p.z);
    const u = Math.abs(Math.sin((RIBS * a) / 2)); // 0 on a rib, 1 half way
    const k = clamp((r - 0.1) / 0.4);
    const f = 1 - 0.2 * k * u;
    p.x *= f;
    p.z *= f;
    p.y -= 0.045 * k * u * (1 - 0.4 * k);
  };
  const top = [];
  for (let i = 0; i <= 7; i++) {
    const r = 0.06 + (0.44 * i) / 7;
    top.push([r, LINE(r - 0.05) + 0.045]);
  }
  b.bend(sag, () => {
    b.lathe('felt', { profile: [...top].reverse(), seg: 64, crease: 1.4, tint: TINT.felt });
    b.lathe('felt', {
      profile: top.filter((_, i) => i !== 1 && i !== 3).map(([r, y]) => [r - 0.004, y - 0.014]),
      seg: 32,
      crease: 1.4,
      tint: TINT.feltDark,
    });
    b.torus('felt', { at: [0, top[7][1] - 0.007, 0], R: 0.498, r: 0.0105, seg: 64, tubeSeg: 5, tint: TINT.feltPale });
    stitchRing(b, (a) => [Math.sin(a) * 0.45, LINE(0.4) + 0.047, Math.cos(a) * 0.45, 0, 1, 0], { len: 0.03, gap: 0.024, w: 0.006 }, 96);
  });
  // the crown: a brass cap, a cork, a loop to carry it by
  b.lathe('brass', {
    seg: 20,
    crease: 0.7,
    tint: TINT.brass,
    profile: [
      [0.085, 0.052],
      [0.095, 0.075],
      [0.08, 0.1],
      [0.04, 0.112],
      [0.03, 0.135],
      [0.044, 0.15],
      [0.044, 0.165],
      [0.026, 0.18],
      [0, 0.184],
    ],
  });
  b.cyl('leather', { at: [0, 0.18, 0], r: 0.028, r2: 0.034, h: 0.045, seg: 10, bevel: 0.006, tint: TINT.cork });
  b.lathe('steel', {
    seg: 12,
    tint: TINT.gun,
    profile: [
      [0, -0.05],
      [0.05, -0.05],
      [0.055, -0.03],
      [0.05, 0.02],
      [0.035, 0.05],
    ],
  });
}
function rib(b) {
  const path = [];
  for (let i = 0; i <= 9; i++) {
    const z = (0.7 * i) / 9;
    path.push([0, LINE(z) - 0.03, z]);
  }
  b.tube('brass', { path, r: 0.0125, bend: 0, radial: 6, seg: 99, taper: (t) => 1 - 0.45 * t, tint: TINT.brass });
  b.cyl('brass', { at: [0, LINE(0.36) - 0.05, 0.36], rot: [1.95, 0, 0], r: 0.0185, h: 0.035, seg: 8, bevel: 0.004, tint: TINT.brassOld });
  b.sphere('leather', { at: [0, LINE(0.7) - 0.058, 0.705], r: 0.027, seg: 9, rings: 5, tint: TINT.cork });
}
function weight(b) {
  b.cyl('cloth', { at: [0, -0.19, 0], r: 0.0032, h: 0.16, seg: 4, bevel: 0, caps: 'none', tint: TINT.thread });
  b.lathe('iron', {
    at: [0, -0.262, 0],
    seg: 8,
    crease: 0.9,
    tint: TINT.gun,
    profile: [
      [0, 0],
      [0.02, 0.004],
      [0.023, 0.02],
      [0.016, 0.058],
      [0.007, 0.076],
      [0, 0.078],
    ],
  });
}

// ---- legs ------------------------------------------------------------------------------------
function barrel(b) {
  b.lathe('steel', {
    seg: 14,
    crease: 0.5,
    tint: TINT.gun,
    profile: [
      [0.036, -BAR],
      [0.05, -BAR + 0.004],
      [0.052, -BAR + 0.04],
      [0.04, -BAR + 0.05],
      [0.04, -0.09],
      [0.05, -0.08],
      [0.05, -0.05],
      [0.03, -0.035],
      [0.027, 0.02],
      [0, 0.024],
    ],
  });
  for (const y of [-BAR + 0.075, -0.12]) b.cyl('brass', { at: [0, y, 0], r: 0.0455, h: 0.018, seg: 14, bevel: 0.004, tint: TINT.brass });
  // felt sleeve, laced up the back: even its knees are muffled
  b.lathe('felt', {
    seg: 14,
    crease: 1,
    tint: TINT.felt,
    profile: [
      [0.044, -0.41],
      [0.053, -0.4],
      [0.056, -0.34],
      [0.051, -0.29],
      [0.057, -0.24],
      [0.052, -0.19],
      [0.044, -0.175],
    ],
  });
  b.tube('brass', {
    path: [
      [0.047, -0.1, 0.02],
      [0.075, -0.2, 0.035],
      [0.075, -0.42, 0.035],
      [0.046, -0.52, 0.02],
    ],
    r: 0.0075,
    bend: 0.05,
    radial: 6,
    tint: TINT.copper,
  });
}
/** Hangs up its own +y: the origin is at the ankle, the top end slides in the barrel. */
function rod(b) {
  b.cyl('steel', { at: [0, 0.05, 0], r: 0.024, h: ROD - 0.05, seg: 10, bevel: 0.003, gloss: 0.5, tint: [0.72, 0.72, 0.7] });
  b.lathe('brass', {
    seg: 14,
    crease: 0.7,
    tint: TINT.brass,
    profile: [
      [0.02, 0.0],
      [0.034, 0.02],
      [0.036, 0.05],
      [0.028, 0.075],
      [0.034, 0.085],
      [0.034, 0.1],
      [0.024, 0.11],
    ],
  });
}
function foot(b) {
  b.lathe('leather', {
    seg: 18,
    crease: 0.8,
    tint: TINT.cork,
    profile: [
      [0, 0],
      [0.092, 0],
      [0.1, 0.008],
      [0.098, 0.03],
      [0.088, 0.036],
    ],
  });
  b.lathe('felt', {
    seg: 18,
    crease: 1,
    tint: TINT.feltDark,
    profile: [
      [0.092, 0.034],
      [0.101, 0.044],
      [0.093, 0.058],
      [0.06, 0.07],
    ],
  });
  b.lathe('brass', {
    seg: 16,
    crease: 0.7,
    tint: TINT.brass,
    profile: [
      [0.075, 0.062],
      [0.07, 0.078],
      [0.042, 0.092],
      [0.034, 0.118],
      [0, 0.126],
    ],
  });
}

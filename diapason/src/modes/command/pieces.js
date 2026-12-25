// The toys on the chart: the brass drum, the little station with its towns, guns, shutters, enamel ships, rakes, sleeves.
// Models lie in the chart's plane: x to your right, y up, z toward you (so the chart's own y is -z).
import * as THREE from 'three';
import { ModelBuilder } from '../../gfx/builder.js';
import { TAU, makeRng } from '../../core/util.js';
import { BATTERIES, DISTRICTS, YOKE } from './plan.js';

const HALF = Math.PI / 2;
const model = (fn) => {
  const b = new ModelBuilder();
  fn(b);
  return b.geometry();
};
/** One sheet of lettering, drawn once. */
export class Sheet {
  constructor(size = 1024) {
    this.c = document.createElement('canvas');
    this.c.width = this.c.height = this.size = size;
    this.g = this.c.getContext('2d');
    this.x = this.y = this.row = 0;
    this.at = {};
  }
  add(name, w, h, draw) {
    if (this.x + w > this.size) [this.x, this.y, this.row] = [0, this.y + this.row, 0];
    const { g, x, y, size } = this;
    g.save();
    g.translate(x, y);
    draw(g, w, h);
    g.restore();
    this.at[name] = [(x + 1) / size, 1 - (y + h - 1) / size, (x + w - 1) / size, 1 - (y + 1) / size];
    this.x += w;
    this.row = Math.max(this.row, h);
  }
  texture() {
    const t = new THREE.CanvasTexture(this.c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  }
}
/** Lettering as large as fits. */
export function write(g, text, x, y, w, size, font, color, align = 'center') {
  g.font = `${size}px ${font}`;
  const k = Math.min(1, w / Math.max(1, g.measureText(text).width));
  g.font = `${size * k}px ${font}`;
  g.fillStyle = color;
  g.textAlign = align;
  g.textBaseline = 'middle';
  g.fillText(text, x, y);
}
export const TITLE = '"Federo","Gill Sans",sans-serif';
export const BODY = '"Sofia Sans Semi Condensed","Arial Narrow",sans-serif';
export const INK = '#17130f';
export const PAPER = '#f3ead6';

// ---- the drum ------------------------------------------------------------------------------------------
/** Brass ring that carries the glass. It stands on the table's own bezel and hides what was left lying about under it. */
export const drum = () =>
  model((b) => {
    b.lathe('brass', { profile: [[1.198, -0.05], [1.198, -0.014], [1.186, 0.002], [1.178, 0.012], [1.114, 0.012], [1.1, 0.006], [1.088, -0.004]], seg: 80, crease: 0.9, gloss: 0.8 }); // prettier-ignore
    for (let i = 0; i < 72; i++) {
      const a = (i / 72) * TAU;
      const l = i % 6 ? 0.016 : 0.04;
      b.at({ x: Math.sin(a) * 1.147, y: 0.0126, z: Math.cos(a) * 1.147, ry: a }, () => b.quad('enamel', { tint: 'ink', p: [[-0.0021, 0, l / 2], [0.0021, 0, l / 2], [0.0021, 0, -l / 2], [-0.0021, 0, -l / 2]], nu: 1, nv: 1 })); // prettier-ignore
    }
    // somebody has let a ring into it for the tea, just where the tea always is
    b.lathe('brass', {
      at: [0.775, 0.008, 0.85],
      profile: [
        [0.066, 0],
        [0.066, 0.012],
        [0.06, 0.017],
        [0.05, 0.016],
        [0.047, 0.006],
      ],
      seg: 24,
      gloss: 0.7,
    });
    for (let i = 0; i < 12; i++) {
      const a = ((i + 0.5) / 12) * TAU;
      b.sphere('brass', { at: [Math.sin(a) * 1.147, 0.008, Math.cos(a) * 1.147], r: 0.0085, seg: 8, rings: 4, sy: 0.6, gloss: 0.6 });
    }
  });

// ---- the station -----------------------------------------------------------------------------------------
const TX = Math.abs(DISTRICTS[0].x);
const W = 0.076; // half the width of a tine
const Y0 = -0.265;
const Y1 = 0.578;
const TOP = 0.026; // where the towns stand
export const OUT = 0.058; // the lamps, outward from the middle of a tine
export const SHUT = 0.09; // and the shutters

/** The fork, seen from above: two tines, a bend, a short stem. grow makes it wider all round. */
function fork(grow) {
  const p = [];
  const o = TX + W + grow;
  const i = TX - W - grow;
  const k = 0.62; // the bend is flatter than a half circle, to leave room for the stem
  p.push([o, Y1 - 0.02], [o - 0.02, Y1 + grow], [i + 0.02, Y1 + grow], [i, Y1 - 0.02]);
  for (let n = 0; n <= 14; n++) {
    const a = (n / 14) * Math.PI;
    p.push([Math.cos(a) * i, Y0 - Math.sin(a) * i * k]);
  }
  p.push([-i, Y1 - 0.02], [-i - 0.02, Y1 + grow], [-o + 0.02, Y1 + grow], [-o, Y1 - 0.02]);
  const s = 0.045 + grow;
  const low = Y0 - o * k;
  for (let n = 0; n <= 7; n++) {
    const a = Math.PI + (n / 7) * 1.42;
    p.push([Math.cos(a) * o, Y0 + Math.sin(a) * o * k]);
  }
  p.push([-s, low - 0.05], [-s * 1.5, low - 0.075], [-s * 1.5, low - 0.12], [s * 1.5, low - 0.12], [s * 1.5, low - 0.075], [s, low - 0.05]);
  for (let n = 7; n >= 0; n--) {
    const a = TAU - (n / 7) * 1.42;
    p.push([Math.cos(a) * o, Y0 + Math.sin(a) * o * k]);
  }
  return p.reverse();
}
/** Houses of one district: [x, y, w, d, h, turn] in station space, and where their windows are. */
function town(d) {
  const rng = makeRng(`town${d.name}`);
  const houses = [];
  const glints = [];
  for (let r = 0; r < 5; r++)
    for (let c = 0; c < 3; c++) {
      if (rng() < 0.08) continue;
      const x = d.x + d.side * (-0.047 + c * 0.033) + rng.range(-0.002, 0.002);
      const y = d.y - 0.076 + r * 0.038 + rng.range(-0.002, 0.002);
      const h = 0.012 + 0.026 * Math.pow(rng(), 1.6) + (c === 0 ? 0.008 : 0);
      const w = rng.range(0.019, 0.027);
      const l = rng.range(0.021, 0.031);
      houses.push([x, y, w, l, h, rng.int(0, 2)]);
      // windows look toward you, because that is where you are; a skylight on some
      const n = h > 0.024 ? 2 : 1;
      for (let i = 0; i < n; i++) glints.push([x + rng.range(-0.003, 0.003), y - l / 2, TOP + 0.006 + i * 0.012, w * 0.6, 0.0042, rng(), d.i]);
      if (rng() < 0.6) glints.push([x, y + rng.range(-0.004, 0.004), TOP + h + 0.0065, 0.005, 0.005, rng(), d.i]);
    }
  // one thing people would tell you to turn left at
  houses.push([d.x - d.side * 0.047, d.y + 0.002, 0.018, 0.018, 0.058, 3]);
  glints.push([d.x - d.side * 0.047, d.y - 0.0095, TOP + 0.047, 0.008, 0.008, 0.1, d.i]);
  return { houses, glints };
}
export const TOWNS = DISTRICTS.map(town);

const WALLS = [0xeadfc6, 0xd9c7a2, 0xb06a4c, 0x7d9a8a, 0xe6d2b0];
const ROOFS = [0x8a4634, 0x4d6b60, 0x6b3a2e, 0x9a5a3c];
export const station = () =>
  model((b) => {
    const lie = (y, fn) => b.at({ y, rx: -HALF }, fn);
    lie(0.001, () => b.extrude('brass', { shape: fork(0.008), d: 0.012, bevel: 0.004, back: false, gloss: 0.8 }));
    lie(0.011, () => b.extrude('walnut', { shape: fork(-0.002), d: TOP - 0.011, bevel: 0.004, back: false }));
    TOWNS.forEach((t, k) => {
      const rng = makeRng(`paint${k}`);
      for (const [x, y, w, l, h, kind] of t.houses) {
        const tint = rng.pick(WALLS);
        const roof = rng.pick(ROOFS);
        b.box('enamel', { at: [x, TOP - 0.001, -y], size: [w, h + 0.001, l], tint, gloss: 1.5, bevel: 0.0012, skip: 'y-' });
        if (kind === 3) {
          b.lathe('brass', {
            at: [x, TOP + h - 0.001, -y],
            profile: [
              [0.0125, 0],
              [0.0105, 0.006],
              [0.004, 0.013],
              [0.0015, 0.024],
              [0, 0.026],
            ],
            seg: 8,
          });
        } else if (kind === 2)
          b.box('enamel', { at: [x, TOP + h - 0.001, -y], size: [w * 0.8, 0.004, l * 0.8], tint: roof, bevel: 0.001, skip: 'y-' });
        else {
          // a pitched roof
          const [a, c, z] = [w / 2 + 0.001, l / 2 + 0.001, TOP + h - 0.0005];
          const r = 0.008;
          b.quad('enamel', {
            tint: roof,
            gloss: 1.4,
            p: [
              [x - a, z, -y + c],
              [x + a, z, -y + c],
              [x + a, z + r, -y],
              [x - a, z + r, -y],
            ],
            nu: 1,
            nv: 1,
          });
          b.quad('enamel', {
            tint: roof,
            gloss: 1.4,
            p: [
              [x + a, z, -y - c],
              [x - a, z, -y - c],
              [x - a, z + r, -y],
              [x + a, z + r, -y],
            ],
            nu: 1,
            nv: 1,
          });
        }
      }
    });
    // rows of lamp collars, one street of them to each district
    for (const d of DISTRICTS) {
      b.box('brass', { at: [d.x + d.side * OUT, TOP - 0.001, -d.y], size: [0.02, 0.0035, 0.168], bevel: 0.0012, skip: 'y-', gloss: 0.8 });
      for (let i = 0; i < 3; i++)
        b.cyl('brass', { at: [d.x + d.side * OUT, TOP, -(d.y + (i - 1) * 0.055)], r: 0.0165, h: 0.006, seg: 12, bevel: 0.0015 });
    }
    // sockets for the guns
    for (const g of BATTERIES) {
      b.lathe('brass', {
        at: [g.x, 0, -g.y],
        profile: [
          [0.061, 0],
          [0.058, 0.01],
          [0.044, 0.015],
          [0.03, 0.016],
        ],
        seg: 22,
        gloss: 0.8,
      });
      if (g.side) b.box('brass', { at: [g.x - g.side * 0.05, 0.001, -g.y], size: [0.06, 0.011, 0.034], bevel: 0.002, skip: 'y-' });
      for (let i = 0; i < 3; i++) {
        const [x, y] = gunLamp(g, i);
        b.cyl('brass', { at: [x, 0.004, -y], r: 0.0125, h: 0.008, seg: 10, bevel: 0.0015 });
      }
    }
    // Three rides on a bridge between the tines
    b.box('walnut', { at: [0, 0.002, -BATTERIES[2].y], size: [TX * 2 - W * 2 + 0.02, 0.012, 0.05], bevel: 0.003, skip: 'y-' });
    for (const s of [-1, 1])
      b.box('brass', { at: [0, 0.004, -BATTERIES[2].y + s * 0.027], size: [TX * 2 - W * 2 + 0.02, 0.013, 0.006], bevel: 0.0015, skip: 'y-' });
    // the Yoke: everybody you know
    b.lathe('enamel', {
      at: [YOKE.x, TOP - 0.002, -YOKE.y],
      tint: 'cream',
      gloss: 0.8,
      profile: [
        [0.052, 0],
        [0.05, 0.012],
        [0.04, 0.03],
        [0.022, 0.041],
        [0, 0.044],
      ],
      seg: 26,
      crease: 1.2,
    });
    b.lathe('brass', {
      at: [YOKE.x, TOP - 0.002, -YOKE.y],
      profile: [
        [0.058, 0],
        [0.057, 0.007],
        [0.05, 0.009],
      ],
      seg: 26,
    });
    b.lathe('brass', {
      at: [YOKE.x, TOP + 0.04, -YOKE.y],
      profile: [
        [0.012, 0],
        [0.007, 0.006],
        [0.004, 0.02],
        [0, 0.024],
      ],
      seg: 10,
    });
  });
/** Where lamp i of a gun stands: behind it, on the side away from its arc. */
export function gunLamp(g, i) {
  const a = g.dir + Math.PI + (i - 1) * 0.62;
  return [g.x - Math.sin(a) * 0.0605, g.y + Math.cos(a) * 0.0605];
}
/** Lamps for the Yoke, along the bend. */
export function yokeLamp(i, n) {
  const a = -HALF + (i - (n - 1) / 2) * 0.21;
  return [Math.cos(a) * (TX - 0.012), Y0 + Math.sin(a) * (TX - 0.012) * 0.62 - 0.004 + 0.0];
}

export const gun = () =>
  model((b) => {
    b.lathe('enamel', {
      tint: 0xa8432f,
      gloss: 0.8,
      profile: [
        [0.041, 0.012],
        [0.041, 0.02],
        [0.036, 0.034],
        [0.026, 0.041],
        [0, 0.042],
      ],
      seg: 22,
      crease: 1.2,
    });
    b.lathe('brass', {
      profile: [
        [0.044, 0.012],
        [0.044, 0.018],
        [0.041, 0.021],
      ],
      seg: 22,
    });
    for (const s of [-1, 1]) {
      b.lathe('brass', {
        at: [s * 0.0125, 0.027, -0.026],
        rot: [-HALF, 0, 0],
        profile: [
          [0.0085, 0],
          [0.0072, 0.02],
          [0.0062, 0.058],
          [0.0088, 0.06],
          [0.0088, 0.07],
          [0.0045, 0.071],
        ],
        seg: 10,
        gloss: 0.7,
      });
    }
    b.box('brass', { at: [0, 0.018, -0.042], size: [0.036, 0.018, 0.012], bevel: 0.002 });
  });
/** One louvre of the shutters, standing on its pin, face along x. */
export const slat = () =>
  model((b) => {
    b.box('enamel', { at: [0, 0.002, 0], size: [0.041, 0.036, 0.0045], tint: 0xd59a34, gloss: 0.8, bevel: 0.0016 });
    b.box('brass', { at: [0, 0.038, 0], size: [0.043, 0.005, 0.0075], bevel: 0.0015 });
    b.cyl('brass', { at: [0, -0.002, 0], r: 0.0045, h: 0.006, seg: 7 });
  });
/** A lit thing of any size: a unit dome and a unit box. Colour and brightness come with each copy. */
export const dome = () =>
  model((b) => b.sphere('glowing', { at: [0, -1, 0], r: 1, from: 0, to: HALF, sy: 0.85, seg: 12, rings: 5, tint: 0xffffff, power: 4 }));
export const pane = () => model((b) => b.box('glowing', { at: [0, -0.5, 0], size: [1, 1, 1], tint: 0xffffff, power: 4, bevel: 0 }));

// ---- ships --------------------------------------------------------------------------------------------------
const FELT = 0x3a3f78;
const pin = (b, h, r = 0.012) => {
  b.lathe('brass', {
    profile: [
      [r, 0],
      [r * 0.92, 0.003],
      [r * 0.24, 0.006],
      [r * 0.2, h],
    ],
    seg: 10,
  });
};
/** Each is one enamel counter on a pin, nose along -z. */
export const SHIP_MODELS = {
  // small, pale, all wing
  moths: (b) => {
    pin(b, 0.03, 0.0105);
    b.at({ y: 0.032 }, () => {
      for (const s of [-1, 1]) {
        const w = [
          [0.003 * s, -0.017],
          [0.034 * s, 0.008],
          [0.03 * s, 0.021],
          [0.013 * s, 0.012],
          [0.003 * s, 0.016],
        ];
        b.at({ rz: s * 0.22, rx: HALF }, () =>
          b.extrude('enamel', { shape: s > 0 ? w : w.reverse(), d: 0.0045, center: true, bevel: 0.0012, tint: 0xcfe0ff, gloss: 0.7 }),
        );
      }
      b.sphere('felt', { at: [0, -0.007, 0], r: 0.007, sy: 1, seg: 8, rings: 5, tint: FELT });
      b.sphere('glowing', { at: [0, -0.005, -0.012], r: 0.005, seg: 7, rings: 4, tint: 0x7ff0e0, power: 5 });
    });
  },
  // fat, red, nose heavy
  bombers: (b) => {
    pin(b, 0.03, 0.014);
    b.at({ y: 0.04 }, () => {
      b.lathe('enamel', {
        rot: [-HALF, 0, 0],
        at: [0, 0, 0.034],
        tint: 0xd84f38,
        gloss: 0.7,
        profile: [
          [0.0, 0],
          [0.009, 0.002],
          [0.016, 0.02],
          [0.0205, 0.042],
          [0.0185, 0.058],
          [0.009, 0.068],
          [0, 0.07],
        ],
        seg: 14,
        crease: 1.4,
      });
      b.lathe('brass', {
        rot: [-HALF, 0, 0],
        at: [0, 0, 0.004],
        profile: [
          [0.0195, 0],
          [0.0215, 0.002],
          [0.0215, 0.007],
          [0.0205, 0.009],
        ],
        seg: 14,
      });
      for (const s of [-1, 1])
        b.box('enamel', { at: [s * 0.019, -0.002, 0.026], rot: [0, s * 0.35, 0], size: [0.022, 0.004, 0.016], tint: 0x7a2418, bevel: 0.001 });
      b.box('enamel', { at: [0, 0.006, 0.027], size: [0.004, 0.018, 0.016], tint: 0x7a2418, bevel: 0.001 });
    });
  },
  // a blunt tug with its arms out
  tender: (b) => {
    pin(b, 0.02, 0.022);
    b.at({ y: 0.026 }, () => {
      b.box('felt', { at: [0, -0.004, 0.008], size: [0.066, 0.034, 0.098], tint: FELT, bevel: 0.012 });
      b.box('enamel', { at: [0, 0.03, 0.022], size: [0.044, 0.02, 0.042], tint: 0xe0a83c, gloss: 0.7, bevel: 0.005 });
      b.cyl('brass', { at: [0, 0.05, 0.03], r: 0.009, h: 0.018, seg: 10, bevel: 0.002 });
      b.box('enamel', { at: [0, 0.006, 0.008], size: [0.07, 0.007, 0.102], tint: 0xe0a83c, gloss: 0.7, bevel: 0.002 });
      for (const s of [-1, 1]) {
        b.tube('brass', {
          path: [
            [s * 0.026, 0.008, -0.036],
            [s * 0.046, 0.008, -0.062],
            [s * 0.026, 0.008, -0.086],
          ],
          r: 0.0055,
          radial: 7,
          bend: 0.016,
          caps: true,
        });
        b.sphere('glowing', { at: [s * 0.018, 0.026, -0.036], r: 0.0065, seg: 8, rings: 5, tint: 0x7ff0e0, power: 5 });
      }
    });
  },
  // the big one: a drum of felt with a mouth
  big: (b) => {
    b.lathe('felt', {
      tint: 0x2a2c5e,
      profile: [
        [0.12, 0.002],
        [0.136, 0.016],
        [0.138, 0.05],
        [0.118, 0.084],
        [0.07, 0.105],
        [0, 0.112],
      ],
      seg: 34,
      crease: 1.3,
    });
    b.lathe('enamel', {
      tint: 0x17152c,
      gloss: 0.6,
      profile: [
        [0.142, 0.026],
        [0.146, 0.03],
        [0.146, 0.042],
        [0.142, 0.046],
      ],
      seg: 34,
    });
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * TAU + 0.314;
      if (Math.cos(a) < -0.85) continue;
      b.sphere('glowing', { at: [Math.sin(a) * 0.144, 0.03, Math.cos(a) * 0.144], r: 0.0075, seg: 8, rings: 5, tint: 0xa890ff, power: 6 });
    }
    // the mouth, toward -z
    b.lathe('brass', {
      at: [0, 0.052, -0.112],
      rot: [-HALF, 0, 0],
      profile: [
        [0.03, 0],
        [0.034, 0.03],
        [0.056, 0.062],
        [0.074, 0.074],
        [0.076, 0.079],
        [0.068, 0.078],
      ],
      seg: 24,
      crease: 1,
    });
    b.lathe('enamel', {
      at: [0, 0.052, -0.184],
      rot: [HALF, 0, 0],
      tint: 0x07060d,
      profile: [
        [0.066, 0],
        [0.046, 0.016],
        [0.026, 0.05],
        [0, 0.052],
      ],
      seg: 24,
    });
    for (let i = 0; i < 3; i++)
      b.lathe('brass', {
        at: [0, 0.098 + i * 0.006, 0.0],
        profile: [
          [0.05 - i * 0.017, 0],
          [0.047 - i * 0.017, 0.006],
          [0.036 - i * 0.017, 0.007],
        ],
        seg: 20,
      });
  },
};
export const ship = (kind) => model(SHIP_MODELS[kind]);

// ---- the people round the table --------------------------------------------------------------------------------
/** A croupier's rake: the blade at the origin, the stick running back along +z and slightly up. */
export const rake = () =>
  model((b) => {
    b.box('brass', { at: [0, 0.003, 0], size: [0.15, 0.022, 0.006], bevel: 0.002, gloss: 0.8 });
    for (const s of [-1, 1]) b.box('brass', { at: [s * 0.073, 0.003, -0.012], size: [0.006, 0.022, 0.026], bevel: 0.002, gloss: 0.8 });
    b.tube('brass', {
      path: [
        [0, 0.018, 0.002],
        [0, 0.03, 0.05],
      ],
      r: 0.0062,
      radial: 7,
      caps: true,
    });
    b.tube('walnut', {
      path: [
        [0, 0.03, 0.05],
        [0, 0.2, 1.75],
      ],
      r: 0.0066,
      radial: 7,
      tint: 0x9a6a3c,
    });
  });
/** Somebody's hand and sleeve round the stick. The hand is at the origin, the arm goes back along +z. */
export const sleeve = () =>
  model((b) => {
    const skin = 0xb98a68;
    b.sphere('skin', { at: [0, -0.03, 0.03], r: 0.031, sy: 0.86, seg: 12, rings: 8, tint: skin });
    for (let i = 0; i < 4; i++) b.tube('skin', { path: [[-0.021 + i * 0.014, 0.018, 0.034], [-0.023 + i * 0.015, 0.021, 0.004], [-0.021 + i * 0.014, -0.004, -0.012], [-0.017 + i * 0.012, -0.019, 0.006]], r: 0.0082, radial: 7, bend: 0.01, caps: true, tint: skin }); // prettier-ignore
    b.tube('skin', {
      path: [
        [-0.03, 0.006, 0.036],
        [-0.034, 0.013, 0.008],
        [-0.02, 0.012, -0.014],
      ],
      r: 0.0092,
      radial: 7,
      bend: 0.012,
      caps: true,
      tint: skin,
    });
    // the arm comes up over the edge of the table from somebody sitting low, so a cuff and a sleeve are all you get
    b.tube('cloth', {
      path: [
        [0, -0.004, 0.05],
        [0, -0.012, 0.09],
      ],
      r: 0.0335,
      radial: 14,
      tint: 0xf1e8d2,
      caps: true,
    });
    b.tube('cloth', {
      path: [
        [0, -0.01, 0.08],
        [0, -0.03, 0.14],
        [0.01, -0.34, 0.33],
        [0.01, -0.6, 0.44],
      ],
      r: 0.045,
      radial: 14,
      bend: 0.1,
      seg: 0.04,
      tint: 0x27443c,
      caps: true,
    });
    b.lathe('cloth', {
      at: [0, -0.009, 0.076],
      rot: [HALF + 0.24, 0, 0],
      tint: 0x1d342e,
      profile: [
        [0.037, -0.002],
        [0.048, 0],
        [0.05, 0.03],
        [0.046, 0.034],
      ],
      seg: 16,
    });
    for (let i = 0; i < 2; i++) b.sphere('brass', { at: [0.034, 0.024 - i * 0.008, 0.096 + i * 0.024], r: 0.0062, seg: 7, rings: 4 });
  });

// ---- lettering ------------------------------------------------------------------------------------------------------
const plate = (g, w, h, text, font, size, paper = PAPER, ink = INK) => {
  g.fillStyle = paper;
  g.fillRect(0, 0, w, h);
  write(g, text, w / 2, h * 0.53, w * 0.9, size, font, ink);
};
const DISC = ['#b8452f', '#d9a03a', '#6fae97', '#e6dcc3'];
/** What each slider is for, in a picture: barrels, louvres, a spanner, a turn. */
function icon(g, k, w, h) {
  g.fillStyle = DISC[k];
  g.fillRect(0, 0, w, h);
  g.strokeStyle = g.fillStyle = k === 0 ? PAPER : INK;
  g.lineCap = 'round';
  g.lineWidth = 12;
  g.translate(w / 2, h / 2);
  const line = (...p) => {
    g.beginPath();
    p.forEach((q, i) => (i ? g.lineTo(...q) : g.moveTo(...q)));
    g.stroke();
  };
  if (k === 0) {
    g.beginPath();
    g.arc(0, 16, 24, 0, TAU);
    g.fill();
    for (const s of [-11, 11]) line([s, 10], [s, -42]);
  } else if (k === 1) {
    for (let i = -1; i <= 1; i++) line([-30, i * 25 + 9], [30, i * 25 - 9]);
  } else if (k === 2) {
    line([-28, 28], [16, -16]);
    g.beginPath();
    g.arc(23, -23, 17, -0.2, 4.95);
    g.stroke();
  } else {
    g.beginPath();
    g.arc(0, 4, 28, 2.6, 6.6);
    g.stroke();
    line([10, 4], [30, 16], [42, -6]);
  }
}
export const WORDS = ['GUNS', 'SHUTTERS', 'REPAIR', 'TRIM'];
export function sheet() {
  const s = new Sheet(1024);
  for (const d of DISTRICTS) s.add(d.name, 340, 84, (g, w, h) => plate(g, w, h, d.name, TITLE, 62));
  for (const b of BATTERIES) s.add(`b${b.n}`, 128, 128, (g, w, h) => plate(g, w, h, String(b.n), TITLE, 112));
  s.add('yoke', 340, 84, (g, w, h) => plate(g, w, h, 'The Yoke', TITLE, 62));
  for (const t of WORDS) s.add(t, 340, 84, (g, w, h) => plate(g, w, h, t, BODY, 66));
  for (let n = 0; n <= 12; n++) s.add(`n${n}`, 100, 62, (g, w, h) => plate(g, w, h, String(n), TITLE, 58));
  for (let k = 0; k < 4; k++) s.add(`icon${k}`, 128, 128, (g, w, h) => icon(g, k, w, h));
  s.add('WIND', 680, 100, (g, w, h) => plate(g, w, h, 'WIND.  TWELVE MEASURES.', BODY, 60, '#c79a45', '#1b1509'));
  return s;
}
/** Names beside the streets and numbers on the guns, all on one mesh. */
export const plates = (s) =>
  model((b) => {
    const lay = (name, x, y, w, h, up) => {
      const [u0, v0, u1, v1] = s.at[name];
      b.quad('enamel', { tint: 0xffffff, gloss: 0.9, p: [[x - w / 2, up, -y + h / 2], [x + w / 2, up, -y + h / 2], [x + w / 2, up, -y - h / 2], [x - w / 2, up, -y - h / 2]], uv01: [u0, v0, u1, v1], nu: 1, nv: 1 }); // prettier-ignore
    };
    for (const d of DISTRICTS) lay(d.name, d.x - d.side * (W + 0.084), d.y, 0.15, 0.037, 0.0035);
    lay('yoke', 0, YOKE.y + 0.105, 0.15, 0.037, 0.0035);
    // round enamel tops for the guns
    for (const g of BATTERIES) {
      const [u0, v0, u1, v1] = s.at[`b${g.n}`];
      const pos = [];
      const nor = [];
      const uv = [];
      const idx = [];
      for (let i = 0; i <= 20; i++) {
        const a = (i / 20) * TAU;
        const [c, q] = [Math.cos(a), Math.sin(a)];
        pos.push(g.x + c * 0.0345, 0.0588, -g.y - q * 0.0345);
        nor.push(0, 1, 0);
        uv.push((u0 + u1) / 2 + (c * (u1 - u0)) / 2.1, (v0 + v1) / 2 + (q * (v1 - v0)) / 2.1);
        if (i > 1) idx.push(0, i - 1, i);
      }
      b.mesh('enamel', { pos, nor, uv, idx, rawUV: true, tint: 0xffffff });
    }
  });
/** What a flag flies from: one metre tall, scaled down to fit. */
export const pole = () =>
  model((b) => {
    b.cyl('brass', { at: [0, 0, 0], r: 0.0028, h: 1, seg: 6 });
    b.cyl('brass', { at: [0, 0, 0], r: 0.012, h: 0.03, seg: 10 });
  });

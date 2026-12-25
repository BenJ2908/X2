// Small things for hands that are not holding a gun: body.setHeld('mug').
// Each stands in the hand with its handle at the origin: y up along the thumb, -z the way the fingers point.
//   level: the forearm is kept up so that nothing spills   left: carried in the left hand   at: nudge from the palm
const mug = (b, r, h, tint, inside) => {
  b.lathe('enamel', {
    at: [0, -h * 0.5, 0],
    // prettier-ignore
    profile: [
      [0, 0], [r * 0.86, 0], [r * 0.95, 0.004], [r, 0.012], [r, h - 0.003],
      [r - 0.002, h], [r - 0.005, h - 0.002], [r - 0.006, 0.02], [0, 0.018],
    ],
    tint,
    seg: 14,
  }); // prettier-ignore
  b.cyl('rubber', { at: [0, h * 0.28, 0], r: r - 0.006, h: 0.002, tint: inside, gloss: 1.6, seg: 14 });
};

export const PROPS = {
  mug: {
    level: true,
    at: [0, 0.005, -0.012],
    build(b) {
      mug(b, 0.043, 0.088, 'ivory', 0x4a2412);
      b.torus('enamel', { at: [0, 0, 0.05], r: 0.023, r2: 0.0065, ry: Math.PI / 2, tint: 'ivory', seg: 12 });
      b.cyl('enamel', { at: [0, 0.022, 0], r: 0.0436, h: 0.009, tint: 'oxide', seg: 14 });
    },
  },
  flask: {
    level: true,
    at: [0, -0.03, -0.01],
    build(b) {
      // prettier-ignore
      const side = [[0, 0], [0.036, 0], [0.039, 0.006], [0.039, 0.15], [0.034, 0.168], [0.024, 0.18], [0.024, 0.19], [0, 0.19]];
      b.lathe('enamel', { at: [0, -0.1, 0], profile: side, tint: 'bottle', seg: 14 });
      b.lathe('steel', {
        at: [0, 0.088, 0],
        profile: [
          [0, 0],
          [0.027, 0],
          [0.029, 0.004],
          [0.028, 0.04],
          [0.024, 0.046],
          [0, 0.047],
        ],
        seg: 14,
      });
      b.cyl('enamel', { at: [0, -0.02, 0], r: 0.0397, h: 0.012, tint: 'cream', seg: 14 });
    },
  },
  lamp: {
    at: [0, 0.0, -0.01],
    level: true,
    build(b) {
      b.cyl('enamel', { at: [0, -0.105, 0], r: 0.034, h: 0.07, tint: 'ink', seg: 12 });
      b.cyl('brass', { at: [0, -0.04, 0], r: 0.036, h: 0.008, seg: 12 });
      b.cyl('rubber', { at: [0, -0.032, 0], r: 0.016, h: 0.075, tint: 'ink', seg: 8 });
      b.cyl('enamel', { at: [0, 0.045, 0.02], rot: [-Math.PI / 2, 0, 0], r: 0.036, r2: 0.05, h: 0.075, tint: 'ink', seg: 14 });
      b.cyl('brass', { at: [0, 0.045, -0.055], rot: [-Math.PI / 2, 0, 0], r: 0.052, h: 0.01, seg: 14 });
      b.cyl('glowing', { at: [0, 0.045, -0.062], rot: [-Math.PI / 2, 0, 0], r: 0.044, h: 0.004, tint: 0xffe2a8, power: 5, seg: 14 });
    },
  },
  /** Brass, three draws, somebody else's. */
  spyglass: {
    at: [0, 0, -0.01],
    build(b) {
      b.at({ rx: -Math.PI / 2 + 0.25 }, () => {
        b.cyl('leather', { at: [0, -0.12, 0], r: 0.031, h: 0.2, tint: 'oxblood', seg: 14 });
        for (const [y, r, h] of [[-0.135, 0.034, 0.016], [0.08, 0.033, 0.014], [0.094, 0.026, 0.13], [0.224, 0.029, 0.01], [0.234, 0.021, 0.1], [0.334, 0.026, 0.02]]) // prettier-ignore
          b.cyl('brass', { at: [0, y, 0], r, h, seg: 14 });
      });
    },
  },
  clipboard: {
    level: true,
    left: true,
    at: [0, 0.05, -0.05],
    build(b) {
      b.at({ rx: -0.35 }, () => {
        b.box('walnut', { at: [0, 0, -0.05], size: [0.19, 0.008, 0.27], bevel: 0.003 });
        b.box('enamel', { at: [0, 0.009, -0.045], size: [0.17, 0.003, 0.235], tint: 'bone' });
        for (let i = 0; i < 6; i++) {
          const [x, w] = i % 3 === 2 ? [-0.03, 0.08] : [-0.005, 0.13];
          b.box('enamel', { at: [x, 0.0122, 0.045 - i * 0.026], size: [w, 0.0006, 0.004], tint: 'slate' });
        }
        b.box('brass', { at: [0, 0.009, -0.175], size: [0.06, 0.012, 0.024], bevel: 0.003 });
      });
    },
  },
  notebook: {
    level: true,
    left: true,
    at: [0, 0.035, -0.045],
    build(b) {
      b.at({ rx: -0.45 }, () => {
        for (const s of [-1, 1]) {
          b.at({ rz: s * 0.16 }, () => {
            b.box('leather', { at: [s * 0.041, 0, 0], size: [0.08, 0.004, 0.115], tint: 'oxblood', bevel: 0.0015 });
            b.box('enamel', { at: [s * 0.039, 0.0045, 0], size: [0.073, 0.005, 0.107], tint: 'bone', bevel: 0.0015 });
          });
        }
        b.box('cloth', { at: [0, 0.004, 0.06], size: [0.006, 0.0015, 0.04], tint: 'oxide' });
      });
    },
  },
  pencil: {
    at: [0, 0.02, -0.02],
    level: true,
    build(b) {
      b.cyl('enamel', { at: [0, 0.03, -0.045], rot: [0.9, 0, 0.2], r: 0.0042, h: 0.13, tint: 'mustard', seg: 6 });
    },
  },
  wrench: {
    at: [0, 0, 0],
    build(b) {
      b.box('steel', { at: [0, -0.007, -0.07], size: [0.02, 0.014, 0.26], bevel: 0.004 });
      b.box('steel', { at: [0, -0.012, -0.215], size: [0.052, 0.024, 0.05], bevel: 0.007 });
      b.box('iron', { at: [0, -0.0135, -0.243], size: [0.02, 0.027, 0.034], tint: 'ink' });
      b.box('leather', { at: [0, -0.0095, 0.012], size: [0.024, 0.019, 0.1], tint: 'oxide', bevel: 0.006 });
    },
  },
  book: {
    level: true,
    left: true,
    at: [0, 0.03, -0.06],
    build(b) {
      b.box('leather', { at: [0, -0.02, 0], size: [0.13, 0.042, 0.18], tint: 'bottle', bevel: 0.004 });
      b.box('enamel', { at: [0.004, -0.015, 0], size: [0.128, 0.032, 0.17], tint: 'bone' });
    },
  },
  pie: {
    level: true,
    left: true,
    at: [0, 0.03, -0.06],
    build(b) {
      b.lathe('enamel', {
        at: [0, -0.03, 0],
        profile: [
          [0, 0],
          [0.07, 0],
          [0.1, 0.026],
          [0.106, 0.026],
          [0.106, 0.03],
          [0.09, 0.03],
        ],
        tint: 'cream',
        seg: 16,
      });
      b.lathe('cloth', {
        at: [0, -0.006, 0],
        profile: [
          [0.096, 0],
          [0.098, 0.01],
          [0.086, 0.018],
          [0.08, 0.014],
          [0.04, 0.026],
          [0, 0.03],
        ],
        tint: 0xb8722e,
        seg: 16,
      });
      for (let i = 0; i < 3; i++) b.box('cloth', { at: [0, 0.018, -0.03 + i * 0.03], size: [0.06, 0.006, 0.007], tint: 0x6b3a14 });
    },
  },
  tray: {
    level: true,
    left: true,
    at: [0, 0.03, -0.08],
    build(b) {
      b.box('steel', { at: [0, -0.012, 0], size: [0.34, 0.01, 0.24], bevel: 0.004 });
      for (const [x, z] of [
        [-0.1, -0.03],
        [0, 0.04],
        [0.1, -0.04],
      ]) {
        b.lathe('enamel', {
          at: [x, -0.001, z],
          profile: [
            [0, 0],
            [0.032, 0],
            [0.036, 0.01],
            [0.036, 0.07],
            [0.031, 0.07],
            [0.031, 0.055],
            [0, 0.055],
          ],
          tint: 'ivory',
          seg: 12,
        });
      }
    },
  },
};

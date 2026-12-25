// Things to find on the floor, made from the very parts the guns take: whatever you pick up is what you then see going in.
// GOODS[kind](b) builds one for a plain ModelBuilder, roughly a hand's width across. Nothing here moves by itself.
import { GUNS } from '../guns.js';
import { C, ball, rod, spindle } from './shapes.js';

const CORNERS = [0, 1, 2, 3];

export const GOODS = {
  /** A wind cylinder with its needle at full. */
  carbine(b) {
    GUNS.carbine.parts.cyl.build(b);
    spindle(b, 'enamel', [0, 0.034, 0], [0, 0.072, 0], [[0.0244, 0], [0.0244, 1]], { tint: C.cream, n: 16, lo: 10, crease: 0.4 }); // prettier-ignore
    spindle(b, 'enamel', [0, 0.05, 0], [0, 0.056, 0], [[0.0248, 0], [0.0248, 1]], { tint: C.oxide, n: 16, lo: 10, crease: 0.4 }); // prettier-ignore
  },
  /** Five shells in a brass clip. */
  shutter(b) {
    const { shell } = GUNS.shutter.parts;
    for (let i = 0; i < 5; i++) b.at({ x: (i - 2) * 0.0232, y: i % 2 ? 0.0025 : 0 }, () => shell.build(b));
    for (const y of [0.0075, 0.029]) b.box('brass', { at: [0, y - 0.0025, 0], size: [0.121, 0.005, 0.0245], bevel: 0.0012, tint: C.brass });
  },
  /** A loaded drum, bells up. */
  bell(b) {
    const { drum, round0 } = GUNS.bell.parts;
    drum.build(b);
    const [x, y, z] = round0.at;
    for (const i of CORNERS) {
      const a = (i * Math.PI) / 2;
      b.at({ x: x * Math.cos(a) + z * Math.sin(a), y, z: z * Math.cos(a) - x * Math.sin(a) }, () => round0.build(b));
    }
  },
  /** Five cane tongues in their comb. */
  reed(b) {
    const { comb } = GUNS.reed.parts;
    comb.build(b);
    for (let i = 0; i < 5; i++) {
      const t = GUNS.reed.parts[`t${i}`];
      b.at({ x: t.at[0], y: t.at[1], z: t.at[2] }, () => t.build(b));
    }
  },
  clapper(b) {
    GUNS.clapper.build(b);
  },
  /** Tea: a tin mug with the Works' green line round it, and a spoon standing up in it. */
  tea(b) {
    spindle(
      b,
      'enamel',
      [0, 0, 0],
      [0, 0.084, 0],
      [
        [0, 0],
        [0.034, 0],
        [0.039, 0.05],
        [0.04, 0.12],
        [0.04, 0.94],
        [0.0425, 0.97],
        [0.0425, 1],
        [0.0375, 1],
        [0.0375, 0.82],
        [0, 0.82],
      ],
      { tint: C.cream, n: 20, lo: 16, crease: 0.5, gloss: 0.6 },
    );
    for (const [y, h, tint] of [
      [0.0635, 0.007, C.green],
      [0.0745, 0.0022, C.green],
      [0.08, 0.0052, C.lacquer],
    ]) {
      const r = tint === C.lacquer ? 0.0431 : 0.0405;
      spindle(b, 'enamel', [0, y, 0], [0, y + h, 0], [[r, 0], [r, 1]], { tint, n: 20, lo: 16, crease: 0.4, gloss: 0.6 }); // prettier-ignore
    }
    // the tea itself, still warm enough to see by
    spindle(b, 'glowing', [0, 0.0695, 0], [0, 0.0705, 0], [[0.0374, 0], [0.0374, 1], [0, 1.05]],
      { tint: 0xc9601c, power: 0.55, n: 20, lo: 16 }); // prettier-ignore
    const ear = [[0.037, 0.068, 0], [0.055, 0.07, 0], [0.066, 0.058, 0], [0.066, 0.036, 0], [0.056, 0.022, 0], [0.037, 0.02, 0]]; // prettier-ignore
    b.tube('enamel', { path: ear, r: 0.0046, seg: 12, sides: 7, tint: C.cream, gloss: 0.6 });
    rod(b, 'steel', [-0.016, 0.03, 0.006], [-0.036, 0.118, 0.012], 0.0022, { tint: C.nickel, n: 6 });
    ball(b, 'steel', [-0.0368, 0.121, 0.0122], 0.0048, { tint: C.nickel, n: 8, lo: 7 });
  },
};

/** Three bright arcs lying flat, one metre across the middle of them. Painted by its owner. */
export function halo(b) {
  const N = 3;
  for (let i = 0; i < N; i++) {
    const path = Array.from({ length: 9 }, (_, k) => {
      const a = ((i + 0.09 + (k / 8) * 0.68) / N) * Math.PI * 2;
      return [Math.cos(a) * 0.5, 0, Math.sin(a) * 0.5];
    });
    b.tube('glowing', { path, r: 0.0135, seg: 12, sides: 5, tint: 0xffffff, power: 1.6 });
  }
}
/** A four-pointed glint a metre across, facing +z. */
export function glint(b) {
  for (const [w, h] of [
    [0.5, 0.045],
    [0.045, 0.5],
  ]) {
    const shape = [[w, 0], [0, h], [-w, 0], [0, -h]]; // prettier-ignore
    b.extrude('glowing', { shape, d: 0.002, bevel: 0, center: true, at: [0, 0, w > h ? 0 : 0.004], tint: 0xffffff, power: 5 });
  }
}

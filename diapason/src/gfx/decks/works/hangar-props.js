// Things that live on Swell Deck: the control booth, chests, carts, reels, chocks, steps, cranks.
import { sign, gauge, chair } from '../../kit.js';
import { TAU } from '../../../core/util.js';
import { strut, post, section, rect, rivets, spaced, bulk, pairs, trios } from './common.js';
import { place, flywheel } from './ironwork.js';

const WARM = 0xffdcae;

/** Grating over a dark channel in the floor. o: size [w, d], frame ('steel') */
export function floorDrain(b, o) {
  const [w, d] = o.size || [2, 0.4];
  b.at(place(o), () => {
    b.quad('iron', { tint: 'ink', p: trios([-w / 2, 0.004, d / 2, w / 2, 0.004, d / 2, w / 2, 0.004, -d / 2, -w / 2, 0.004, -d / 2]) });
    b.quad('grate', { p: trios([-w / 2, 0.013, d / 2, w / 2, 0.013, d / 2, w / 2, 0.013, -d / 2, -w / 2, 0.013, -d / 2]) });
    for (const z of [-d / 2, d / 2])
      strut(b, 'steel', [-w / 2 - 0.02, 0.008, z], [w / 2 + 0.02, 0.008, z], { w: 0.05, t: 0.016, seg: 2, caps: true });
    for (const x of [-w / 2, w / 2]) strut(b, 'steel', [x, 0.0085, -d / 2 + 0.025], [x, 0.0085, d / 2 - 0.025], { w: 0.05, t: 0.016, seg: 2 });
  });
}

/** Glazed control booth. The glass leans out over the deck on its +z side; the way in is at the back (-z), 1.1 m wide, on the left as you face the
 * glass.
 *  at = centre of its floor. o: w (6), d (3.2), h (2.7), tint, under (length of the brackets below, 0 on the ground), name, desk (true), light
 *  (power) */
export function controlBooth(b, o) {
  const w = o.w || 6;
  const d = o.d || 3.2;
  const h = o.h || 2.7;
  const tint = o.tint || 'cream';
  const lean = 0.62;
  const sill = 0.98;
  const x = w / 2;
  const z = d / 2;
  b.at(place(o), () => {
    // floor tray and roof
    b.box('enamel', { at: [0, -0.26, 0], size: [w + 0.2, 0.24, d + 0.2], tint: 'oxide', bevel: 0.04 });
    b.quad('rubber', { tint: 'bottle', p: trios([-x, 0, z, x, 0, z, x, 0, -z, -x, 0, -z]) });
    b.wall({ at: [0, -0.26, 0], size: [w + 0.2, 0.26, d + 0.2], surf: 'rubber' });
    b.box('enamel', { at: [0, h, lean / 2 - 0.05], size: [w + 0.3, 0.16, d + lean + 0.3], tint, bevel: 0.05 });
    b.box('enamel', { at: [0, h + 0.16, lean / 2 - 0.05], size: [w - 0.3, 0.08, d + lean - 0.3], tint: 'oxide', bevel: 0.03 });
    b.wall({ at: [0, h, lean / 2 - 0.05], size: [w + 0.3, 0.24, d + lean + 0.3], noNav: true });
    b.quad('enamel', { tint: 'bone', p: trios([-x, h - 0.004, -z, x, h - 0.004, -z, x, h - 0.004, z + lean, -x, h - 0.004, z + lean]) });
    // front: dado, raked glass, mullions
    b.box('panel', { at: [0, 0, z - 0.04], size: [w, sill, 0.1], tint: 'celadon', bevel: 0.012 });
    b.box('brass', { at: [0, sill, z], size: [w + 0.12, 0.05, 0.22], bevel: 0.014 });
    const n = Math.max(3, Math.round(w / 1.25));
    const g0 = [sill + 0.05, z + 0.03];
    const g1 = [h - 0.02, z + lean];
    for (let i = 0; i <= n; i++) {
      const px = -x + 0.05 + ((w - 0.1) * i) / n;
      section(b, 'enamel', [px, g0[0] - 0.03, g0[1]], [px, g1[0] + 0.03, g1[1]], rect(0.07, 0.1, 0.014), { tint, smooth: true });
    }
    section(
      b,
      'enamel',
      [-x, (g0[0] + g1[0]) / 2 + 0.34, (g0[1] + g1[1]) / 2 + 0.115],
      [x, (g0[0] + g1[0]) / 2 + 0.34, (g0[1] + g1[1]) / 2 + 0.115],
      rect(0.05, 0.05),
      { tint },
    );
    const pane = (p) => {
      b.quad('glass', { p, seg: 9 });
      b.quad('glass', { p: [p[1], p[0], p[3], p[2]], seg: 9 });
    };
    pane(trios([-x, g0[0], g0[1], x, g0[0], g0[1], x, g1[0], g1[1], -x, g1[0], g1[1]]));
    const tilt = Math.atan2(g1[1] - g0[1], g1[0] - g0[0]);
    b.wall({ at: [0, 0, z - 0.04], size: [w, sill + 0.05, 0.12] });
    b.wall({ at: [0, g0[0], g0[1]], rot: [tilt, 0, 0], size: [w, Math.hypot(g1[0] - g0[0], g1[1] - g0[1]), 0.05], see: true, noNav: true });
    // sides: solid to waist, then glass, with a triangular wing under the lean
    for (const s of [-1, 1]) {
      const px = s * x;
      b.box('panel', { at: [px, 0, 0], size: [0.1, sill, d - 0.1], tint: 'celadon', bevel: 0.012 });
      b.box('enamel', { at: [px, h - 0.24, lean / 2], size: [0.1, 0.24, d + lean], tint, bevel: 0.02 });
      b.box('enamel', { at: [px, sill, -z + 0.16], size: [0.1, h - sill - 0.24, 0.32], tint, bevel: 0.02 });
      const q = trios([px, sill, z - 0.02, px, sill, -z + 0.32, px, h - 0.24, -z + 0.32, px, h - 0.24, z + lean * 0.86]);
      b.quad('glass', { p: q, seg: 9 });
      b.quad('glass', { p: [q[1], q[0], q[3], q[2]], seg: 9 });
      b.wall({ at: [px, 0, 0], size: [0.12, sill, d], noNav: false });
      b.wall({ at: [px, sill, 0], size: [0.06, h - sill, d], see: true, noNav: true });
    }
    // back wall with the doorway
    const dx = -x + 0.75;
    b.box('panel', { at: [(dx + 0.55 + x) / 2, 0, -z], size: [x - dx - 0.55, h - 0.004, 0.12], tint, bevel: 0.012 });
    b.box('panel', { at: [(-x + dx - 0.55) / 2, 0, -z], size: [dx - 0.55 + x, h - 0.004, 0.12], tint, bevel: 0.012 });
    b.box('panel', { at: [dx, 2.11, -z], size: [1.1, h - 2.114, 0.12], tint, bevel: 0.012 });
    for (const s of [-1, 1]) b.box('enamel', { at: [dx + s * 0.55, 0, -z], size: [0.08, 2.12, 0.2], tint: 'oxide', bevel: 0.02 });
    b.box('enamel', { at: [dx, 2.1, -z], size: [1.18, 0.1, 0.2], tint: 'oxide', bevel: 0.02 });
    b.wall({ at: [(dx + 0.55 + x) / 2, 0, -z], size: [x - dx - 0.55, h, 0.14] });
    b.wall({ at: [(-x + dx - 0.55) / 2, 0, -z], size: [Math.max(0.05, dx - 0.55 + x), h, 0.14] });
    if (o.under)
      for (const s of [-1, 1])
        for (const e of [-1, 1])
          post(b, 'enamel', [s * (x - 0.3), -0.26, e * (z - 0.3)], [s * (x - 0.3), -o.under, e * (z - 0.3)], {
            w: 0.2,
            t: 0.2,
            tint: 'oxide',
            seg: 1.6,
          });
    if (o.under)
      for (const s of [-1, 1]) for (const e of [-1, 1]) b.wall({ at: [s * (x - 0.3), -o.under, e * (z - 0.3)], size: [0.22, o.under - 0.26, 0.22] });
    const name = o.name || 'SWELL CONTROL';
    b.box('enamel', { at: [0, h + 0.02, z + lean + 0.13], size: [Math.min(w - 0.4, 3.4), 0.52, 0.06], tint: 'bottle', bevel: 0.02 });
    sign(b, name, { at: [0, h + 0.06, z + lean + 0.162], h: 0.44, w: Math.min(w - 0.6, 3.2), style: 'plate' });
    if (o.desk !== false) boothDesk(b, { at: [0.3, 0, z - 0.42], w: w - 1 });
    chair(b, { at: [0.9, 0, 0.2], ry: Math.PI + 0.35 });
    // on the back wall: a clipboard, a hook, a shelf with the kettle
    b.box('walnut', { at: [1.3, 1.35, -z + 0.2], size: [1.3, 0.04, 0.28], bevel: 0.01 });
    b.lathe('steel', {
      at: [1.0, 1.39, -z + 0.2],
      profile: pairs([0.1, 0, 0.11, 0.02, 0.1, 0.1, 0.05, 0.16, 0.02, 0.17, 0.02, 0.2, 0, 0.2]),
      seg: 14,
    });
    b.tube('steel', { path: trios([1.09, 1.45, -z + 0.2, 1.17, 1.49, -z + 0.2, 1.2, 1.56, -z + 0.2]), r: 0.014, radial: 6 });
    for (let i = 0; i < 3; i++)
      b.lathe('enamel', {
        at: [1.38 + i * 0.13, 1.39, -z + 0.2],
        tint: ['cream', 'oxide', 'celadon'][i],
        profile: pairs([0.03, 0, 0.036, 0.01, 0.038, 0.08, 0.034, 0.08, 0.032, 0.02, 0, 0.015]),
        seg: 12,
      });
    sign(b, 'IT IS NOT A TOY.\nIT IS THREE TOYS.', { at: [1.3, 1.68, -z + 0.062], h: 0.42, w: 1.1, style: 'plate' });
    b.glow('box', { at: [0, h - 0.06, 0], size: [w * 0.5, 0.05, 0.14], tint: WARM, power: 5 });
    b.box('enamel', { at: [0, h - 0.05, 0], size: [w * 0.5 + 0.12, 0.045, 0.26], tint: 'white', bevel: 0.01 });
    if (o.light !== 0)
      b.light({ type: 'tube', at: [-w * 0.24, h - 0.14, 0], to: [w * 0.24, h - 0.14, 0], color: WARM, power: o.light || 7, range: 8, clear: 0.3 });
  });
}
/** Sloping desk with three screens, a row of dials and three big levers. Stand on its -z side. o: w (4) */
export function boothDesk(b, o) {
  const w = o.w || 4;
  b.at(place(o), () => {
    b.extrude('enamel', {
      at: [-w / 2, 0, 0],
      ry: Math.PI / 2,
      shape: pairs([-0.34, 0.08, 0.3, 0.08, 0.42, 0.74, 0.42, 0.8, -0.34, 0.95]),
      d: w,
      tint: 'bottle',
      bevel: 0.02,
    });
    b.box('iron', { at: [0, 0, 0.02], size: [w - 0.1, 0.09, 0.56], tint: 'ink', bevel: 0.015 });
    const n = Math.max(2, Math.floor(w / 1.25));
    b.at({ y: 0.8, z: -0.42, ry: Math.PI }, () => {
      b.box('walnut', { at: [0, -0.035, 0.0], size: [w + 0.06, 0.05, 0.08], bevel: 0.02 });
      // the top slopes up away from the operator: a frame lying in it, +y away
      b.at({ rx: -Math.PI / 2 + 0.195 }, () => {
        for (let i = 0; i < n; i++) {
          const x = -w / 2 + (w * (i + 0.5)) / n;
          b.box('brass', { at: [x - 0.18, 0.34, 0.012], size: [0.58, 0.36, 0.024], bevel: 0.01 });
          b.screen({
            at: [x - 0.18, 0.36, 0.0255],
            size: [0.52, 0.32],
            kind: [3, 1, 5, 7][i % 4],
            seed: i * 5 + 2,
            tint: i % 2 ? 0xffc070 : 0x9fe0c0,
            power: 2,
          });
          gauge(b, { at: [x + 0.29, 0.56, 0.01], r: 0.1, seed: i * 3 + 1 });
          for (let k = 0; k < 4; k++)
            b.lathe('brass', {
              at: [x + 0.17 + k * 0.08, 0.34, 0.008],
              rot: [Math.PI / 2, 0, 0],
              profile: pairs([0.022, 0, 0.022, 0.02, 0.014, 0.03, 0, 0.03]),
              seg: 8,
            });
          for (let k = 0; k < 5; k++)
            b.glow('box', {
              at: [x - 0.4 + k * 0.1, 0.24, 0.012],
              size: [0.05, 0.028, 0.012],
              tint: k === i ? 0xff7040 : 0xffc060,
              power: k === i ? 5 : 2.4,
              group: 2,
            });
        }
        for (let i = 0; i < 3; i++) {
          const x = -0.24 + i * 0.24;
          b.box('iron', { at: [x, 0.07, 0.006], size: [0.07, 0.13, 0.02], tint: 'ink', bevel: 0.006 });
          b.tube('steel', { path: [[x, 0.13, 0], [x, 0.13 + (i - 1) * 0.05, 0.19]], r: 0.011, radial: 6 }); // prettier-ignore
          b.sphere('leather', { at: [x, 0.13 + (i - 1) * 0.05, 0.16], r: 0.034, tint: i === 1 ? 'oxblood' : 'soot', seg: 10, rings: 6 });
        }
      });
    });
    bulk(b, { at: [0, 0, 0.02], size: [w, 0.9, 0.76] });
  });
}

/** Steel tool chest on castors, one drawer left open. o: w (1.1), tint, open (drawer 0 to 5, or false), clutter (true) */
export function toolChest(b, o) {
  const w = o.w || 1.1;
  const h = 0.9;
  const d = 0.56;
  const tint = o.tint || 'oxide';
  b.at(place(o), () => {
    for (const x of [-w / 2 + 0.12, w / 2 - 0.12])
      for (const z of [-0.18, 0.18])
        b.at({ x, y: 0.07, z, rz: Math.PI / 2 }, () => b.cyl('rubber', { at: [0, -0.025, 0], r: 0.07, h: 0.05, seg: 10, tint: 'soot' }));
    b.box('enamel', { at: [0, 0.14, 0], size: [w, h - 0.14, d], tint, bevel: 0.02 });
    b.box('rubber', { at: [0, h, 0], size: [w - 0.04, 0.02, d - 0.04], tint: 'soot', bevel: 0.006 });
    const rows = 5;
    for (let i = 0; i < rows; i++) {
      const y = 0.18 + i * 0.136;
      const out = i === (o.open ?? 3) && o.open !== false ? 0.26 : 0;
      b.box('enamel', { at: [0, y, d / 2 + 0.006 + out], size: [w - 0.09, 0.122, 0.026], tint, bevel: 0.008 });
      b.box('brass', { at: [0, y + 0.082, d / 2 + 0.028 + out], size: [w - 0.2, 0.016, 0.026], bevel: 0.006 });
      if (out) {
        b.box('steel', { at: [0, y + 0.01, d / 2 + out / 2], size: [w - 0.13, 0.03, out], bevel: 0 });
        for (let k = 0; k < 5; k++)
          b.box('steel', {
            at: [-w * 0.32 + k * w * 0.16, y + 0.04, d / 2 + out * 0.5],
            ry: (k * 7) % 3 ? 0.1 : -0.2,
            size: [0.03, 0.02, 0.19],
            bevel: 0.006,
            tint: k === 2 ? 'mustard' : null,
          });
      }
    }
    if (o.clutter !== false) {
      b.lathe('enamel', {
        at: [w * 0.33, h + 0.02, 0.08],
        tint: 'cream',
        profile: pairs([0.032, 0, 0.038, 0.01, 0.04, 0.085, 0.036, 0.085, 0.034, 0.02, 0, 0.015]),
        seg: 12,
      });
      b.at({ x: -w * 0.12, y: h + 0.034, z: 0.04, ry: 0.5 }, () => {
        b.box('steel', { at: [0, -0.012, 0], size: [0.38, 0.024, 0.036], bevel: 0.008 });
        for (const s of [-1, 1])
          b.lathe('steel', {
            at: [s * 0.2, -0.013, 0],
            profile: pairs([0.05, 0, 0.05, 0.026, 0.028, 0.026, 0.028, 0, 0.05, 0]),
            seg: 6,
            crease: 0.3,
          });
      });
      b.lathe('steel', {
        at: [-w * 0.36, h + 0.02, -0.1],
        tint: 'mustard',
        profile: pairs([0.07, 0, 0.07, 0.12, 0.05, 0.16, 0.012, 0.19, 0.008, 0.3, 0, 0.3]),
        seg: 12,
      });
    }
    if (o.label) sign(b, o.label, { at: [0, 0.3, -d / 2 - 0.001], ry: Math.PI, h: 0.2, w: w * 0.8, style: 'stencil', fg: '#ece2c9' });
    bulk(b, { size: [w, h, d], core: 0.16 });
  });
}

/** Fuel cart: a tank on four wheels with a pump, a dial and a hose that has been put back badly. 2.6 long (local x). o: tint, label */
export function fuelCart(b, o) {
  const tint = o.tint || 'mustard';
  b.at(place(o), () => {
    for (const x of [-0.78, 0.78])
      for (const z of [-0.5, 0.5])
        b.at({ x, y: 0.25, z, rx: Math.PI / 2 }, () => {
          b.lathe('rubber', {
            at: [0, -0.07, 0],
            tint: 'soot',
            profile: pairs([0.15, 0, 0.22, 0, 0.25, 0.03, 0.25, 0.11, 0.22, 0.14, 0.15, 0.14]),
            seg: 16,
          });
          b.lathe('enamel', { at: [0, -0.05, 0], tint: 'cream', profile: pairs([0, 0, 0.15, 0.01, 0.15, 0.09, 0, 0.1]), seg: 12 });
        });
    for (const z of [-0.34, 0.34]) section(b, 'enamel', [-1.15, 0.4, z], [1.15, 0.4, z], rect(0.08, 0.14, 0.015), { tint: 'soot', caps: true });
    for (const x of [-0.78, 0.78]) strut(b, 'steel', [x, 0.25, -0.5], [x, 0.25, 0.5], { w: 0.06, t: 0.06 });
    b.box('enamel', { at: [0, 0.47, 0], size: [2.36, 0.05, 0.86], tint: 'soot', bevel: 0.012 });
    b.at({ y: 0.98, x: -0.24, rz: Math.PI / 2 }, () => {
      b.lathe('enamel', {
        at: [0, -0.88, 0],
        tint,
        seg: b.detail ? 24 : 18,
        crease: 0.8,
        profile: pairs([0, -0.06, 0.22, -0.045, 0.38, 0.02, 0.44, 0.13, 0.44, 1.63, 0.38, 1.74, 0.22, 1.805, 0, 1.82]),
      });
      for (const y of [-0.56, 0.44]) b.lathe('steel', { at: [0, y, 0], profile: pairs([0.44, 0, 0.452, 0.004, 0.452, 0.076, 0.44, 0.08]), seg: 20 });
    });
    for (const x of [-0.76, 0.24])
      b.extrude('enamel', {
        at: [x, 0.5, -0.05],
        ry: Math.PI / 2,
        shape: [
          [-0.4, 0],
          [0.5, 0],
          [0.42, 0.34],
          [0.2, 0.2],
          [0.05, 0.16],
          [-0.1, 0.2],
          [-0.32, 0.34],
        ],
        d: 0.05,
        tint: 'soot',
        bevel: 0.006,
      });
    b.lathe('brass', { at: [-0.24, 1.4, 0], profile: pairs([0.14, 0, 0.14, 0.05, 0.1, 0.07, 0.1, 0.1, 0.03, 0.12, 0, 0.12]), seg: 14 });
    // pump end
    b.box('enamel', { at: [0.92, 0.52, 0], size: [0.4, 0.74, 0.74], tint: 'cream', bevel: 0.05 });
    gauge(b, { at: [0.92, 1.03, 0.372], r: 0.12, seed: 4 });
    b.lathe('iron', {
      at: [0.92, 0.72, 0.37],
      rot: [Math.PI / 2, 0, 0],
      tint: 'ink',
      profile: pairs([0.1, 0, 0.1, 0.05, 0.06, 0.07, 0.06, 0.13, 0.08, 0.14, 0.08, 0.17, 0, 0.17]),
      seg: 12,
    });
    b.tube('rubber', {
      path: trios([0.92, 0.72, 0.5, 0.92, 0.7, 0.66, 0.5, 0.56, 0.72, 0.05, 0.34, 0.66, -0.5, 0.42, 0.62, -0.86, 0.62, 0.5]),
      r: 0.036,
      tint: 'soot',
      bend: 0.2,
      radial: 8,
    });
    b.lathe('brass', {
      at: [-0.86, 0.6, 0.5],
      rot: [0.3, 0, 0.5],
      profile: pairs([0.045, 0, 0.045, 0.1, 0.03, 0.16, 0.026, 0.34, 0, 0.34]),
      seg: 10,
    });
    post(b, 'steel', [1.14, 0.42, 0], [1.72, 0.92, 0], { w: 0.05, t: 0.05 });
    post(b, 'steel', [1.72, 0.92, -0.24], [1.72, 0.92, 0.24], { w: 0.045, t: 0.045, caps: true });
    sign(b, o.label || 'NO WHALES INSIDE', { at: [-0.24, 0.89, 0.443], h: 0.19, w: 1.15, style: 'stencil', fg: '#231a10' });
    bulk(b, { size: [2.5, 1.45, 0.9] });
  });
}

/** Cable or hose reel in a stand. o: r (0.55), w (0.6), tint, hose ('rubber' | 'strand' | 'cloth'), wall (hung on a wall instead of standing) */
export function cableReel(b, o) {
  const r = o.r || 0.55;
  const w = o.w || 0.6;
  const tint = o.tint || 'bottle';
  b.at(place(o), () => {
    const y = r + 0.14;
    b.at({ y, rz: Math.PI / 2 }, () => {
      for (const s of [-1, 1]) {
        b.torus('enamel', { at: [0, (s * w) / 2, 0], R: r - 0.02, r: 0.022, tint, seg: 20, tubeSeg: 6 });
        for (let i = 0; i < 5; i++) {
          const a = (TAU * i) / 5;
          strut(b, 'enamel', [0, (s * w) / 2, 0], [Math.cos(a) * (r - 0.03), (s * w) / 2, Math.sin(a) * (r - 0.03)], {
            w: 0.05,
            t: 0.016,
            up: [0, 1, 0],
            tint,
          });
        }
        b.lathe('brass', { at: [0, (s * w) / 2 - 0.03, 0], profile: pairs([0, 0, 0.07, 0, 0.07, 0.06, 0, 0.06]), seg: 10 });
      }
      const c = 0.034;
      const n = Math.max(3, Math.floor((w - 0.06) / (c * 2)));
      const e = (w - 0.05) / n;
      const p = [];
      for (let i = 0; i < n; i++) {
        const q = -w / 2 + 0.025 + e * i;
        p.push([r * 0.66, q], [r * 0.66 + c * 0.7, q + e * 0.28], [r * 0.66 + c * 0.7, q + e * 0.72]);
      }
      p.push([r * 0.66, w / 2 - 0.025], [0.05, w / 2 - 0.025]);
      p.unshift([0.05, -w / 2 + 0.025]);
      b.lathe(o.hose || 'rubber', { profile: p, seg: 20, crease: 1.2, tint: o.hoseTint || (o.hose === 'strand' ? null : 'soot'), vseg: 9 });
    });
    for (const s of [-1, 1]) {
      const x = s * (w / 2 + 0.08);
      if (o.wall) {
        post(b, 'iron', [x, y, 0], [x, y, -r - 0.05], { w: 0.05, t: 0.07, tint: 'ink' });
        b.box('iron', { at: [x, y - 0.2, -r - 0.06], size: [0.12, 0.4, 0.03], tint: 'ink', bevel: 0.01 });
      } else {
        for (const e of [-1, 1]) post(b, 'enamel', [x, y + 0.04, 0], [x, 0.04, e * r * 0.85], { w: 0.06, t: 0.05, tint: 'oxide' });
        strut(b, 'enamel', [x, 0.03, -r * 0.95], [x, 0.03, r * 0.95], { w: 0.08, t: 0.05, tint: 'oxide', caps: true });
      }
    }
    b.tube(o.hose || 'rubber', {
      path: [
        [w * 0.2, y - r * 0.6, r * 0.36],
        [w * 0.2, 0.04, r * 0.7],
        [w * 0.5, 0.035, r * 1.5],
        [w * 1.3, 0.035, r * 1.7],
      ],
      r: 0.032,
      tint: o.hoseTint || 'soot',
      bend: 0.2,
      radial: 7,
    });
    if (!o.wall) bulk(b, { size: [w + 0.2, y + r * 0.8, r * 1.7], core: 0.2 });
  });
}
/** Pair of wheel chocks on a cord. */
export function chocks(b, o) {
  b.at(place(o), () => {
    for (const s of [-1, 1]) {
      b.extrude('enamel', {
        at: [s * 0.34, 0, -0.16],
        shape: pairs([-0.15, 0, 0.15, 0, 0.12, 0.05, s * 0.09 + 0.05, 0.19, s * 0.09 - 0.05, 0.19, -0.12, 0.05]),
        d: 0.3,
        tint: 'mustard',
        bevel: 0.016,
      });
      b.wall({ at: [s * 0.34, 0, 0], size: [0.28, 0.18, 0.3], noNav: true, noBake: true });
    }
    b.tube('cloth', {
      path: trios([-0.24, 0.12, 0.15, -0.1, 0.02, 0.24, 0.1, 0.02, 0.2, 0.24, 0.12, 0.15]),
      r: 0.013,
      tint: 0xc9b48a,
      radial: 5,
      bend: 0.06,
    });
  });
}
/** Steps on wheels for climbing into a cutter. Climb toward local -z. o: h (1.9), w (0.9), tint. Walks as a ramp; platform on top. */
export function boardingSteps(b, o) {
  const h = o.h || 1.9;
  const w = o.w || 0.9;
  const tint = o.tint || 'celadon';
  const n = Math.round(h / 0.21);
  const run = n * 0.24;
  b.at(place(o), () => {
    for (let i = 0; i < n; i++)
      b.box('tread', { at: [0, ((i + 1) * h) / n - 0.045, -(i + 0.5) * (run / n)], size: [w - 0.08, 0.045, run / n + 0.02], bevel: 0.008 });
    b.box('tread', { at: [0, h - 0.05, -run - 0.42], size: [w, 0.05, 0.84], bevel: 0.01 });
    for (const s of [-1, 1]) {
      const x = s * (w / 2);
      section(b, 'enamel', [x, 0.08, 0.1], [x, h, -run - 0.02], rect(0.05, 0.22), { tint, caps: true });
      for (const [z0, z1] of [
        [-run - 0.8, -run - 0.8],
        [-run * 0.55, -run * 0.55],
      ])
        post(b, 'enamel', [x, 0.16, z0], [x, z1 < -run ? h : h * 0.5, z1], { w: 0.06, t: 0.06, tint });
      strut(b, 'enamel', [x, 0.3, -run * 0.55], [x, 0.3, -run - 0.8], { w: 0.05, t: 0.04, tint });
      strut(b, 'enamel', [x, 0.34, -run * 0.55], [x, h - 0.1, -run - 0.78], { w: 0.04, t: 0.02, up: [1, 0, 0], tint });
      for (const z of [-run * 0.55, -run - 0.8])
        b.at({ x, y: 0.1, z, rz: Math.PI / 2 }, () => b.cyl('rubber', { at: [0, -0.034, 0], r: 0.1, h: 0.068, seg: 12, tint: 'soot' }));
      b.tube('brass', {
        path: [
          [x, 0.95, 0.06],
          [x, h + 0.92, -run - 0.02],
          [x, h + 0.92, -run - 0.8],
          [x, h, -run - 0.8],
        ],
        r: 0.022,
        bend: 0.12,
        radial: 7,
      });
      post(b, 'enamel', [x, 0.2, 0], [x, 1.0, 0], { w: 0.04, t: 0.04, tint });
      post(b, 'enamel', [x, h, -run], [x, h + 0.9, -run], { w: 0.04, t: 0.04, tint });
      b.wall({ at: [x, 0, -run / 2 - 0.4], size: [0.06, h + 0.9, run + 0.8], see: true, noNav: true, shot: false });
    }
    const a = Math.atan2(h, run);
    b.wall({ at: [0, h / 2 - 0.08, -run / 2], rot: [a, 0, 0], size: [w - 0.08, 0.1, Math.hypot(h, run)], noBake: true });
    b.wall({ at: [0, h - 0.12, -run - 0.42], size: [w, 0.12, 0.84], noBake: true });
    b.wall({ at: [0, 0, -run - 0.42], size: [w - 0.2, h - 0.2, 0.7], see: true, shot: false });
  });
}
/** Hand crank for a shutter: a big wheel on a cast column with a pointer rail. Stand at +z. The wheel's hub is at [0, 1.12, 0.3] in its frame.
 *  o: n (shutter number), wheel (true: fixed wheel; false leaves the shaft bare for toys.js Wheel), tint */
export function crankStand(b, o) {
  const tint = o.tint || 'oxide';
  b.at(place(o), () => {
    b.box('iron', { size: [0.8, 0.1, 0.8], tint: 'ink', bevel: 0.03, skip: 'y-' });
    rivets(b, trios([-0.32, 0.1, 0.32, 0.32, 0.1, 0.32, -0.32, 0.1, -0.32, 0.32, 0.1, -0.32]), [0, 1, 0], { r: 0.04, h: 0.03, mat: 'steel' });
    b.lathe('enamel', { tint, at: [0, 0.1, 0], seg: 16, profile: pairs([0.28, 0, 0.27, 0.05, 0.19, 0.12, 0.15, 0.3, 0.14, 0.7, 0.17, 0.78]) });
    b.box('enamel', { at: [0, 0.86, 0], size: [0.46, 0.5, 0.36], tint, bevel: 0.05 });
    b.at({ y: 1.12, z: 0.18, rx: Math.PI / 2 }, () =>
      b.lathe('brass', { profile: pairs([0.13, 0, 0.13, 0.03, 0.08, 0.05, 0.045, 0.06, 0.045, 0.14, 0, 0.14]), seg: 14 }),
    );
    if (o.wheel !== false) {
      flywheel(b, { at: [0, 1.12, 0.3], r: 0.46, spokes: 5, rim: 0.03, tint: 'soot' });
      b.at({ x: 0.3, y: 1.4, z: 0.3, rx: Math.PI / 2 }, () =>
        b.lathe('walnut', { profile: pairs([0.02, 0, 0.03, 0.03, 0.026, 0.12, 0, 0.13]), seg: 8 }),
      );
    }
    b.box('enamel', { at: [0, 1.4, -0.04], size: [0.62, 0.42, 0.07], tint: 'cream', bevel: 0.016 });
    sign(b, `SHUTTER ${o.n ?? 1}\nHAUL ON`, { at: [0, 1.43, -0.003], h: 0.34, w: 0.54, style: 'plate' });
    b.tube('steel', { path: trios([0, 0.98, -0.18, 0, 0.98, -0.34, 0, 0.04, -0.34]), r: 0.05, radial: 8, bend: 0.12 });
    bulk(b, { size: [0.7, 1.6, 0.6], core: 0.18 });
  });
}
/** Wind-chest: walnut cabinet with a glazed front full of brass valves, fed by trunks. The valves puzzle opens on it. o: w (2.2), h (2.1), glass
 * (true), label */
export function windChest(b, o) {
  const w = o.w || 2.2;
  const h = o.h || 2.1;
  const d = 0.62;
  b.at(place(o), () => {
    b.box('iron', { size: [w + 0.06, 0.12, d + 0.04], tint: 'ink', bevel: 0.02 });
    b.box('walnut', { at: [0, 0.12, -d / 2 + 0.05], size: [w, h - 0.12, 0.1], bevel: 0.012 });
    for (const s of [-1, 1]) b.box('walnut', { at: [s * (w / 2 - 0.05), 0.12, 0], size: [0.1, h - 0.12, d], bevel: 0.014 });
    b.box('walnut', { at: [0, h - 0.12, 0], size: [w + 0.1, 0.14, d + 0.08], bevel: 0.03 });
    b.box('walnut', { at: [0, 0.12, 0.02], size: [w - 0.2, 0.62, d - 0.06], bevel: 0.014 });
    const n = Math.max(3, Math.round(w / 0.42));
    for (let i = 0; i < n; i++) {
      const x = -w / 2 + 0.12 + ((w - 0.24) * (i + 0.5)) / n;
      const y = 0.74;
      b.lathe('brass', {
        at: [x, y, 0],
        profile: pairs([
          0.13,
          0,
          0.13,
          0.03,
          0.08,
          0.06,
          0.055,
          0.1,
          0.055,
          0.46 + (i % 2) * 0.2,
          0.09,
          0.5 + (i % 2) * 0.2,
          0.09,
          0.56 + (i % 2) * 0.2,
          0.05,
          0.6 + (i % 2) * 0.2,
          0.05,
          1.24,
        ]),
        seg: 14,
      });
      b.at({ x, y: y + 0.53 + (i % 2) * 0.2, z: 0.09, rx: Math.PI / 2 }, () =>
        b.lathe('enamel', { tint: i % 3 === 1 ? 'oxide' : 'cream', profile: pairs([0.1, 0, 0.11, 0.02, 0.1, 0.04, 0.03, 0.05, 0, 0.05]), seg: 12 }),
      );
      sign(b, String.fromCharCode(65 + i), { at: [x, 0.62, d / 2 - 0.008], h: 0.08, w: 0.09, style: 'small' });
      b.lathe('brass', { at: [x, h + 0.02, 0], profile: pairs([0.1, 0, 0.1, 0.03, 0.062, 0.05, 0.062, 0.1]), seg: 12 });
      if (o.pipes !== false)
        b.tube('brass', {
          path: [
            [x, h + 0.1, 0],
            [x, h + 0.5 + i * 0.1, 0],
            [x, h + 0.5 + i * 0.1, -d],
          ],
          r: 0.055,
          bend: 0.14,
          radial: 9,
        });
    }
    b.box('brass', { at: [0, 0.75, d / 2 - 0.02], size: [w - 0.18, 0.03, 0.03], bevel: 0.008 });
    if (o.glass !== false)
      b.quad('glass', {
        p: trios([
          -w / 2 + 0.1,
          0.78,
          d / 2 - 0.03,
          w / 2 - 0.1,
          0.78,
          d / 2 - 0.03,
          w / 2 - 0.1,
          h - 0.12,
          d / 2 - 0.03,
          -w / 2 + 0.1,
          h - 0.12,
          d / 2 - 0.03,
        ]),
        seg: 9,
      });
    b.box('walnut', { at: [0, 0.78, d / 2 - 0.03], size: [0.06, h - 0.9, 0.05], bevel: 0.012 });
    sign(b, o.label || 'WIND CHEST', { at: [0, 0.3, d / 2 - 0.0085], h: 0.2, w: 1.1, style: 'plate' });
    b.glow('box', { at: [0, h - 0.16, 0.1], size: [w - 0.5, 0.03, 0.05], tint: 0xffc078, power: 5 });
    b.light({
      type: 'tube',
      at: [-w / 2 + 0.3, h - 0.2, 0.12],
      to: [w / 2 - 0.3, h - 0.2, 0.12],
      color: 0xffc078,
      power: 0.9,
      range: 3,
      noShadow: true,
    });
    b.wall({ size: [w, h, d], noBake: true });
    b.wall({ at: [0, 0, -0.1], size: [w - 0.2, 0.7, d - 0.24], ghost: true });
  });
}
/** Row of flush deck lamps through [[x, z], …], every `pitch` metres. They throw no baked light; they point the way. o: pitch (2.4), color, group,
 * y */
export function deckLamps(b, pts, o = {}) {
  for (let i = 1; i < pts.length; i++) {
    const p = [pts[i - 1][0], o.y || 0, pts[i - 1][1]];
    const q = [pts[i][0], o.y || 0, pts[i][1]];
    for (const c of spaced(p, q, o.pitch || 2.4).slice(i > 1 ? 1 : 0)) {
      b.lathe('steel', { at: c, profile: pairs([0.13, 0, 0.12, 0.014, 0.075, 0.016]), seg: 10 });
      b.glow('lathe', {
        at: c,
        profile: pairs([0.076, 0.012, 0, 0.018]),
        seg: 10,
        tint: o.color || 0xffb050,
        power: o.power || 5,
        group: o.group ?? 2,
        pulse: o.pulse,
      });
    }
  }
}

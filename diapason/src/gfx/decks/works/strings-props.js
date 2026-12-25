// What stands about in the String Hall: the capstans that turn the strings, the tuning stand, drums, rosin, bells and forks.
import { face, sign, floorSign, gauge } from '../../kit.js';
import { TAU, makeRng } from '../../../core/util.js';
import {
  bolts,
  chain,
  curvedSign,
  floorWithHoles,
  gear,
  ibeam,
  isModel,
  lane,
  mat,
  pairs,
  post,
  rect,
  ringPts,
  rivets,
  rope,
  section,
  spaced,
  strut,
  trios,
  wear,
} from './common.js';
import { place, flywheel } from './ironwork.js';

// ---- capstan ------------------------------------------------------------------------------------------------------------
/** Both. The turning part of a capstan: ratchet, drum, cable turns, head with bar sockets. Origin on its axis at floor height. o: bars (2), tint */
export function capstanHead(b, o = {}) {
  const tint = o.tint || 'oxide';
  const seg = b.detail ? 30 : 22;
  gear(b, 'steel', { at: [0, 0.22, 0], r: 1.72, n: 26, h: 0.17, teeth: 'ratchet', depth: 0.15, bevel: 0.016, back: false });
  b.lathe('enamel', {
    at: [0, 0.39, 0],
    tint,
    seg,
    crease: 0.6,
    profile: pairs([1.42, 0, 1.42, 0.08, 1.3, 0.14, 0.92, 0.4, 0.86, 0.62, 0.92, 0.86, 1.18, 1.06, 1.24, 1.1]),
  });
  const ribs = b.detail ? 8 : 6;
  for (let i = 0; i < ribs; i++)
    b.at({ ry: (TAU * i) / ribs }, () =>
      b.extrude('enamel', {
        tint,
        at: [0, 0.39, -0.06],
        shape: pairs([0.8, 0.05, 1.4, 0.05, 1.36, 0.16, 1.06, 0.36, 0.98, 0.6, 1.04, 0.86, 1.22, 1.04, 0.8, 1.06]),
        d: 0.12,
        bevel: 0.02,
      }),
    );
  for (let i = 0; i < 4; i++)
    b.torus(mat(b, 'strand'), { at: [0, 0.88 + i * 0.105, 0], R: 1.05 + Math.abs(i - 1.5) * 0.02, r: 0.056, seg: Math.round(seg * 0.8), tubeSeg: 5 });
  b.lathe('iron', { at: [0, 1.48, 0], tint: 'ink', seg, crease: 0.5, profile: pairs([1.2, 0, 1.36, 0.05, 1.36, 0.34, 1.26, 0.42, 0.9, 0.44]) });
  b.lathe('brass', {
    at: [0, 1.9, 0],
    seg,
    crease: 0.8,
    profile: pairs([0.94, 0, 0.94, 0.04, 0.8, 0.1, 0.42, 0.17, 0.2, 0.19, 0.2, 0.25, 0.1, 0.29, 0, 0.29]),
  });
  const n = 10;
  for (let i = 0; i < n; i++) {
    const a = (TAU * i) / n;
    b.at({ ry: a }, () => {
      for (const [dx, dy, sx, sy] of [
        [0, 0.075, 0.2, 0.03],
        [0, 0.225, 0.2, 0.03],
        [-0.085, 0.15, 0.03, 0.13],
        [0.085, 0.15, 0.03, 0.13],
      ])
        b.box('brass', { at: [dx, 1.48 + dy - sy / 2 + 0.045, 1.365], size: [sx, sy, 0.035], bevel: 0.008, skip: 'z-' });
      b.box('iron', { at: [0, 1.61, 1.352], size: [0.13, 0.12, 0.02], tint: 'ink', bevel: 0, skip: 'z- y- x- x+ y+' });
    });
  }
  for (const i of (o.bars === 0 ? [] : [1, 6]).slice(0, o.bars ?? 2))
    b.at({ ry: (TAU * i) / n }, () => {
      b.at({ y: 1.67, z: 1.36, rx: Math.PI / 2 }, () => {
        b.lathe('walnut', { profile: pairs([0.05, -0.1, 0.052, 0.1, 0.044, 1.0, 0.036, 1.5, 0.04, 1.56]), seg: 10, vseg: 9 });
        b.lathe('brass', { profile: pairs([0.044, 1.5, 0.05, 1.52, 0.05, 1.62, 0.03, 1.66, 0, 1.66]), seg: 10 });
      });
    });
}
/** Capstan as big as a car: bed, ratchet, pawl, drum, brass plate. Turns one string; its line goes to a sheave at the pit edge (local +x).
 *  o: at, ry, n (string number), head (false leaves the turning part out, for a Mover built with capstanHead), line (metres to the sheave, 2.9; 0
 *  none), tint */
export function capstan(b, o) {
  b.at(place(o), () => {
    b.lathe('iron', {
      tint: 'soot',
      seg: b.detail ? 28 : 18,
      crease: 0.4,
      profile: pairs([2.12, 0, 2.12, 0.1, 2.04, 0.16, 1.82, 0.18, 1.5, 0.2, 0, 0.2]),
    });
    bolts(b, ringPts([0, 0.16, 0], 1.95, [0, 1, 0], 12, 0.13), [0, 1, 0], { r: 0.045 });
    if (o.head !== false) capstanHead(b, { tint: o.tint, bars: o.bars });
    // pawl, on its own pedestal, engaged
    b.at({ ry: 0.62 }, () => {
      b.box('iron', { at: [0, 0.14, 2.02], size: [0.5, 0.3, 0.34], tint: 'ink', bevel: 0.04, skip: 'y-' });
      b.extrude('steel', {
        at: [0.08, 0.3, 2.02],
        rot: [-Math.PI / 2, 0, 0.1],
        shape: pairs([-0.12, -0.1, 0.1, -0.1, 0.16, 0.02, 0.1, 0.13, -0.3, 0.34, -0.42, 0.4, -0.46, 0.33, -0.18, 0.1]),
        d: 0.1,
        bevel: 0.014,
      });
      b.lathe('brass', { at: [0.08, 0.38, 2.03], profile: pairs([0.07, 0, 0.07, 0.05, 0.05, 0.07, 0, 0.07]), seg: 10 });
      b.tube('steel', { path: trios([0.1, 0.46, 2.03, 0.16, 0.62, 2.16, 0.24, 0.98, 2.3]), r: 0.018, radial: 6 });
      b.sphere('leather', { at: [0.24, 0.94, 2.3], r: 0.045, tint: 'oxblood', seg: 8, rings: 5 });
    });
    // maker's plate on a little lectern, facing the person turning
    b.at({ ry: -0.5, z: 0 }, () => {
      post(b, 'iron', [0, 0.1, 2.06], [0, 0.98, 2.06], { w: 0.07, t: 0.07, tint: 'ink' });
      b.at({ y: 1.0, z: 2.08, rx: -0.7 }, () => {
        b.box('brass', { at: [0, -0.16, 0], size: [0.62, 0.36, 0.025], bevel: 0.008 });
        sign(b, `STRING ${o.n ?? 4}\nHAUL GENTLY`, { at: [0, -0.14, 0.0135], w: 0.56, h: 0.31, style: 'small', bg: '#c79a45', fg: '#231a10' });
      });
    });
    const line = o.line ?? 2.9;
    if (line) {
      rope(b, [0.2, 1.05, -1.06], [line, 0.62, -0.42], { r: 0.05, strands: 6, pitch: 1.4, seg: 0.8, fine: false });
      sheave(b, { at: [line + 0.02, 0.44, -0.2], ry: 0, r: 0.3, stand: 0.44 });
    }
    if (o.solid !== false) {
      b.wall({ size: [2.9, 1.9, 2.9], noNav: true, noBake: true });
      b.wall({ size: [2.9, 1.9, 2.9], ry: Math.PI / 4, noBake: true });
      b.wall({ size: [3.8, 0.42, 3.0], noNav: true, noBake: true });
      b.wall({ size: [3.0, 0.42, 3.8], noNav: true, noBake: true });
      b.wall({ size: [1.25, 1.75, 1.25], ghost: true });
      b.wall({ size: [2.6, 0.25, 2.6], ghost: true });
    }
  });
}
/** Grooved wheel in cheeks. at = axle centre. o: r (0.4), stand (height of a floor pedestal under it), hang (length of a strap above it), tint;
 * axle along local z */
export function sheave(b, o) {
  const r = o.r || 0.4;
  const t = r * 0.34;
  const tint = o.tint || 'oxide';
  b.at(place(o), () => {
    b.at({ rx: Math.PI / 2 }, () => {
      b.lathe('steel', {
        profile: pairs([
          r * 0.3,
          -t * 0.4,
          r * 0.9,
          -t * 0.34,
          r,
          -t * 0.5,
          r,
          -t * 0.4,
          r * 0.8,
          -t * 0.12,
          r * 0.8,
          t * 0.12,
          r,
          t * 0.4,
          r,
          t * 0.5,
          r * 0.9,
          t * 0.34,
          r * 0.3,
          t * 0.4,
        ]),
        seg: b.detail ? 24 : 18,
        crease: 0.5,
      });
      b.cyl('brass', { at: [0, -t * 1.05, 0], r: r * 0.16, h: t * 2.1, seg: 10 });
    });
    for (const s of [-1, 1]) {
      const z = s * t * 0.72;
      if (o.stand)
        b.extrude('iron', {
          at: [0, 0, z - 0.018],
          shape: pairs([-r * 0.8, -o.stand, r * 0.8, -o.stand, r * 0.3, r * 0.16, r * 0.14, r * 0.3, -r * 0.14, r * 0.3, -r * 0.3, r * 0.16]),
          d: 0.036,
          tint: 'ink',
          bevel: 0.008,
        });
      else
        b.extrude('enamel', {
          at: [0, 0, z - 0.02],
          shape: pairs([-r * 0.2, -r * 0.36, r * 0.2, -r * 0.36, r * 0.42, 0, r * 0.26, r * 1.2, -r * 0.26, r * 1.2, -r * 0.42, 0]),
          d: 0.04,
          tint,
          bevel: 0.01,
        });
    }
    if (o.stand) b.box('iron', { at: [0, -o.stand, 0], size: [r * 2, 0.05, t * 2.6], tint: 'ink', bevel: 0.012 });
    else {
      b.box('enamel', { at: [0, r * 1.02, 0], size: [r * 0.6, r * 0.3, t * 1.8], tint, bevel: 0.02 });
      if (o.hang) post(b, 'steel', [0, r * 1.3, 0], [0, r * 1.3 + o.hang, 0], { w: 0.05, t: 0.05 });
    }
  });
}

// ---- tuning stand ----------------------------------------------------------------------------------------------------------
/** Where a string is tuned: a round iron step, a walnut lectern with a scope and two dials, a brass ear trumpet pointed at the string.
 *  Stand at local +z, face -z. The string is at local z = -reach. o: at, ry, n, reach (1.9), wheel (true: a fixed hand wheel; false leaves room
 *  for toys.js Wheel) */
export function tuningStand(b, o) {
  const reach = o.reach || 1.9;
  b.at(place(o), () => {
    b.lathe('tread', { profile: pairs([1.12, 0, 1.12, 0.11, 1.08, 0.13, 0, 0.13]), seg: 26, crease: 0.4 });
    b.lathe('brass', { profile: pairs([1.13, 0.085, 1.15, 0.1, 1.15, 0.12, 1.1, 0.135]), seg: 26 });
    b.wall({ size: [1.9, 0.13, 1.9], surf: 'metal' });
    floorSign(b, 'STAND\nHERE', { at: [0, 0.13, 0.42], h: 0.4, w: 0.6 });
    b.at({ y: 0.13, z: -0.52 }, () => {
      b.lathe('iron', { tint: 'ink', profile: pairs([0.3, 0, 0.3, 0.05, 0.14, 0.1, 0.09, 0.18, 0.09, 0.72, 0.16, 0.8]), seg: 14 });
      b.at({ y: 0.8 }, () => {
        b.extrude('walnut', {
          at: [-0.5, 0, 0],
          ry: Math.PI / 2,
          shape: pairs([-0.3, 0, 0.24, 0, 0.24, 0.44, 0.14, 0.44, -0.3, 0.12]),
          d: 1,
          bevel: 0.02,
        });
        b.at({ y: 0.29, z: 0.085, rx: -Math.PI / 2 + 0.632 }, () => {
          b.box('brass', { at: [0, -0.15, 0.004], size: [0.46, 0.3, 0.02], bevel: 0.01 });
          b.screen({ at: [0, -0.13, 0.0155], size: [0.42, 0.26], kind: 6, param: 0.4, seed: (o.n || 1) * 7, tint: 0x9fe0c0, power: 1.8 });
          for (const s of [-1, 1]) gauge(b, { at: [s * 0.36, 0.0, 0.005], r: 0.082, seed: 9 + s + (o.n || 0) });
        });
        b.box('enamel', { at: [0, 0.44, -0.19], size: [0.5, 0.2, 0.05], tint: 'bottle', bevel: 0.01 });
        sign(b, `STRING ${o.n ?? 4}`, { at: [0, 0.465, -0.164], h: 0.15, w: 0.44, style: 'plate' });
        // the ear trumpet
        const m = reach - 0.72;
        b.tube('brass', {
          path: trios([0.38, 0.4, -0.06, 0.38, 0.86, -0.06, 0.3, 1.02, -0.3, 0.06, 0.92, -m * 0.62]),
          r: 0.034,
          bend: 0.16,
          radial: 9,
        });
        b.at({ x: 0.06, y: 0.92, z: -m * 0.62, rx: -Math.PI / 2 - 0.1, ry: 0.1 }, () => {
          b.lathe('brass', {
            profile: pairs([0.034, 0, 0.045, 0.08, 0.075, 0.2, 0.15, 0.32, 0.27, 0.4, 0.29, 0.405, 0.27, 0.396, 0.14, 0.31, 0.06, 0.2, 0.02, 0.05]),
            seg: 22,
            crease: 0.9,
          });
        });
        if (o.wheel !== false) flywheel(b, { at: [0.62, 0.16, 0.02], ry: Math.PI / 2, r: 0.24, spokes: 5, rim: 0.02 });
        b.cyl('steel', { at: [0.5, 0.16, 0.02], rot: [0, 0, -Math.PI / 2], r: 0.022, h: 0.13, seg: 8 });
      });
      b.wall({ size: [1.0, 1.24, 0.5], noBake: true });
      b.wall({ at: [0, 0.8, 0], size: [0.9, 0.34, 0.4], noNav: true });
    });
  });
}

// ---- yard things --------------------------------------------------------------------------------------------------------------
/** Cable drum standing on its rims; cable still on it. Good cover. o: at, ry (axle along local x), r (0.95), w (0.9), tint, cable (r of the cable,
 * 0.045; 0 for an empty drum), label */
export function cableDrum(b, o) {
  const r = o.r || 0.95;
  const w = o.w || 0.9;
  const tint = o.tint || 'ochre';
  const seg = b.detail ? 30 : 22;
  b.at(place(o), () => {
    b.at({ y: r, rz: Math.PI / 2 }, () => {
      for (const s of [-1, 1])
        b.at({ y: s * (w / 2) }, () => {
          b.lathe('enamel', {
            tint,
            seg,
            crease: 0.4,
            profile: pairs([
              0,
              -0.045,
              r * 0.3,
              -0.045,
              r * 0.32,
              -0.035,
              r * 0.86,
              -0.035,
              r * 0.86,
              0.035,
              r * 0.32,
              0.035,
              r * 0.3,
              0.045,
              0,
              0.045,
            ]),
          });
          b.lathe('steel', { seg, crease: 0.4, profile: pairs([r * 0.86, -0.05, r, -0.05, r, 0.05, r * 0.86, 0.05, r * 0.86, -0.05]) });
          b.lathe('iron', {
            at: [0, s * 0.045, 0],
            tint: 'ink',
            seg: 12,
            rot: s < 0 ? [Math.PI, 0, 0] : undefined,
            profile: pairs([0.16, 0, 0.16, 0.02, 0.07, 0.04, 0.07, 0.01, 0, 0.01]),
          });
          if (b.detail) rivets(b, ringPts([0, s * 0.04, 0], r * 0.6, [0, s, 0], 8), [0, s, 0], { r: 0.03, mat: 'steel' });
        });
      const c = o.cable ?? 0.045;
      if (c) {
        const p = [];
        const n = Math.max(3, Math.floor((w - 0.12) / (c * 2)));
        const e = (w - 0.09) / n;
        for (let i = 0; i < n; i++) {
          const y = -w / 2 + 0.045 + e * i;
          p.push([r * 0.7, y], [r * 0.7 + c * 0.75, y + e * 0.28], [r * 0.7 + c * 0.75, y + e * 0.72]);
        }
        p.push([r * 0.7, w / 2 - 0.045]);
        b.lathe('strand', { profile: p, seg, crease: 1.2, vseg: 9 });
      } else b.cyl('enamel', { at: [0, -w / 2 + 0.03, 0], r: r * 0.42, h: w - 0.06, tint: 'soot', seg, caps: false });
    });
    if (o.label)
      for (const s of [-1, 1])
        b.at({ x: s * (w / 2 + 0.036), y: r * 1.28, ry: (s * Math.PI) / 2 }, () =>
          sign(b, o.label, { at: [0, 0, 0], h: r * 0.2, w: r * 0.8, style: 'stencil', fg: '#231a10' }),
        );
    for (const s of [-1, 1]) b.box('walnut', { at: [0, 0, s * r * 0.44], rot: [s * 0.5, 0, 0], size: [w * 0.8, 0.09, 0.16], bevel: 0.015 });
    if (o.solid !== false) {
      b.wall({ size: [w, r * 1.94, r * 1.3], surf: 'wood', noBake: true });
      b.wall({ at: [0, r * 0.42, 0], size: [w, r * 1.1, r * 1.86], noNav: true, surf: 'wood', noBake: true });
      b.wall({ at: [0, r * 0.4, 0], size: [w * 0.6, r * 1.2, r * 1.1], ghost: true });
    }
  });
}
/** Rosin barrel. o: at, ry, open (lid off, amber lumps inside), r (0.3), h (0.86), label */
export function rosinBarrel(b, o) {
  const r = o.r || 0.3;
  const h = o.h || 0.86;
  const seg = b.detail ? 18 : 12;
  b.at(place(o), () => {
    const prof = pairs([r * 0.8, 0, r * 0.82, 0.03, r * 0.94, h * 0.25, r, h * 0.5, r * 0.94, h * 0.75, r * 0.82, h - 0.02, r * 0.8, h]);
    b.lathe('walnut', {
      profile: [
        ...prof,
        [r * 0.72, h],
        ...(o.open
          ? [
              [r * 0.72, h - 0.16],
              [0, h - 0.16],
            ]
          : [
              [r * 0.72, h - 0.04],
              [0, h - 0.04],
            ]),
      ],
      seg,
      crease: 0.5,
      solid: true,
      solidR: r * 0.95,
      surf: 'wood',
    });
    for (const y of [0.05, 0.27, 0.68, 0.9]) {
      const k = r * (0.8 + 0.2 * Math.sin(Math.PI * y)) + 0.006;
      b.lathe('brass', { profile: pairs([k, h * y, k + 0.008, h * y + 0.006, k + 0.008, h * y + 0.04, k, h * y + 0.046]), seg });
    }
    if (o.open) {
      const rng = makeRng(Math.round((o.at?.[0] || 0) * 13 + (o.at?.[2] || 0) * 7) + 9);
      for (let i = 0; i < 9; i++) {
        const a = rng() * TAU;
        const d = Math.sqrt(rng()) * r * 0.5;
        const k = rng.range(0.05, 0.1);
        b.box('leather', {
          at: [Math.cos(a) * d, h - 0.17 + rng() * 0.03, Math.sin(a) * d],
          rot: [rng(), rng() * 3, rng()],
          size: [k, k * 0.8, k * 1.1],
          tint: 0xc8771c,
          gloss: 0.3,
          bevel: k * 0.25,
        });
      }
    }
    if (o.label !== false) curvedSign(b, o.label || 'ROSIN', { at: [0, h * 0.42, 0], ry: o.face || 0, r: r * 0.985, r1: r, h: 0.14, fg: '#ece2c9' });
  });
}
/** Both. The plate that rings: a bronze disc on two short chains. Origin = the pin it swings from; hangs down 1.05 m. o: r (0.42), text */
export function bellDisc(b, o = {}) {
  const r = o.r || 0.42;
  for (const s of [-1, 1]) chain(b, [s * r * 0.42, 0, 0], [s * r * 0.42, -0.22, 0], { r: 0.03 });
  b.at({ y: -0.2 - r, rx: Math.PI / 2 }, () => {
    b.lathe('brass', {
      seg: b.detail ? 32 : 20,
      crease: 0.7,
      profile: pairs([
        0,
        -0.035,
        r * 0.84,
        -0.035,
        r * 0.9,
        -0.05,
        r,
        -0.04,
        r,
        0.04,
        r * 0.9,
        0.05,
        r * 0.84,
        0.035,
        r * 0.4,
        0.03,
        r * 0.34,
        0.05,
        r * 0.24,
        0.075,
        0,
        0.085,
      ]),
    });
  });
  if (!isModel(b) && o.text !== false)
    sign(b, o.text || 'RING ME', { at: [0, -0.2 - r * 1.8, 0.037], h: 0.1, w: r * 1.05, style: 'paint', fg: '#4a2f12' });
}
/** Bell-plate on a stand or a wall bracket: hit it with the key and whatever it belongs to opens. Faces +z. Its centre is `at` + [0, 1.62, 0.1].
 *  o: at, ry, wall (bracket instead of a stand), disc (false: leave the plate out and hang bellDisc on a Mover at [0, 2.24, 0.1]), text, lamp
 *  (glow colour, group), sign */
export function bellPlate(b, o) {
  b.at(place(o), () => {
    const y = 2.3;
    if (o.wall) {
      b.box('iron', { at: [0, y - 0.3, 0.02], size: [0.3, 0.5, 0.05], tint: 'ink', bevel: 0.012 });
      for (const s of [-1, 1]) post(b, 'iron', [s * 0.1, y - 0.2, 0.04], [s * 0.18, y, 0.2], { w: 0.04, t: 0.04, tint: 'ink' });
      post(b, 'iron', [-0.4, y, 0.2], [0.4, y, 0.2], { w: 0.06, t: 0.06, tint: 'ink', caps: true });
    } else {
      for (const s of [-1, 1]) {
        post(b, 'enamel', [s * 0.62, 0, 0.1], [s * 0.62, y + 0.06, 0.1], { w: 0.09, t: 0.09, tint: 'oxide' });
        b.box('iron', { at: [s * 0.62, 0, 0.1], size: [0.24, 0.1, 0.7], tint: 'ink', bevel: 0.025 });
        for (const e of [-1, 1])
          strut(b, 'enamel', [s * 0.62, 0.08, 0.1 + e * 0.32], [s * 0.62, 0.72, 0.1 + e * 0.03], { w: 0.05, t: 0.03, up: [1, 0, 0], tint: 'oxide' });
        b.sphere('brass', { at: [s * 0.62, y + 0.05, 0.1], r: 0.06, seg: 10, rings: 6 });
        b.wall({ at: [s * 0.62, 0, 0.1], size: [0.16, y, 0.5], noNav: true });
      }
      post(b, 'enamel', [-0.62, y, 0.1], [0.62, y, 0.1], { w: 0.09, t: 0.07, tint: 'oxide' });
    }
    const z = o.wall ? 0.2 : 0.1;
    if (o.disc !== false) b.at([0, y - 0.04, z], () => bellDisc(b, { text: o.text }));
    const c = o.lamp ?? 0xffb040;
    b.lathe('brass', { at: [0, y + 0.05, z], profile: pairs([0.07, 0, 0.07, 0.02, 0.05, 0.035]), seg: 12 });
    b.glow('sphere', { at: [0, y + 0.08, z], r: 0.055, from: 0, tint: c, power: 5, seg: 10, rings: 5, group: 2 });
    if (o.sign) sign(b, o.sign, { at: [0, y + 0.24, z], h: 0.2, style: 'plate' });
  });
}
/** Rack of great tuning forks on a wall. One hook is empty; everybody knows which. at = bottom centre on the wall. o: w (3) */
export function forkRack(b, o) {
  const notes = ['A', 'B flat', 'B', 'C', 'D', 'E', 'F', 'G'];
  const n = o.n || 7;
  const w = o.w || 3;
  b.at(place(o), () => {
    b.box('walnut', { at: [0, 1.34, 0.03], size: [w, 0.16, 0.06], bevel: 0.016, skip: 'z-' });
    b.box('walnut', { at: [0, 0.02, 0.03], size: [w, 0.1, 0.06], bevel: 0.016, skip: 'z-' });
    for (let i = 0; i < n; i++) {
      const x = -w / 2 + (w * (i + 0.5)) / n;
      const k = 1.18 - i * 0.075;
      for (const s of [-1, 1]) b.cyl('brass', { at: [x + s * 0.035, 1.42, 0.05], rot: [Math.PI / 2 - 0.2, 0, 0], r: 0.011, h: 0.1, seg: 6 });
      sign(b, i === 1 ? 'B flat\nborrowed' : notes[i % 8], { at: [x, 0.03, 0.062], h: 0.08, w: 0.26, style: 'small' });
      if (i === 1) continue;
      b.at({ x, y: 1.42, z: 0.1, rx: 0.03 }, () => {
        const t = 0.034;
        const g = 0.07;
        b.tube('steel', {
          path: trios([-g, -1.1 * k, 0, -g, -0.2, 0, 0, -0.05, 0, g, -0.2, 0, g, -1.1 * k, 0]),
          r: t * 0.62,
          bend: 0.1,
          radial: 7,
          caps: true,
        });
        b.lathe('steel', { at: [0, -0.07, 0], profile: pairs([0.03, 0, 0.018, 0.05, 0.016, 0.2, 0.026, 0.24, 0.026, 0.28, 0, 0.3]), seg: 9 });
      });
    }
    sign(b, 'FORKS. PUT THEM BACK.', { at: [0, 1.62, 0.004], h: 0.16, w: 1.7, style: 'plate' });
  });
}
/** Both. Crane block and ramshorn hook hanging from `at`. o: drop (rope length above it, 3), s (scale 1), tint */
export function craneHook(b, o = {}) {
  const s = o.s || 1;
  const drop = o.drop ?? 3;
  const tint = o.tint || 'mustard';
  b.at({ ...place(o), s: 1 }, () => {
    for (const x of [-0.11 * s, 0.11 * s]) b.tube('steel', { path: trios([x, 0, 0, x, -drop, 0]), r: 0.018 * s, radial: 6, seg: 3 });
    b.at({ y: -drop - 0.62 * s, s }, () => {
      for (const z of [-0.12, 0.09])
        b.extrude('enamel', {
          at: [0, 0, z],
          tint,
          shape: pairs([-0.16, 0, 0.16, 0, 0.3, 0.24, 0.3, 0.5, 0.18, 0.7, -0.18, 0.7, -0.3, 0.5, -0.3, 0.24]),
          d: 0.03,
          bevel: 0.008,
        });
      b.at({ y: 0.42, rx: Math.PI / 2 }, () => {
        b.lathe('steel', { profile: pairs([0.24, -0.08, 0.24, -0.06, 0.2, 0, 0.24, 0.06, 0.24, 0.08]), seg: 18 });
        b.cyl('brass', { at: [0, -0.15, 0], r: 0.05, h: 0.3, seg: 10 });
      });
      b.lathe('steel', { at: [0, -0.18, 0], profile: pairs([0.05, 0, 0.05, 0.1, 0.09, 0.12, 0.09, 0.2, 0.05, 0.24]), seg: 12 });
      for (const q of [-1, 1])
        b.tube('steel', {
          path: trios([0, -0.1, 0, 0, -0.34, 0, q * 0.12, -0.5, 0, q * 0.3, -0.46, 0, q * 0.36, -0.28, 0]),
          r: 0.055,
          taper: (t) => 1 - t * 0.62,
          bend: 0.12,
          radial: 9,
          caps: true,
        });
    });
  });
}
/** Painted working area round a pit or machine: hazard border with a cream line inside. pts: [[x, z], …] loop */
export function dangerZone(b, pts, y = 0) {
  lane(b, pts, { w: 0.26, hazard: true, loop: true, y });
}
/** Painted figure on the floor, eight feet from anything that matters. */
export function floorNumber(b, n, o) {
  floorSign(b, String(n), { at: o.at, ry: o.ry, h: o.h || 1.4, w: (o.h || 1.4) * 0.8 * String(n).length + 0.3, style: 'paint', fg: o.fg, px: 60 });
}

// Furniture of the brig: the desk, the records, the slippers, the one chair.
import { sign } from '../../kit.js';
import { SIGN_STYLES, FONTS } from '../../signs.js';
import { makeRng, TAU } from '../../../core/util.js';
import { pairs, strut, trios } from './common.js';
import { place } from './ironwork.js';
import { BONE } from './echo.js';

const LAMP = 0xffc47a;

/** Reception desk: a half round of bone enamel with a walnut top, a green shade, a ledger and a bell nobody rings. Stand at local +z to be received.
 *  o: r (1.5), h (1.08), sign, lamp (power, 5) */
export function brigDesk(b, o = {}) {
  const R = o.r || 1.5;
  const h = o.h || 1.08;
  const seg = b.detail ? 26 : 16;
  const arc = [-1.75, 1.75]; // open at the back
  b.at(place(o), () => {
    b.lathe('rubber', { arc, seg, tint: 'ink', profile: pairs([R - 0.05, 0, R - 0.05, 0.12, R - 0.02, 0.13]) });
    b.lathe('enamel', { arc, seg, tint: BONE, crease: 0.5, vseg: 0.4, profile: pairs([R - 0.02, 0.13, R, 0.16, R, h - 0.16, R - 0.03, h - 0.12]) });
    for (const y of [0.42, 0.46, 0.5])
      b.lathe('brass', { arc, seg, at: [0, y, 0], profile: pairs([R - 0.002, 0, R + 0.008, 0.004, R + 0.008, 0.012, R - 0.002, 0.016]) });
    b.lathe('walnut', {
      arc,
      seg,
      crease: 0.5,
      profile: pairs([R - 0.03, h - 0.1, R + 0.1, h - 0.06, R + 0.12, h - 0.03, R + 0.1, h, R - 0.42, h, R - 0.44, h - 0.05]),
    });
    b.lathe('walnut', {
      arc,
      seg: Math.round(seg * 0.7),
      crease: 0.5,
      tint: 0xb8a890,
      profile: pairs([R - 0.44, h - 0.05, R - 0.4, h - 0.28, R - 0.4, 0.02]),
    });
    for (const a of arc) {
      const c = [Math.sin(a), Math.cos(a)];
      strut(b, 'enamel', [c[0] * (R - 0.22), 0.0, c[1] * (R - 0.22)], [c[0] * (R - 0.22), h - 0.05, c[1] * (R - 0.22)], {
        w: 0.42,
        t: 0.03,
        up: [-c[1] * Math.sign(a), 0, c[0] * Math.sign(a)],
        tint: BONE,
      });
    }
    const on = (a, r, fn) => b.at({ x: Math.sin(a) * r, y: h, z: Math.cos(a) * r, ry: a }, fn);
    on(0.62, R - 0.16, () => deskLamp(b, o.lamp ?? 5));
    on(-0.1, R - 0.12, () => {
      // ledger, open
      for (const s of [-1, 1])
        b.at({ x: s * 0.15, y: 0.012, rz: s * -0.05 }, () => b.box('cloth', { size: [0.29, 0.03, 0.4], tint: 'cream', bevel: 0.01, skip: 'y-' }));
      b.box('leather', { size: [0.64, 0.012, 0.44], tint: 'oxblood', bevel: 0.004 });
      strut(b, 'brass', [0.2, 0.05, 0.1], [0.36, 0.052, -0.06], { w: 0.01, t: 0.01, caps: true });
    });
    on(-0.62, R - 0.1, () => {
      b.lathe('brass', {
        profile: pairs([0.055, 0, 0.055, 0.012, 0.05, 0.02, 0.048, 0.04, 0.03, 0.058, 0.008, 0.062, 0.008, 0.074, 0, 0.076]),
        seg: 14,
      });
      sign(b, 'RING\nIN YOUR HEAD', { at: [0, 0.02, 0.09], rot: [-0.5, 0, 0], h: 0.09, w: 0.17, style: 'small' });
    });
    on(1.15, R - 0.18, () =>
      b
        .box('leather', { size: [0.24, 0.07, 0.32], tint: 'bottle', bevel: 0.014, skip: 'y-' })
        .box('leather', { at: [0.01, 0.07, 0.01], ry: 0.2, size: [0.22, 0.05, 0.3], tint: 'oxide', bevel: 0.012, skip: 'y-' }),
    );
    if (o.sign !== false) {
      b.at({ y: h * 0.6, z: R * 1.004 }, () =>
        sign(b, o.sign || 'THE ECHO\nLEAVE EVERY SOUND WITH THE DESK', { at: [0, 0, 0.004], h: 0.3, w: 1.1, style: 'plate' }),
      );
    }
    for (const a of [-1.3, -0.45, 0.45, 1.3])
      b.wall({ at: [Math.sin(a) * (R - 0.2), 0, Math.cos(a) * (R - 0.2)], ry: a, size: [1.36, h, 0.5], noBake: true });
    b.wall({ at: [0, 0, 0.6], size: [R * 1.2, h - 0.25, R * 0.5], ghost: true });
  });
}
/** Banker's lamp with a green glass shade. at = desk top. */
export function deskLamp(b, power = 5, o = {}) {
  b.at(place(o), () => {
    b.lathe('brass', { profile: pairs([0.085, 0, 0.085, 0.012, 0.03, 0.03, 0.012, 0.05, 0.012, 0.3, 0.02, 0.31, 0.012, 0.32]), seg: 12 });
    b.at({ y: 0.36 }, () => {
      b.extrude('enamel', {
        at: [-0.14, 0, 0],
        ry: Math.PI / 2,
        shape: pairs([-0.07, -0.05, -0.062, -0.05, 0, 0.012, 0.062, -0.05, 0.07, -0.05, 0.05, 0.005, 0, 0.034, -0.05, 0.005]),
        d: 0.28,
        tint: 'bottle',
        gloss: 0.4,
        bevel: 0,
      });
      b.glow('cyl', { at: [-0.1, -0.026, 0], rot: [0, 0, -Math.PI / 2], r: 0.014, h: 0.2, seg: 6, tint: LAMP, power: 6 });
    });
    if (power)
      b.light({
        type: 'spot',
        at: [0, 0.32, 0],
        dir: [0, -1, 0],
        angle: 1.2,
        soft: 0.4,
        color: LAMP,
        power: power * 0.6,
        range: 4,
        size: 0.12,
        clear: 0.2,
      });
    if (power) b.light({ at: [0, 0.42, 0], color: 0xbfd8a8, power: power * 0.25, range: 4.5, size: 0.2, clear: 0.4 });
  });
}
/** Records: card drawers below, box files above, letters on brass. Backs onto a wall at local z = 0. o: w (2.4), h (2.5), d (0.46), letters ('A' …
 * on the drawers), ladder (false), seed */
export function recordShelves(b, o = {}) {
  const w = o.w || 2.4;
  const h = o.h || 2.5;
  const d = o.d || 0.46;
  const rnd = makeRng(o.seed || 11);
  const letters = o.letters || 'ABCDEFGHIJKLMNOPRSTW';
  b.at(place(o), () => {
    const frame = { tint: 0xc8b9a2 };
    b.box('walnut', { at: [0, 0, d / 2], size: [w, 0.1, d - 0.04], ...frame, tint: 'ink', skip: 'y- z-', bevel: 0.01 });
    for (const s of [-1, 1])
      b.box('walnut', { at: [s * (w / 2 - 0.02), 0.1, d / 2], size: [0.04, h - 0.16, d], bevel: 0.008, skip: 'y- y+ z-', ...frame });
    b.box('walnut', { at: [0, h - 0.06, d / 2 + 0.02], size: [w + 0.08, 0.06, d + 0.05], bevel: 0.016, skip: 'z-', ...frame });
    // drawers
    const nx = Math.round((w - 0.08) / 0.29);
    const dw = (w - 0.08) / nx;
    const rows = 4;
    const dh = 0.235;
    b.quad('walnut', {
      tint: 0x55483a,
      p: trios([-w / 2, 0.1, d - 0.03, w / 2, 0.1, d - 0.03, w / 2, 0.1 + rows * dh, d - 0.03, -w / 2, 0.1 + rows * dh, d - 0.03]),
    });
    for (let j = 0; j < rows; j++)
      for (let i = 0; i < nx; i++) {
        const x = -w / 2 + 0.04 + (i + 0.5) * dw;
        const y = 0.1 + (rows - 1 - j) * dh;
        const out = rnd() < 0.05 ? 0.12 + rnd() * 0.14 : 0;
        b.box('walnut', {
          at: [x, y + 0.008, d - 0.03 + out / 2],
          size: [dw - 0.014, dh - 0.016, 0.034 + out],
          bevel: b.detail ? 0.007 : 0,
          skip: 'z-',
          ...frame,
        });
        const f = d + 0.004 - 0.017 + out;
        strut(b, 'brass', [x - 0.045, y + dh * 0.62, f + 0.003], [x + 0.045, y + dh * 0.62, f + 0.003], { w: 0.05, t: 0.004, up: [0, 0, 1] });
        const t = letters[(j * nx + i) % letters.length];
        sign(b, t, { at: [x, y + dh * 0.62 - 0.021, f + 0.0025], h: 0.042, w: 0.08, style: 'small' });
        b.lathe('brass', {
          at: [x, y + dh * 0.3, f],
          rot: [Math.PI / 2, 0, 0],
          profile: pairs([0.006, 0, 0.006, 0.014, 0.015, 0.02, 0.012, 0.03, 0, 0.032]),
          seg: b.detail ? 7 : 5,
        });
      }
    // shelves with box files and rolls
    const y0 = 0.1 + rows * dh + 0.02;
    const shelves = Math.max(1, Math.round((h - 0.06 - y0) / 0.38));
    const sh = (h - 0.06 - y0) / shelves;
    b.quad('walnut', { tint: 0x55483a, p: trios([-w / 2, y0, 0.02, w / 2, y0, 0.02, w / 2, h, 0.02, -w / 2, h, 0.02]) });
    for (let j = 0; j < shelves; j++) {
      const y = y0 + j * sh;
      b.box('walnut', { at: [0, y - 0.02, d / 2], size: [w - 0.06, 0.026, d - 0.02], bevel: 0.005, skip: 'z- x- x+', ...frame });
      let x = -w / 2 + 0.06;
      while (x < w / 2 - 0.12) {
        const k = rnd();
        if (k < 0.08) {
          x += 0.12 + rnd() * 0.2; // a gap where somebody has borrowed a life
          continue;
        }
        const t = 0.055 + rnd() * 0.045;
        const hh = sh * (0.66 + rnd() * 0.16);
        const lean = rnd() < 0.08 ? 0.12 : 0;
        const tint = ['bone', 0x9d8f77, 'oxblood', 'bottle', 0x6d6a60, 'mustard'][Math.floor(rnd() * 6)];
        b.box('cloth', {
          at: [x + t / 2, y + 0.006, d * 0.5 + lean * 0.08],
          rot: [0, 0, lean],
          size: [t - 0.005, hh, d * 0.66],
          tint,
          bevel: 0,
          skip: 'y- z-',
        });
        const front = d * 0.83 + lean * 0.08 + 0.003; // a leaning one stands in front of its neighbour
        if (b.detail && rnd() < 0.6)
          strut(b, 'cloth', [x + t / 2, y + hh * 0.55, front], [x + t / 2, y + hh * 0.8, front], {
            w: t * 0.6,
            t: 0.003,
            up: [0, 0, 1],
            tint: 'cream',
          });
        x += t + (lean ? 0.05 : 0);
      }
    }
    if (o.ladder) {
      const lx = (o.ladderAt ?? 0.25) * w;
      b.tube('brass', { path: [[-w / 2, h - 0.2, d + 0.07], [w / 2, h - 0.2, d + 0.07]], r: 0.014, radial: 7 }); // prettier-ignore
      for (const s of [-1, 1]) {
        strut(b, 'walnut', [lx + s * 0.19, 0.03, d + 0.62], [lx + s * 0.19, h - 0.1, d + 0.1], { w: 0.03, t: 0.06, caps: true });
        b.lathe('rubber', {
          at: [lx + s * 0.19 + 0.012, 0.045, d + 0.62],
          rot: [0, 0, Math.PI / 2],
          tint: 'ink',
          profile: pairs([0, 0, 0.045, 0, 0.045, 0.025, 0, 0.025]),
          seg: 10,
        });
      }
      const n = Math.round(h / 0.27);
      for (let i = 1; i < n; i++)
        strut(
          b,
          'walnut',
          [lx - 0.19, 0.03 + ((h - 0.13) * i) / n, d + 0.62 - (0.52 * i) / n],
          [lx + 0.19, 0.03 + ((h - 0.13) * i) / n, d + 0.62 - (0.52 * i) / n],
          { w: 0.07, t: 0.02 },
        );
    }
    b.wall({ at: [0, 0, d / 2], size: [w, h, d], noBake: true });
    b.wall({ at: [0, 0.1, 0.06], size: [w - 0.1, h - 0.2, 0.1], ghost: true });
  });
}
/** Iron cot with a thin mattress, a pillow and a folded blanket. Head at local -z. o: made (true), tint (blanket) */
export function cot(b, o = {}) {
  b.at(place(o), () => {
    const w = 0.8;
    const L = 1.95;
    for (const s of [-1, 1]) {
      const z = (s * L) / 2;
      const h = s < 0 ? 0.92 : 0.7;
      b.tube('iron', { path: trios([-w / 2, 0, z, -w / 2, h, z, w / 2, h, z, w / 2, 0, z]), r: 0.017, bend: 0.12, radial: 7, tint: 'soot' });
      for (let i = 1; i < 5; i++) b.cyl('iron', { at: [-w / 2 + (w * i) / 5, 0.36, z], r: 0.007, h: h - 0.36, seg: 5, caps: false, tint: 'soot' });
      strut(b, 'iron', [-w / 2, 0.35, z], [w / 2, 0.35, z], { w: 0.03, t: 0.03, tint: 'soot' });
      strut(b, 'iron', [(s * w) / 2, 0.35, -L / 2], [(s * w) / 2, 0.35, L / 2], { w: 0.03, t: 0.04, tint: 'soot' });
    }
    b.box('cloth', { at: [0, 0.37, 0], size: [w - 0.05, 0.11, L - 0.08], tint: 'cream', bevel: 0.04, segs: 2 });
    b.box('cloth', { at: [0, 0.48, -L / 2 + 0.26], size: [0.54, 0.09, 0.34], tint: 'white', bevel: 0.04, segs: 2 });
    if (o.made === false)
      b.at({ x: 0.12, y: 0.475, z: 0.42, ry: 0.4 }, () => b.box('cloth', { size: [0.66, 0.1, 0.7], tint: o.tint || 'slate', bevel: 0.05, segs: 2 }));
    else
      for (let i = 0; i < 3; i++)
        b.box('cloth', {
          at: [0, 0.48 + i * 0.045, L / 2 - 0.28],
          size: [0.62 - i * 0.02, 0.045, 0.36 - i * 0.02],
          tint: o.tint || 'slate',
          bevel: 0.018,
        });
    b.wall({ size: [w, 0.5, L], surf: 'cloth' });
  });
}

// ---- six years of notation ---------------------------------------------------------------------------------------------------
const rnd = makeRng(1906);
/** Staves scratched into the foam with a spoon handle: neat at first, then not. t: which part of the piece. */
SIGN_STYLES.scratch = (g, w, h, t, o) => {
  const ink = o.fg || '#2b2620';
  const rows = o.rows || Math.max(2, Math.round((h / w) * 9));
  const gap = h / (rows + 0.6);
  const s = gap * 0.105; // half the distance between two lines of a stave
  const worn = (x) => (x / w) * 0.5 + 0.3;
  g.strokeStyle = g.fillStyle = ink;
  g.lineCap = 'round';
  for (let r = 0; r < rows; r++) {
    const y = gap * (r + 0.72);
    const tilt = (rnd() - 0.5) * gap * 0.18;
    const at = (x) => y + (tilt * x) / w + Math.sin(x * 0.02 + r) * s * 0.4;
    for (let l = -2; l <= 2; l++) {
      g.globalAlpha = 0.55 + 0.25 * rnd();
      g.lineWidth = Math.max(0.6, s * 0.16);
      g.beginPath();
      let on = false;
      for (let x = w * 0.02; x < w * 0.985; x += 6) {
        const k = at(x) + l * s * 2 + (rnd() - 0.5) * s * 0.35;
        if (rnd() < 0.012) on = false;
        if (on) g.lineTo(x, k);
        else g.moveTo(x, k);
        on = true;
      }
      g.stroke();
    }
    // notes: a line that wanders, in groups joined by beams
    let x = w * (0.05 + rnd() * 0.03);
    let p = Math.floor(rnd() * 5) - 2;
    while (x < w * 0.95) {
      const n = 1 + Math.floor(rnd() * 4);
      const step = s * (2.7 + rnd() * 1.7);
      const up = p < 1;
      const heads = [];
      for (let i = 0; i < n && x < w * 0.955; i++) {
        p = Math.max(-5, Math.min(5, p + Math.floor(rnd() * 5) - 2));
        const hy = at(x) - p * s;
        heads.push([x, hy]);
        g.globalAlpha = 0.95;
        g.beginPath();
        g.ellipse(x, hy, s * 1.12, s * 0.78, -0.45, 0, TAU);
        if (rnd() < 0.8) g.fill();
        else {
          g.lineWidth = Math.max(0.8, s * 0.3);
          g.stroke();
        }
        x += step;
      }
      if (heads.length) {
        const e = up ? -1 : 1;
        const far = e < 0 ? Math.min(...heads.map((q) => q[1])) - s * 5.4 : Math.max(...heads.map((q) => q[1])) + s * 5.4;
        g.lineWidth = Math.max(0.7, s * 0.24);
        for (const q of heads) {
          g.beginPath();
          g.moveTo(q[0] - e * s * 1.05, q[1]);
          g.lineTo(q[0] - e * s * 1.05, far);
          g.stroke();
        }
        if (heads.length > 1) {
          g.lineWidth = s * 0.85;
          g.lineCap = 'butt';
          g.beginPath();
          g.moveTo(heads[0][0] - e * s * 1.05, far);
          g.lineTo(heads[heads.length - 1][0] - e * s * 1.05, far);
          g.stroke();
          g.lineCap = 'round';
        }
      }
      if (rnd() < 0.24) {
        g.globalAlpha = 0.7;
        g.lineWidth = Math.max(0.7, s * 0.22);
        g.beginPath();
        g.moveTo(x, at(x) - s * 4);
        g.lineTo(x + s * 0.3, at(x) + s * 4);
        g.stroke();
      }
      x += s * 2.2;
      if (rnd() < worn(x) * 0.06) {
        // crossed out, angrily
        g.globalAlpha = 0.8;
        g.lineWidth = s * 0.4;
        g.beginPath();
        const c = x - s * 9;
        for (let i = 0; i < 9; i++) g.lineTo(c + i * s * 1.2, at(c) + (i % 2 ? -1 : 1) * s * (3 + rnd() * 2));
        g.stroke();
      }
    }
  }
  if (t) {
    g.globalAlpha = 0.9;
    g.font = `italic 600 ${gap * 0.34}px ${FONTS.ui}`;
    g.textAlign = 'right';
    g.textBaseline = 'alphabetic';
    g.fillText(t, w * 0.97, h - gap * 0.05);
  }
};
/** The wall she has been writing on for six years. at = bottom centre, on a wall (faces +z). o: w (4), h (2.4), rows, text (a remark in the
 * corner), fg, px (90) */
export function notationWall(b, o = {}) {
  sign(b, o.text ?? 'no. da capo.', {
    at: o.at || [0, 0, 0],
    ry: o.ry,
    h: o.h || 2.4,
    w: o.w || 4,
    style: 'scratch',
    rows: o.rows,
    fg: o.fg,
    px: o.px || 90,
    gloss: 1.2,
  });
}
/** Ear on a stand: a measuring microphone that has heard nothing since it was installed. o: h (1.6), lamp (true: a small red eye) */
export function silentEar(b, o = {}) {
  const h = o.h || 1.6;
  b.at(place(o), () => {
    for (let i = 0; i < 3; i++) {
      const a = (TAU * i) / 3 + 0.4;
      strut(b, 'iron', [Math.sin(a) * 0.36, 0.012, Math.cos(a) * 0.36], [0, 0.26, 0], { w: 0.024, t: 0.024, tint: 'soot', caps: true });
      b.sphere('rubber', { at: [Math.sin(a) * 0.36, 0, Math.cos(a) * 0.36], r: 0.022, tint: 'ink', seg: 6, rings: 4 });
    }
    b.cyl('steel', { at: [0, 0.2, 0], r: 0.013, h: h - 0.2, seg: 7, caps: false });
    b.lathe('brass', { at: [0, h * 0.62, 0], profile: pairs([0.014, 0, 0.026, 0.01, 0.026, 0.05, 0.014, 0.06]), seg: 10 });
    b.at({ y: h, rx: Math.PI / 2 - 0.2 }, () => {
      b.lathe('brass', {
        at: [0, -0.1, 0],
        profile: pairs([0, 0, 0.03, 0.004, 0.034, 0.02, 0.034, 0.16, 0.05, 0.18, 0.05, 0.2, 0.044, 0.205]),
        seg: 14,
      });
      b.lathe('steel', { at: [0, 0.1, 0], profile: pairs([0.045, 0, 0.042, 0.026, 0.028, 0.046, 0, 0.054]), seg: 14 });
    });
    if (o.lamp !== false) b.glow('sphere', { at: [0, h - 0.06, 0.036], r: 0.007, tint: 0xff4a2a, power: 5, group: 'on', seg: 6, rings: 4 });
    b.wall({ size: [0.3, h, 0.3], see: true, shot: false, noBake: true });
  });
}
/** Felt slippers for visitors, in pigeonholes. Hangs on a wall. at = bottom centre. o: cols (5), rows (3), sign (true) */
export function slipperRack(b, o = {}) {
  const cols = o.cols || 5;
  const rows = o.rows || 3;
  const s = 0.27;
  const w = cols * s;
  const h = rows * 0.2;
  const d = 0.3;
  const rng = makeRng(o.seed || 4);
  b.at(place(o), () => {
    b.quad('walnut', { tint: 0x55483a, p: trios([-w / 2, 0, 0.01, w / 2, 0, 0.01, w / 2, h, 0.01, -w / 2, h, 0.01]) });
    for (let i = 0; i <= cols; i++) b.box('walnut', { at: [-w / 2 + i * s, 0, d / 2], size: [0.016, h, d], bevel: 0.004, skip: 'z-' });
    for (let j = 0; j <= rows; j++)
      b.box('walnut', { at: [0, j * 0.2 - 0.008, d / 2], size: [w + 0.02, 0.016, d + 0.004], bevel: 0.004, skip: 'z-' });
    for (let j = 0; j < rows; j++)
      for (let i = 0; i < cols; i++) {
        if (rng() < 0.22) continue;
        const tint = ['oxblood', 'bottle', 'mustard', 'slate'][Math.floor(rng() * 4)];
        for (const e of [-1, 1]) slipper(b, -w / 2 + (i + 0.5) * s + e * 0.058, j * 0.2 + 0.009, d * 0.52 + rng() * 0.03, (rng() - 0.5) * 0.2, tint);
      }
    if (o.sign !== false)
      sign(b, 'VISITORS WILL WEAR THE SLIPPERS\nVISITORS WILL LIKE THE SLIPPERS', { at: [0, h + 0.06, 0.004], h: 0.2, w: 1.1, style: 'small' });
    b.wall({ at: [0, 0, d / 2], size: [w, h, d], noNav: true, noBake: true });
  });
}
function slipper(b, x, y, z, ry, tint) {
  b.at({ x, y, z, ry }, () => {
    b.extrude('cloth', {
      rot: [-Math.PI / 2, 0, 0],
      shape: pairs([-0.034, -0.12, 0.034, -0.12, 0.044, 0.02, 0.036, 0.1, 0, 0.125, -0.036, 0.1, -0.044, 0.02])
        .map((p) => [p[0], -p[1]])
        .reverse(),
      d: 0.014,
      tint: 'soot',
      bevel: 0,
    });
    b.sphere('cloth', { at: [0, -0.012, 0.055], r: 0.042, sy: 0.9, tint, seg: 7, rings: 5 });
  });
}
/** Board of cell keys, each a small tuning fork on a hook with a brass tag. at = bottom centre, on a wall. o: cols (6), rows (3), missing (index
 * left empty) */
export function keyBoard(b, o = {}) {
  const cols = o.cols || 6;
  const rows = o.rows || 3;
  const w = cols * 0.14 + 0.1;
  const h = rows * 0.26 + 0.14;
  b.at(place(o), () => {
    b.box('walnut', { at: [0, 0, 0.012], size: [w, h, 0.024], bevel: 0.008, skip: 'z-' });
    for (let j = 0; j < rows; j++)
      for (let i = 0; i < cols; i++) {
        const k = j * cols + i;
        const x = -w / 2 + 0.05 + (i + 0.5) * 0.14;
        const y = h - 0.09 - j * 0.26;
        strut(b, 'brass', [x, y, 0.024], [x, y + 0.004, 0.05], { w: 0.008, t: 0.008, caps: true });
        sign(b, String(k + 1), { at: [x, y + 0.014, 0.0245], h: 0.035, w: 0.05, style: 'small' });
        if ((o.missing || [7]).includes?.(k + 1) || o.missing === k + 1) continue;
        for (const e of [-1, 1])
          strut(b, 'steel', [x + e * 0.014, y - 0.015, 0.042], [x + e * 0.014, y - 0.1, 0.042], { w: 0.008, t: 0.008, caps: true });
        strut(b, 'steel', [x - 0.018, y - 0.1, 0.042], [x + 0.018, y - 0.1, 0.042], { w: 0.009, t: 0.009, caps: true });
        strut(b, 'steel', [x, y - 0.1, 0.042], [x, y - 0.15, 0.042], { w: 0.008, t: 0.008, caps: true });
      }
    sign(b, o.text || 'IF YOU CAN HEAR THE KEYS\nSOMEBODY IS STEALING THEM', { at: [0, -0.16, 0.002], h: 0.13, w: Math.min(0.9, w), style: 'small' });
  });
}
/** Guard's listening desk: six round scopes with nothing on them, a gooseneck microphone, tea. Sit at local +z. o: lines (0: how alive the scopes
 * are) */
export function guardDesk(b, o = {}) {
  b.at(place(o), () => {
    const w = 1.9;
    for (const s of [-1, 1])
      b.box('enamel', { at: [s * (w / 2 - 0.24), 0.06, 0], size: [0.46, 0.66, 0.66], tint: 0x6f7468, bevel: 0.02, skip: 'y-' });
    for (const s of [-1, 1])
      for (let i = 0; i < 3; i++)
        b.box('enamel', { at: [s * (w / 2 - 0.24), 0.12 + i * 0.19, 0.33], size: [0.4, 0.17, 0.018], tint: 0x7d8274, bevel: 0.006, skip: 'z-' }).box(
          'brass',
          { at: [s * (w / 2 - 0.24), 0.2 + i * 0.19, 0.339], size: [0.1, 0.02, 0.018], bevel: 0.004, skip: 'z-' },
        );
    b.box('lino', { at: [0, 0.72, 0], size: [w + 0.06, 0.045, 0.78], tint: 0x4c5a52, bevel: 0.012 });
    // sloping panel
    b.at({ y: 0.765, z: -0.2 }, () => {
      b.extrude('enamel', {
        at: [-w / 2 + 0.03, 0, 0],
        ry: Math.PI / 2,
        shape: pairs([-0.24, 0, 0.18, 0, 0.18, 0.5, 0.1, 0.56, -0.02, 0.56]).map(([x, y]) => [x, y]),
        d: w - 0.06,
        tint: BONE,
        bevel: 0.012,
      });
      const lean = Math.atan2(0.22, 0.56);
      b.at({ z: 0.24, rx: -lean }, () => {
        for (let i = 0; i < 6; i++) {
          const x = -w / 2 + 0.22 + ((w - 0.44) * i) / 5;
          b.at({ x, y: 0.3 }, () => {
            b.lathe('brass', { rot: [Math.PI / 2, 0, 0], profile: pairs([0.125, 0, 0.125, 0.012, 0.11, 0.02, 0.1, 0.012, 0.1, 0.002]), seg: 18 });
            b.screen({ at: [0, -0.1, 0.003], size: [0.2, 0.2], kind: 0, param: o.lines ?? 0, tint: 0xffb765, power: 1.3 });
            sign(b, ['1 TO 4', '5 TO 8', '9 TO 12', 'CORRIDOR', 'HERSELF', 'TEA ROOM'][i], {
              at: [0, -0.18, 0.002],
              h: 0.045,
              w: 0.17,
              style: 'small',
            });
          });
          for (const k of [-1, 0, 1])
            b.lathe('brass', {
              at: [x + k * 0.06, 0.06, 0],
              rot: [Math.PI / 2, 0, 0],
              profile: pairs([0.016, 0, 0.016, 0.016, 0.01, 0.022, 0, 0.022]),
              seg: 8,
            });
        }
      });
    });
    b.tube('brass', { path: trios([-0.36, 0.765, 0.1, -0.36, 1.0, 0.1, -0.3, 1.12, 0.2, -0.24, 1.1, 0.3]), r: 0.008, bend: 0.1, radial: 6 });
    b.sphere('iron', { at: [-0.23, 1.06, 0.32], r: 0.034, tint: 'soot', seg: 10, rings: 7 });
    b.at([0.52, 0.765, 0.18], () => {
      b.lathe('enamel', {
        tint: 'cream',
        profile: pairs([0, 0.004, 0.036, 0, 0.04, 0.01, 0.042, 0.09, 0.037, 0.09, 0.035, 0.012, 0, 0.012]),
        seg: 14,
      });
      b.lathe('enamel', { at: [0, 0.074, 0], tint: 0x5a3118, gloss: 0.2, profile: pairs([0.037, 0, 0, 0.001]), seg: 12 });
    });
    b.light({ at: [0, 1.15, 0.3], color: LAMP, power: 1.4, range: 3, size: 0.6, noShadow: true });
    b.wall({ size: [w, 0.78, 0.76], noBake: true });
    b.wall({ at: [0, 0.78, -0.2], size: [w, 0.5, 0.36], noBake: true });
    b.wall({ at: [0, 0.1, 0], size: [w - 0.2, 0.5, 0.4], ghost: true });
  });
}
/** Bollard with a hooded slot, for the edge of a wire floor. o: h (0.62), power (1.6) */
export function pathLamp(b, o = {}) {
  const h = o.h || 0.62;
  b.at(place(o), () => {
    b.lathe('iron', { tint: 'soot', profile: pairs([0.07, 0, 0.07, 0.012, 0.03, 0.03, 0.024, 0.05, 0.024, h - 0.14]), seg: 10 });
    b.lathe('brass', { at: [0, h - 0.05, 0], profile: pairs([0.062, 0, 0.07, 0.008, 0.05, 0.05, 0, 0.066]), seg: 12 });
    b.glow('cyl', { at: [0, h - 0.13, 0], r: 0.03, h: 0.08, seg: 8, tint: LAMP, power: 5, caps: false });
    b.light({
      type: 'spot',
      at: [0, h - 0.06, 0],
      dir: [0, -1, 0],
      angle: 1.35,
      soft: 0.3,
      color: LAMP,
      power: o.power ?? 1.6,
      range: 3.4,
      size: 0.08,
      clear: 0.2,
    });
  });
}

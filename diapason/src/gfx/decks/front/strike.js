// The strike desk. One object, alone on its dais: a tuning fork taller than a person, holding a small desk between
// its tines. The operator stands on the +z side and looks through the fork at whatever is in front of the station.
import { frameOf, isModel, label, lod, mt, prop, shine } from './util.js';

const HALF = Math.PI / 2;
/** Everything is measured from the top of the dais. */
const G = { arm: 0.66, top: 2.42, slab: 1.0, w: 1.12, d: 0.52, tilt: 0.2 };

/** Three round steps. o: r (outer), rise. The top is at y = rise * 3. */
export function dais(b, o = {}) {
  const r = o.r || 2.65;
  const h = o.rise || 0.15;
  prop(b, o, () => {
    const n = lod(b, 56, 36);
    for (let i = 0; i < 3; i++) {
      const R = r - i * 0.36;
      const y = i * h;
      const inner = i < 2 ? R - 0.42 : 0;
      b.lathe('terrazzo', { tint: 'cream', profile: [[R - 0.02, y], [R - 0.02, y + h - 0.045]], seg: n });
      b.lathe('brass', { profile: [[R - 0.02, y + h - 0.045], [R + 0.008, y + h - 0.036], [R + 0.012, y + h - 0.012], [R - 0.002, y + h + 0.0015], [R - 0.05, y + h + 0.0015]], seg: n, crease: 0.9, gloss: 0.8 });
      if (i < 2) b.lathe('terrazzo', { tint: 'cream', profile: [[R - 0.05, y + h], [inner, y + h]], seg: n });
      else {
        // the top: pale stone, a black ring, and one note on one line
        b.lathe('terrazzo', { tint: 'white', profile: [[R - 0.05, y + h], [R - 0.3, y + h]], seg: n });
        b.lathe('terrazzo', { tint: 'ink', profile: [[R - 0.3, y + h], [R - 0.42, y + h]], seg: n, gloss: 0.7 });
        b.lathe('terrazzo', { tint: 'cream', profile: [[R - 0.42, y + h], [0.0, y + h]], seg: n, vseg: 0.5 });
        for (const q of [R - 0.3, R - 0.42]) b.lathe('brass', { profile: [[q + 0.012, y + h + 0.002], [q - 0.012, y + h + 0.002]], seg: n, gloss: 0.8 });
      }
      if (!isModel(b)) b._solidCyl(0, y, 0, R, h, { surf: 'stone' });
    }
  });
  return h * 3;
}

/** Lyre lever. Origin at its pivot, standing up +y, face toward +z. Turn about x to pull it: negative leans away. ~1500 triangles. */
export function strikeLever(b) {
  const H = 0.62;
  // two horns, each swelling in the middle
  for (const s of [-1, 1]) {
    const P = [];
    const n = lod(b, 18, 12);
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const y = 0.09 + t * (H - 0.09);
      const x = 0.035 + 0.135 * Math.sin(Math.PI * Math.pow(t, 0.8)) + 0.085 * Math.pow(t, 3);
      P.push([s * x, y, 0]);
    }
    // the scroll at the tip rolls outward
    const e = P[n];
    const c = lod(b, 24, 9); // finely: at the end of the game the moon is seen between these two, through a long lens
    for (let i = 1; i <= c; i++) {
      const a = (i / c) * 4.6;
      const r = 0.052 * (1 - (0.6 * i) / c);
      P.push([e[0] + s * (r - Math.cos(a) * r) + s * 0.0, e[1] + Math.sin(a) * r, 0]);
    }
    b.tube('brass', { path: P, r: 0.0175, radial: lod(b, 14, 6), bend: 0, taper: (t) => 0.75 + 0.6 * Math.sin(Math.PI * Math.min(1, t * 1.25)) * 0.8, caps: true });
  }
  b.lathe('brass', { profile: [[0.02, -0.06], [0.03, -0.02], [0.03, 0.02], [0.052, 0.05], [0.058, 0.085], [0.03, 0.115], [0, 0.12]], seg: lod(b, 12, 8), crease: 1 });
  // yoke: the ivory bar you take hold of, on brass ferrules
  const y = H * 0.83;
  b.lathe('enamel', { at: [-0.13, y, 0], rot: [0, 0, -HALF], tint: 'ivory', gloss: 0.5, profile: [[0.014, 0], [0.021, 0.03], [0.0235, 0.13], [0.021, 0.23], [0.014, 0.26]], seg: lod(b, 12, 8), crease: 1.2 });
  for (const s of [-1, 1]) b.lathe('brass', { at: [s * 0.13, y, 0], rot: [0, 0, -s * HALF], profile: [[0.017, -0.012], [0.02, 0], [0.02, 0.012], [0.012, 0.03]], seg: 9 });
  // strings, tuned to nothing
  for (let i = -2; i <= 2; i++) b.cyl('steel', { at: [i * 0.017, 0.11, 0.002], rot: [0, 0, -i * 0.04], r: 0.0014, h: y - 0.115, seg: 4, caps: false });
}
/** Key for the locks. Origin where the shank meets the lock face, handle toward +z. Turn about z. ~420 triangles. */
export function strikeKey(b, o = {}) {
  b.cyl('brass', { at: [0, 0, -0.03], rot: [HALF, 0, 0], r: 0.0075, h: 0.085, seg: 8 });
  b.lathe('brass', { at: [0, 0, 0.05], rot: [HALF, 0, 0], profile: [[0.0075, 0], [0.013, 0.005], [0.013, 0.011], [0.0075, 0.016]], seg: 9 });
  b.torus('brass', { at: [0, 0, 0.098], rot: [0, 0, 0], R: 0.028, r: 0.0065, seg: 18, tubeSeg: 7 });
  // a fob, so nobody takes it home
  b.tube('leather', { path: [[0, 0.0, 0.126], [0.004, -0.02, 0.135], [0.012, -0.095, 0.128]], r: 0.0035, radial: 5, bend: 0.015, tint: 'oxblood' });
  b.box('enamel', { at: [0.012, -0.15, 0.124], size: [0.03, 0.055, 0.005], tint: o.tint || 'oxblood', gloss: 0.6, bevel: 0.002 });
}
/** Hinged cover. Origin on the hinge; it lies toward +z when shut (the desk turns that to its right). Turn about x by -1.72 to open. */
export function strikeCover(b, o = {}) {
  const w = 0.24;
  const d = 0.25;
  const h = 0.13;
  const bar = (p, q) => b.tube('brass', { path: [p, q], r: 0.0052, radial: 5, caps: true });
  const C = [[-w / 2, 0, 0], [w / 2, 0, 0], [w / 2, 0, d], [-w / 2, 0, d]];
  const T = [[-w / 2 + 0.03, h, 0.03], [w / 2 - 0.03, h, 0.03], [w / 2 - 0.03, h, d - 0.03], [-w / 2 + 0.03, h, d - 0.03]];
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    bar(C[i], C[j]);
    bar(T[i], T[j]);
    bar(C[i], T[i]);
    if (!isModel(b) && o.glass !== false) b.quad('glass', { p: [C[j], C[i], T[i], T[j]].reverse(), nu: 1, nv: 1 });
  }
  if (!isModel(b) && o.glass !== false) b.quad('glass', { p: [T[3], T[2], T[1], T[0]], nu: 1, nv: 1 });
  for (const s of [-1, 1]) b.cyl('brass', { at: [s * w * 0.32 - 0.02, 0, -0.004], rot: [0, 0, -HALF], r: 0.0095, h: 0.04, seg: 7 });
  b.sphere('brass', { at: [0, 0.012, d + 0.006], r: 0.011, seg: 8, rings: 5 });
}
/** The one stop. Origin at the board, pulls along +z. ~260 triangles. */
export function strikeKnob(b, o = {}) {
  const l = o.out ?? 0.03;
  b.lathe('brass', { rot: [HALF, 0, 0], profile: [[0.0125, 0], [0.0125, l], [0.03, l + 0.008], [0.043, l + 0.02], [0.044, l + 0.034], [0.037, l + 0.04]], seg: lod(b, 18, 12), crease: 0.8 });
  b.lathe('enamel', { at: [0, 0, l + 0.039], rot: [HALF, 0, 0], tint: 'ivory', gloss: 0.5, profile: [[0.037, 0], [0.03, 0.006], [0, 0.009]], seg: lod(b, 18, 12), crease: 1.2 });
}

/**
 * The whole desk. o: at, ry, dais (default true), live (leave lever, keys, cover and knob out), slot (cards already in, 0..6).
 * Returns frames: keys[2], cover, knob, lever, yoke, door, rack { slots[6], lamps[6] }, slot, lamps[6], stand. ~11000 triangles with
 * the dais. The parts that move are put on a live desk by placeDesk() in src/modes/strike.js.
 */
export function strikeDesk(b, o = {}) {
  const F = {};
  const hi = lod(b, 1, 0);
  prop(b, o, () => {
    const y0 = o.dais === false ? 0 : dais(b, {});
    b.at({ y: y0 }, () => {
      // foot and stem
      b.lathe('brass', { profile: [[0.46, 0], [0.45, 0.022], [0.36, 0.04], [0.17, 0.075], [0.1, 0.13], [0.078, 0.22], [0.075, 0.34], [0.1, 0.37], [0.1, 0.4], [0.075, 0.43]], seg: hi ? 24 : 14, crease: 0.7, gloss: 0.8 });
      // the fork: one flat bar bent into a U and left to stand
      const P = [];
      const bend = 0.3;
      const y = 0.52;
      P.push([G.arm, G.top, 0]);
      for (let i = 0; i <= 5; i++) P.push([G.arm, G.top - 0.02 - ((G.top - 0.02 - (y + bend)) * i) / 5, 0]);
      const m = hi ? 8 : 5;
      for (let i = 1; i <= m; i++) {
        const a = (i / m) * HALF;
        P.push([G.arm - bend + Math.cos(a) * bend, y + bend - Math.sin(a) * bend, 0]);
      }
      const all = [...P, ...[...P].reverse().map(([x, q, z]) => [-x, q, z])];
      fork(b, all, 0.062, 0.05);
      b.lathe('brass', { at: [0, 0.42, 0], profile: [[0.075, 0], [0.08, 0.05], [0.13, 0.075], [0.09, 0.1]], seg: hi ? 16 : 10, gloss: 0.8 });
      for (const s of [-1, 1]) {
        // collars where the desk is held, and little caps on the tines
        b.box('brass', { at: [s * G.arm, G.slab - 0.075, 0], size: [0.135, 0.14, 0.17], bevel: 0.016, gloss: 0.8 });
        b.cyl('brass', { at: [s * (G.arm + 0.05), G.slab - 0.005, 0], rot: [0, 0, -s * HALF], r: 0.036, h: 0.045, seg: 12, bevel: 0.012 });
        b.cyl('brass', { at: [s * (G.arm - 0.12), G.slab - 0.005, 0], rot: [0, 0, -s * HALF], r: 0.028, h: 0.08, seg: 10 });
      }
      b.at({ y: G.slab, rx: G.tilt }, () => slab(b, o, F));
      cupboard(b, o, F);
      F.stand = frameOf(b, [0, 0, 1.0]);
      if (!isModel(b)) {
        b.wall({ at: [0, 0, 0], size: [G.arm * 2 + 0.46, 1.16, 0.5], noNav: true });
        b.wall({ at: [0, 1.16, 0], size: [G.arm * 2 + 0.1, G.top - 1.16, 0.14], noNav: true, see: true, shot: false });
      }
    });
  });
  return F;
}

/** Rounded flat bar along a planar path in xy, polished. */
function fork(b, P, hw, hd) {
  const k = 0.014;
  const sec = [[-hw + k, -hd], [hw - k, -hd], [hw, -hd + k], [hw, hd - k], [hw - k, hd], [-hw + k, hd], [-hw, hd - k], [-hw, -hd + k]];
  const N = P.map((_, i) => {
    const a = P[Math.max(0, i - 1)];
    const c = P[Math.min(P.length - 1, i + 1)];
    const dx = c[0] - a[0];
    const dy = c[1] - a[1];
    const l = Math.hypot(dx, dy) || 1;
    return [-dy / l, dx / l];
  });
  const pos = [];
  const nor = [];
  const uv = [];
  const idx = [];
  let run = 0;
  const S = sec.length;
  for (let s = 0; s < S; s++) {
    const p = sec[s];
    const q = sec[(s + 1) % S];
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
    // section normal, outward for this winding
    const n = [(q[1] - p[1]) / l, -(q[0] - p[0]) / l];
    const base = pos.length / 3;
    let v = 0;
    for (let i = 0; i < P.length; i++) {
      if (i) v += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]);
      for (const c of [p, q]) {
        pos.push(P[i][0] + N[i][0] * c[0], P[i][1] + N[i][1] * c[0], c[1]);
        nor.push(N[i][0] * n[0], N[i][1] * n[0], n[1]);
        uv.push(run + (c === q ? l : 0), v);
      }
    }
    for (let i = 0; i < P.length - 1; i++) {
      const a = base + i * 2;
      idx.push(a, a + 1, a + 3, a, a + 3, a + 2);
    }
    run += l;
  }
  // flat ends, a touch inside
  for (const e of [0, P.length - 1]) {
    const base = pos.length / 3;
    const up = P[e][1] - P[e ? e - 1 : 1][1] > 0 ? 1 : -1;
    for (const c of sec) {
      pos.push(P[e][0] + N[e][0] * c[0], P[e][1], c[1]);
      nor.push(0, up, 0);
      uv.push(c[0], c[1]);
    }
    for (let i = 1; i < S - 1; i++) idx.push(...(e ? [base, base + i, base + i + 1] : [base, base + i + 1, base + i]));
  }
  b.mesh('brass', { pos, nor, uv, idx, gloss: 0.72 });
}

const hiOf = (b) => lod(b, 1, 0);

/** Little brass door under the board. Origin on the hinge at its left edge, face toward +z. Turn about y by -1.9 to open. */
export function strikeDoor(b) {
  b.box('brass', { at: [0.1625, -0.099, 0], size: [0.325, 0.198, 0.009], bevel: 0.003, gloss: 1.25 });
  for (const [x, y, w, h] of [[0.1625, 0.078, 0.29, 0.006], [0.1625, -0.084, 0.29, 0.006], [0.0185, -0.084, 0.006, 0.168], [0.3065, -0.084, 0.006, 0.168]])
    b.box('brass', { at: [x, y, 0.0045], size: [w, h, 0.004], bevel: 0.0015, gloss: 0.9 });
  for (const y of [-0.075, 0.045]) b.cyl('brass', { at: [0, y, 0.004], r: 0.0062, h: 0.03, seg: 8, bevel: 0.002 });
  b.cyl('brass', { at: [0.282, 0, 0.0045], rot: [HALF, 0, 0], r: 0.011, h: 0.006, seg: 12, bevel: 0.002 });
  b.torus('brass', { at: [0.282, -0.016, 0.0125], rot: [HALF, 0, 0], R: 0.0145, r: 0.0026, seg: 16, tubeSeg: 6 });
  label(b, 'NOT IN USE', { at: [0.13, 0.012, 0.0068], h: 0.03, w: 0.13, bg: '#f3ead6', fg: '#17130f', px: 60 });
}

/** The cupboard that hangs under the board: a walnut case, six slits for punched cards, and a door over them. */
function cupboard(b, o, F) {
  b.at({ x: 0.225, ry: -HALF }, () => b.extrude('walnut', { shape: [[-0.12, 0.6], [0.2, 0.6], [0.2, 0.868], [-0.12, 0.934]], d: 0.45, bevel: 0.006, crease: 0.5 }));
  b.box('brass', { at: [0, 0.592, 0.04], size: [0.462, 0.012, 0.33], bevel: 0.004, gloss: 0.8 });
  b.at({ y: 0.734, z: 0.2 }, () => {
    b.box('walnut', { at: [0, -0.1, 0], size: [0.325, 0.2, 0.004], tint: 'soot', bevel: 0, skip: 'z-' });
    for (const [x, y, w, h] of [[0, 0.1005, 0.356, 0.014], [0, -0.1145, 0.356, 0.014], [-0.171, -0.1005, 0.014, 0.201], [0.171, -0.1005, 0.014, 0.201]])
      b.box('brass', { at: [x, y, 0.004], size: [w, h, 0.016], bevel: 0.004, gloss: 0.8 });
    F.rack = { slots: [], lamps: [], ...frameOf(b, [0, 0, 0.004]) };
    for (let i = 0; i < 6; i++) {
      const y = 0.0725 - i * 0.029;
      b.box('brass', { at: [-0.012, y - 0.0085, 0.002], size: [0.17, 0.017, 0.005], bevel: 0.002, gloss: 0.8 });
      b.box('iron', { at: [-0.012, y - 0.0026, 0.0045], size: [0.14, 0.0052, 0.003], tint: 'ink', bevel: 0 });
      label(b, String(i + 1), { at: [-0.123, y, 0.0045], h: 0.018, w: 0.018, bg: '#f3ead6', fg: '#17130f', px: 40 });
      F.rack.slots.push(frameOf(b, [-0.012, y, 0.006]));
      F.rack.lamps.push(frameOf(b, [0.107, y, 0.004]));
    }
    b.at({ x: -0.1625, z: 0.0165 }, () => {
      F.door = frameOf(b, [0, 0, 0], { open: -1.9 });
      if (!o.live) strikeDoor(b);
    });
  });
}

/** The little desk between the tines, in its own tilted frame: y up out of the board, +z toward the operator. */
function slab(b, o, F) {
  const { w, d } = G;
  const live = o.live;
  // a shallow case with a bowed front edge
  const shape = [];
  const n = 10;
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    shape.push([-w / 2 + w * t, -d / 2 - 0.06 * Math.sin(Math.PI * t)]);
  }
  shape.push([w / 2, d / 2 - 0.03], [w / 2 - 0.03, d / 2], [-w / 2 + 0.03, d / 2], [-w / 2, d / 2 - 0.03]);
  b.at({ y: -0.075, rx: -HALF }, () => b.extrude('burl', { shape, d: 0.075, bevel: 0.012, crease: 0.6, gloss: 0.7 }));
  b.at({ y: -0.088, rx: -HALF }, () => b.extrude('brass', { shape: shape.map(([x, z]) => [x * 1.014, z * 1.03]), d: 0.02, bevel: 0.006, crease: 0.6, gloss: 0.8 }));
  b.box('leather', { at: [0, 0.0, 0.0], size: [w - 0.13, 0.004, d - 0.09], tint: 'bottle', bevel: 0.002, skip: 'y-' });
  b.at({ y: 0.004 }, () => {
    for (const [x, z, sx, sz] of [[0, -(d - 0.12) / 2, w - 0.16, 0.004], [0, (d - 0.12) / 2, w - 0.16, 0.004], [-(w - 0.16) / 2, 0, 0.004, d - 0.12], [(w - 0.16) / 2, 0, 0.004, d - 0.12]])
      b.box('brass', { at: [x, 0, z], size: [sx, 0.0012, sz], bevel: 0, skip: 'y-' });
  });
  // two locks, further apart than one person can reach
  F.keys = [];
  for (const s of [-1, 1])
    b.at({ x: s * 0.79, y: 0.004, z: 0.03 }, () => {
      // each on a ledge of its own, outside the tine
      b.box('burl', { at: [0, -0.058, 0], size: [0.165, 0.055, 0.27], bevel: 0.01, gloss: 0.7 });
      b.box('brass', { at: [0, -0.07, 0], size: [0.176, 0.015, 0.281], bevel: 0.005, gloss: 0.8 });
      b.box('leather', { at: [0, -0.004, 0], size: [0.147, 0.004, 0.252], tint: 'bottle', bevel: 0.002, skip: 'y-' });
      b.lathe('brass', { profile: [[0.066, 0], [0.066, 0.006], [0.058, 0.014], [0.03, 0.016], [0.024, 0.026], [0.014, 0.027], [0.012, 0.018]], seg: 18, crease: 0.7, gloss: 0.8 });
      b.box('iron', { at: [0, 0.0185, 0], size: [0.006, 0.0016, 0.017], tint: 'ink', bevel: 0 });
      label(b, 'HELD', { at: [-0.0, 0.0, 0.105], rot: [-HALF, 0, 0], h: 0.022, w: 0.07, bg: '#c79a45', fg: '#1b1d1c', px: 60 });
      label(b, 'FREE', { at: [0.0, 0.0, -0.078], rot: [-HALF, 0, 0], h: 0.022, w: 0.07, bg: '#c79a45', fg: '#1b1d1c', px: 60 });
      b.at({ y: 0.02, rx: -HALF }, () => {
        F.keys.push(frameOf(b, [0, 0, 0], { side: s < 0 ? 'left' : 'right' }));
        if (!live) b.at({ rz: s < 0 ? 0.0 : 0.0 }, () => strikeKey(b, { tint: s < 0 ? 'oxblood' : 'bottle' }));
      });
    });
  // a raised brass block with the one stop in it, and the cover over that
  b.at({ z: -0.02, y: 0.004 }, () => {
    b.box('brass', { at: [0, 0, 0.02], size: [0.27, 0.012, 0.29], bevel: 0.004, skip: 'y-', gloss: 0.8 });
    b.box('walnut', { at: [0, 0.012, 0.02], size: [0.2, 0.02, 0.21], bevel: 0.007, skip: 'y-' });
    b.at({ y: 0.032, z: 0.03, rx: -HALF }, () => {
      b.lathe('brass', { rot: [HALF, 0, 0], profile: [[0.06, 0], [0.058, 0.007], [0.03, 0.011]], seg: 18, gloss: 0.8 });
      F.knob = frameOf(b, [0, 0, 0.008], { travel: 0.06 });
      if (!live) b.at({ z: 0.008 }, () => strikeKnob(b));
    });
    // hinged at the left, so that it stands clear of the lyre when it is open
    b.at({ x: -0.125, y: 0.017, z: 0.02, ry: HALF }, () => {
      F.cover = frameOf(b, [0, 0, 0], { open: -1.72 });
      if (!live) strikeCover(b);
    });
  });
  // Accounts puts one on everything
  b.box('brass', { at: [0, -0.06, 0.3165], size: [0.4, 0.042, 0.012], bevel: 0.003, gloss: 0.8 });
  label(b, 'PLEASE LEAVE THIS DESK AS YOU FOUND IT', { at: [0, -0.039, 0.3235], h: 0.03, w: 0.385, bg: '#c79a45', fg: '#1b1d1c', px: 80 });
  label(b, 'DRAW ONCE', { at: [0, 0.003, 0.196], rot: [-HALF, 0, 0], h: 0.03, w: 0.2, bg: '#c79a45', fg: '#1b1d1c', px: 90 });
  // the slot nobody can explain, with six small lamps that have never been lit
  F.lamps = [];
  b.at({ y: 0.004, z: -0.205 }, () => {
    b.box('brass', { at: [0.27, 0, 0], size: [0.3, 0.007, 0.05], bevel: 0.003, skip: 'y-', gloss: 0.8 });
    b.box('iron', { at: [0.27, 0.0055, -0.006], size: [0.23, 0.0025, 0.009], tint: 'ink', bevel: 0 });
    F.slot = frameOf(b, [0.27, 0.01, -0.006], { w: 0.23 });
    for (let i = 0; i < 6; i++) {
      const x = 0.27 + (i - 2.5) * 0.036;
      F.lamps.push(frameOf(b, [x, 0.008, 0.013]));
      const on = i < (o.slot || 0);
      const s = { at: [x, 0.0065, 0.013], r: 0.0055, sy: 0.7, seg: 7, rings: 4 };
      if (on) shine(b, 'sphere', { ...s, tint: 0x9ff0cc, power: 3 });
      else if (!live) b.sphere(mt(b, 'enamel'), { ...s, tint: 0x9aa8a0, gloss: 0.3 });
    }
  });
  // the yoke: a horseshoe the lyre's foot lands in when it is pulled right down
  b.at({ y: 0.004, z: -0.182 }, () => {
    const Y = [];
    for (let i = 0; i <= 14; i++) {
      const a = -0.55 + (i / 14) * (Math.PI + 1.1);
      Y.push([Math.cos(a) * 0.0385, 0.022, Math.sin(a) * 0.0385]);
    }
    b.tube('brass', { path: Y, r: 0.009, radial: hiOf(b) ? 9 : 6, bend: 0, caps: true, gloss: 0.8 });
    b.tube('brass', { path: Y.map(([x, , z]) => [x, 0.006, z]), r: 0.0085, radial: hiOf(b) ? 8 : 5, bend: 0, caps: true, gloss: 0.8 });
    b.cyl('leather', { at: [0, 0, 0], r: 0.031, h: 0.003, tint: 'oxblood', seg: 14, bevel: 0.001, caps: 'top' });
    F.yoke = frameOf(b, [0, 0.003, 0], { r: 0.0295 });
  });
  label(b, 'NOTHING TO BE\nPLACED IN THE YOKE', { at: [-0.2, 0.004, -0.182], rot: [-HALF, 0, 0], h: 0.046, w: 0.19, bg: '#f3ead6', fg: '#17130f', px: 60 });
  // lever: a quadrant plate at the back of the board, and the lyre
  b.at({ y: 0.006, z: -d / 2 + 0.005 }, () => {
    b.box('brass', { at: [0, -0.02, 0], size: [0.17, 0.03, 0.09], bevel: 0.008, gloss: 0.8 });
    b.cyl('brass', { at: [-0.07, 0.03, 0], rot: [0, 0, -HALF], r: 0.018, h: 0.14, seg: 10 });
    b.at({ y: 0.03, rx: -G.tilt }, () => {
      F.lever = frameOf(b, [0, 0, 0], { rest: -0.12, pull: 0.75 });
      if (!live) b.at({ rx: -0.12 }, () => strikeLever(b));
    });
  });
  // somebody's gloves
  if (!isModel(b)) gloves(b, { at: [-0.42, 0.005, -0.02], ry: 0.5 });
}
/** A folded pair of white cotton gloves. */
export function gloves(b, o) {
  prop(b, o, () => {
    for (const k of [0, 1])
      b.at({ x: k * 0.018, y: k * 0.011, z: k * 0.012, ry: k * 0.3 }, () => {
        b.box('cloth', { size: [0.075, 0.012, 0.085], tint: 'white', bevel: 0.005 });
        for (let i = 0; i < 4; i++) b.box('cloth', { at: [-0.028 + i * 0.0185, 0.001, -0.07 - (i === 1 || i === 2 ? 0.008 : 0)], size: [0.0165, 0.01, 0.075], tint: 'white', bevel: 0.0045 });
        b.box('cloth', { at: [0.046, 0.001, -0.014], ry: -0.7, size: [0.018, 0.01, 0.055], tint: 'white', bevel: 0.0045 });
      });
  });
}

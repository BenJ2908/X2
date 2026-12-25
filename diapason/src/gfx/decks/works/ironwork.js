// Structure for the working decks: columns, girders, guard rails, galleries, stairs, ladders.
// Long things take their two ends (p, q); standing things take { at, ry }. All of it is static.
import { TAU } from '../../../core/util.js';
import { ball, section, strut, post, ibeam, iShape, rivets, spaced, pairs, trios, rect } from './common.js';

export const place = (o) => ({ x: o.at?.[0] || 0, y: o.at?.[1] || 0, z: o.at?.[2] || 0, ry: o.ry || 0 });
/** Run fn with local x pointing from p to q (level); fn gets the length. */
export function along(b, p, q, fn) {
  b.at({ x: p[0], y: p[1], z: p[2], ry: Math.atan2(-(q[2] - p[2]), q[0] - p[0]) }, () => fn(Math.hypot(q[0] - p[0], q[2] - p[2])));
}

// ---- columns ----------------------------------------------------------------------------------------------
/** Laced column: two channels tied by diagonal bars, on a cast foot. For halls; you can see through it.
 *  o: at, ry, h, w (0.56), d (0.42), tint, foot, back (true: laced on both sides), rivetTo (4: rivets below this height), pitch */
export function lacedColumn(b, o) {
  const w = o.w || 0.56;
  const d = o.d || 0.42;
  const tint = o.tint || 'oxide';
  const y0 = o.foot === false ? 0 : 0.5;
  const h = o.h;
  b.at(place(o), () => {
    if (y0) castFoot(b, w, d, o.footTint);
    const t = 0.035;
    const f = Math.min(0.15, w * 0.3);
    const c = pairs([
      w / 2 - f,
      -d / 2,
      w / 2,
      -d / 2,
      w / 2,
      d / 2,
      w / 2 - f,
      d / 2,
      w / 2 - f,
      d / 2 - t,
      w / 2 - t,
      d / 2 - t,
      w / 2 - t,
      -d / 2 + t,
      w / 2 - f,
      -d / 2 + t,
    ]);
    // above six metres nobody counts the bars
    const near = Math.min(h, h > 9 ? 6 : h);
    for (const [from, to, seg] of [
      [y0, near],
      [near, h, 3.2],
    ])
      // prettier-ignore
      if (to - from > 0.01) {
        section(b, 'enamel', [0, from, 0], [0, to, 0], c, { tint, seg });
        section(b, 'enamel', [0, from, 0], [0, to, 0], c.map((k) => [-k[0], k[1]]).reverse(), { tint, seg });
      }
    const pitch = o.pitch || w * 1.25;
    const ys = [y0 + 0.2];
    const low = Math.max(2, Math.round((near - y0 - 0.4) / pitch));
    for (let i = 1; i <= low; i++) ys.push(y0 + 0.2 + ((near - y0 - (near < h ? 0.2 : 0.4)) * i) / low);
    const high = near < h ? Math.max(1, Math.round((h - near - 0.2) / (pitch * 2.1))) : 0;
    for (let i = 1; i <= high; i++) ys.push(near + ((h - near - 0.2) * i) / high);
    const n = ys.length - 1;
    const x = w / 2 - f * 0.5;
    const pts = [];
    for (const s of o.back === false ? [1] : [1, -1])
      for (let i = 0; i < n; i++) {
        const a = ys[i];
        const e = ys[i + 1];
        const k = (i % 2 ? -1 : 1) * s;
        strut(b, 'enamel', [-k * x, a, s * (d / 2 + 0.008)], [k * x, e, s * (d / 2 + 0.008)], { w: 0.085, t: 0.016, up: [0, 0, s], tint });
        if (a < (o.rivetTo ?? 4)) pts.push([[-k * x, a + 0.02, s * (d / 2 + 0.016)], s]);
      }
    for (const s of [1, -1])
      rivets(b, pts.filter((p) => p[1] === s).map((p) => p[0]), [0, 0, s], { r: 0.028, tint }); // prettier-ignore
    if (o.solid !== false) b.wall({ size: [w, h, d], at: [0, 0, 0] });
  });
}
/** Plated column: wide riveted plates front and back. The one to put against a wall (back:false).
 *  o: at, ry, h, w (0.5), d (0.4), tint, foot, back, pitch (0.3 rivets), rivetTo (5) */
export function platedColumn(b, o) {
  const w = o.w || 0.5;
  const d = o.d || 0.4;
  const tint = o.tint || 'oxide';
  const h = o.h;
  const y0 = o.foot === false ? 0 : 0.42;
  b.at(place(o), () => {
    if (y0) castFoot(b, w, d, o.footTint);
    const back = o.back !== false;
    const s0 = iShape(d, w, 0.04, w * 0.42);
    const near = h > 9 ? 6 : h;
    for (const [from, to, seg] of [
      [y0, near],
      [near, h, 3.4],
    ])
      if (to - from > 0.01) section(b, 'enamel', [0, from, 0], [0, to, 0], s0, { tint, seg, skip: back ? [] : [0, 1, 11] });
    // angles that tie plate to web: a second, narrower step gives the edge its double line
    for (const s of back ? [1, -1] : [1]) {
      section(b, 'enamel', [0, y0, s * (d / 2 + 0.012)], [0, h, s * (d / 2 + 0.012)], rect(w * 0.56, 0.026), {
        tint,
        seg: h > 9 ? 2.4 : undefined,
        skip: s > 0 ? [0] : [2],
      });
      const pts = [];
      const up = [];
      for (const x of [-w / 2 + 0.05, w / 2 - 0.05]) {
        const lim = Math.min(h - 0.2, o.rivetTo ?? 5);
        pts.push(...spaced([x, y0 + 0.14, s * (d / 2)], [x, lim, s * (d / 2)], o.pitch || 0.3));
        if (lim < h - 1) up.push(...spaced([x, lim + 0.8, s * (d / 2)], [x, h - 0.3, s * (d / 2)], 2));
      }
      rivets(b, pts, [0, 0, s], { tint });
      if (up.length) rivets(b, up, [0, 0, s], { tint, sides: 4 });
    }
    if (o.solid !== false) b.wall({ size: [w, h, d] });
  });
}
function castFoot(b, w, d, tint = 'ink') {
  b.box('iron', { size: [w + 0.34, 0.14, d + 0.34], tint, bevel: 0.03, skip: 'y-' });
  b.box('iron', { at: [0, 0.14, 0], size: [w + 0.14, 0.36, d + 0.14], tint, bevel: 0.05, skip: 'y-' });
  const x = w / 2 + 0.11;
  const z = d / 2 + 0.11;
  if (b.detail) rivets(b, trios([-x, 0.14, z, x, 0.14, z, -x, 0.14, -z, x, 0.14, -z]), [0, 1, 0], { mat: 'steel', r: 0.035, h: 0.04 });
}

// ---- girders ------------------------------------------------------------------------------------------------
/** Lattice girder between two points on its underside. o: h (1.4), w (0.34), tint, pitch (= h), rivet (detail near the eye), seg (length of a chord
 * piece), solid (true) */
export function girder(b, p, q, o = {}) {
  const h = o.h || 1.4;
  const w = o.w || 0.34;
  const tint = o.tint || 'oxide';
  along(b, p, q, (L) => {
    const k = w * 0.28;
    const e = Math.min(0.16, h * 0.16);
    const top = pairs([-w / 2, -0.03, -k, -0.03, -k, -e, k, -e, k, -0.03, w / 2, -0.03, w / 2, 0, -w / 2, 0]);
    const bot = pairs([-w / 2, 0, w / 2, 0, w / 2, 0.03, k, 0.03, k, e, -k, e, -k, 0.03, -w / 2, 0.03]);
    const caps = o.caps ? true : undefined;
    section(b, 'enamel', [0, h, 0], [L, h, 0], top, { tint, caps, seg: o.seg });
    section(b, 'enamel', [0, 0, 0], [L, 0, 0], bot, { tint, caps, seg: o.seg });
    const n = Math.max(1, Math.round(L / (o.pitch || h)));
    const y0 = e * 0.55;
    const y1 = h - e * 0.55;
    const bw = Math.max(0.05, h * 0.055);
    for (const s of [1, -1]) {
      const z = s * (k + 0.008);
      const pts = [];
      for (let i = 0; i < n; i++) {
        const a = (L * i) / n;
        const c = (L * (i + 1)) / n;
        const m = { w: bw, t: 0.016, up: [0, 0, s], tint };
        strut(b, 'enamel', [a, y0, z], [c, y1, z], m);
        if (o.single !== true) strut(b, 'enamel', [a, y1, z + s * 0.017], [c, y0, z + s * 0.017], m);
        if (i) strut(b, 'enamel', [a, y0, z + s * 0.004], [a, y1, z + s * 0.004], { ...m, w: bw * 1.3, t: 0.02 });
        if (o.rivet) for (const y of [y0, y1]) pts.push([a + 0.03, y, z + s * 0.026], [c - 0.03, y, z + s * 0.026]);
      }
      if (o.rivet) rivets(b, pts, [0, 0, s], { r: 0.022, tint });
    }
    if (o.solid !== false) b.wall({ at: [L / 2, 0, 0], size: [L, h, w], see: true, noNav: true, shot: false });
  });
}
/** Portal frame joint: triangular knee between a post and a beam. at = inside corner, reach along local +x and -y. */
export function knee(b, o) {
  const r = o.r || 1;
  const t = o.t || 0.05;
  b.at(place(o), () => {
    b.extrude('enamel', {
      at: [0, 0, -t / 2],
      shape: pairs([0, 0, 0, -r, r * 0.12, -r, r * 0.46, -r * 0.46, r, -r * 0.12, r, 0]),
      d: t,
      tint: o.tint || 'oxide',
      bevel: 0.008,
    });
    if (o.rivet !== false)
      for (const s of [1, -1])
        rivets(
          b,
          [
            ...spaced([0.08, -0.12, (s * t) / 2], [0.08, -r + 0.1, (s * t) / 2], 0.2),
            ...spaced([0.28, -0.08, (s * t) / 2], [r - 0.08, -0.08, (s * t) / 2], 0.2),
          ],
          [0, 0, s],
          { tint: o.tint || 'oxide' },
        );
  });
}
/** Cast bracket under a gallery. at = where its top meets the wall; reaches out along +z. o: reach (1.6), drop (1.3), tint */
export function bracket(b, o) {
  const r = o.reach || 1.6;
  const d = o.drop || r * 0.8;
  const tint = o.tint || 'oxide';
  b.at(place(o), () => {
    post(b, 'enamel', [0, -0.06, 0], [0, -0.06, r], { w: 0.1, t: 0.1, tint });
    post(b, 'enamel', [0, 0, 0.05], [0, -d, 0.05], { w: 0.1, t: 0.08, tint });
    post(b, 'enamel', [0, -d + 0.05, 0.07], [0, -0.1, r - 0.1], { w: 0.08, t: 0.1, tint, up: [0, 1, 0] });
    if (b.detail && o.ring !== false) {
      const R = Math.min(r, d) * 0.19;
      b.torus('enamel', { at: [0, -d * 0.31, r * 0.3], rot: [0, 0, Math.PI / 2], R, r: 0.024, tint, seg: 12, tubeSeg: 5 });
    }
  });
}

// ---- guard rails ----------------------------------------------------------------------------------------------
/** Guard rail through [[x, z], …] at height y. The one that looks made for the place.
 *  o: infill 'cross' | 'lines' | 'hoops' | 'mesh' | 'none', tint, top (material of the hand rail), topTint, h (1.08), pitch (1.7), balls, loop,
 *  solid */
export function guard(b, pts, y, o = {}) {
  const h = o.h || 1.08;
  const tint = o.tint || 'oxide';
  const infill = o.infill || 'cross';
  const top = o.top || 'brass';
  const n = pts.length - (o.loop ? 0 : 1);
  for (let i = 0; i < n; i++) {
    const p = pts[i];
    const q = pts[(i + 1) % pts.length];
    along(b, [p[0], y, p[1]], [q[0], y, q[1]], (L) => {
      if (L < 0.05) return;
      const m = Math.max(1, Math.round(L / (o.pitch || 1.7)));
      const s = L / m;
      const last = o.loop || i < n - 1 ? m - 1 : m;
      for (let k = 0; k <= last; k++) {
        post(b, 'enamel', [k * s, 0, 0], [k * s, h - 0.015, 0], { w: 0.05, t: 0.036, tint });
        strut(b, 'iron', [k * s, 0.012, -0.075], [k * s, 0.012, 0.075], { w: 0.12, t: 0.024, up: [0, 1, 0], tint: 'soot', caps: true, skip: [0] });
        if (o.balls !== false && b.detail) ball(b, 'brass', [k * s, h, 0], 0.043);
      }
      b.tube(top === 'brass' ? 'brass' : top, {
        path: trios([0, h, 0, L, h, 0]),
        r: 0.028,
        tint: top === 'brass' ? null : o.topTint || tint,
        radial: 6,
      });
      strut(b, 'steel', [0, 0.06, 0], [L, 0.06, 0], { w: 0.12, t: 0.012, up: [0, 0, 1], seg: 1.6 });
      const lo = 0.17;
      const hi = h - 0.14;
      if (infill !== 'none') {
        strut(b, 'enamel', [0, lo, 0], [L, lo, 0], { w: 0.032, t: 0.03, tint, seg: 1.7 });
        strut(b, 'enamel', [0, hi, 0], [L, hi, 0], { w: 0.032, t: 0.03, tint, seg: 1.7 });
      }
      for (let k = 0; k < m; k++) {
        const a = k * s;
        const c = a + s;
        if (infill === 'cross') {
          strut(b, 'enamel', [a, lo, 0.006], [c, hi, 0.006], { w: 0.034, t: 0.01, up: [0, 0, 1], tint, skip: [1, 3] });
          strut(b, 'enamel', [a, hi, -0.006], [c, lo, -0.006], { w: 0.034, t: 0.01, up: [0, 0, 1], tint, skip: [1, 3] });
          if (b.detail) for (const e of [-1, 1]) rivets(b, [[(a + c) / 2, (lo + hi) / 2, e * 0.012]], [0, 0, e], { mat: 'brass', r: 0.05, h: 0.014 });
        } else if (infill === 'lines') {
          for (const f of [0.35, 0.68]) strut(b, 'enamel', [a, lo + (hi - lo) * f, 0], [c, lo + (hi - lo) * f, 0], { w: 0.018, t: 0.018, tint });
        } else if (infill === 'hoops') {
          const g = Math.max(1, Math.round(s / 0.42));
          const r = Math.min(s / g / 2, (hi - lo) / 2) - 0.012;
          for (let e = 0; e < g; e++)
            b.lathe('enamel', {
              at: [a + (s * (e + 0.5)) / g, (lo + hi) / 2, 0],
              rot: [Math.PI / 2, 0, 0],
              tint,
              profile: pairs([r - 0.02, -0.007, r, -0.007, r, 0.007, r - 0.02, 0.007]),
              seg: b.detail ? 14 : 9,
              crease: 0.2,
            });
        } else if (infill === 'mesh') b.quad('mesh', { p: trios([a, lo, 0, c, lo, 0, c, hi, 0, a, hi, 0]), nu: 1, nv: 1 });
      }
      if (o.solid !== false) b.wall({ at: [L / 2, 0, 0], size: [L, h, 0.08], see: true, noNav: true, shot: false });
    });
  }
}

/** What is left of [a, c] once the gaps [[from, to], …] are taken out. */
export function runsOf(a, c, gaps = []) {
  const out = [];
  let x = a;
  for (const g of [...(gaps || [])].sort((p, q) => p[0] - q[0])) {
    if (g[0] - x > 0.15) out.push([x, g[0]]);
    x = Math.max(x, g[1]);
  }
  if (c - x > 0.15) out.push([x, c]);
  return out;
}

// ---- galleries and bridges ----------------------------------------------------------------------------------------
/** Iron gallery along a wall. p to q is its wall edge; the top of the deck is at p[1].
 *  side says where the deck lies: [x, z] = toward that point (easiest: any point in the middle of the room), 1 = on your right as you walk
 *  from p to q, -1 = on your left. o: w (2.2), side (1), gaps [[from, to], …] openings in the rail in metres from p, brackets (one every 3.4 m, 0
 *  for none), drop (bracket depth),
 *     rail ('cross' …, false), wallRail (true, or [[from, to], …] gaps: a rail on the wall edge too), ends 'both' | 'p' | 'q' (rails across the
 *     ends), floor ('grate'), tint, guard (options) */
export function gallery(b, p, q, o = {}) {
  const w = o.w || 2.2;
  let s = o.side || 1;
  if (Array.isArray(s)) s = (q[0] - p[0]) * (s[1] - p[2]) - (q[2] - p[2]) * (s[0] - p[0]) > 0 ? 1 : -1;
  const tint = o.tint || 'oxide';
  const step = o.brackets ?? 3.4;
  along(b, p, q, (L) => {
    const z = (v) => s * v;
    const zs = s > 0 ? [0, w] : [-w, 0];
    b.quad(o.floor || 'grate', { p: trios([0, 0, zs[1], L, 0, zs[1], L, 0, zs[0], 0, 0, zs[0]]), seg: 1.2 });
    // edge channel, wall angle, joists
    ibeam(b, [0, -0.16, z(w - 0.06)], [L, -0.16, z(w - 0.06)], { d: 0.3, w: 0.13, tint });
    strut(b, 'enamel', [0, -0.08, z(0.03)], [L, -0.08, z(0.03)], { w: 0.05, t: 0.14, tint, seg: 1.6 });
    const n = Math.max(1, Math.round(L / 1.5));
    for (let i = 0; i <= n; i++) {
      const x = Math.min(L - 0.05, Math.max(0.05, (L * i) / n));
      strut(b, 'iron', [x, -0.075, z(0.04)], [x, -0.075, z(w - 0.12)], { w: 0.05, t: 0.12, tint: 'soot' });
    }
    if (step) {
      const m = Math.max(1, Math.round(L / step));
      for (let i = 0; i <= m; i++)
        bracket(b, {
          at: [Math.min(L - 0.15, Math.max(0.15, (L * i) / m)), -0.15, 0],
          ry: s > 0 ? 0 : Math.PI,
          reach: w - 0.1,
          drop: o.drop || w * 0.75,
          tint,
        });
    }
    b.wall({ at: [L / 2, -0.14, z(w / 2)], size: [L, 0.14, w], noBake: true });
    if (o.rail !== false) {
      const g = { infill: o.rail || 'cross', tint, ...o.guard };
      for (const [a, c] of runsOf(0.03, L - 0.03, o.gaps)) guard(b, pairs([a, z(w - 0.06), c, z(w - 0.06)]), 0, g);
      if (o.wallRail)
        for (const [a, c] of runsOf(0.03, L - 0.03, o.wallRail === true ? [] : o.wallRail)) guard(b, pairs([a, z(0.06), c, z(0.06)]), 0, g);
      const e = o.ends || '';
      if (e === 'both' || e === 'p') guard(b, pairs([0.05, z(0.1), 0.05, z(w - 0.1)]), 0, g);
      if (e === 'both' || e === 'q') guard(b, pairs([L - 0.05, z(0.1), L - 0.05, z(w - 0.1)]), 0, g);
    }
  });
}
/** Footbridge from p to q along its centre line, hung between two shallow lattice girders that double as parapets.
 *  Let it overlap the floor by about half a metre at each end: the plated ends cover the joint. o: w (2.2), tint, h (1.12 parapet) */
export function bridge(b, p, q, o = {}) {
  const w = o.w || 2.2;
  const tint = o.tint || 'oxide';
  const h = o.h || 1.12;
  along(b, p, q, (L) => {
    const e = 0.5;
    b.quad('grate', { p: trios([e, 0.012, w / 2, L - e, 0.012, w / 2, L - e, 0.012, -w / 2, e, 0.012, -w / 2]), seg: 1.2 });
    for (const x of [-0.06, L - e]) {
      b.box('tread', { at: [x + (e + 0.06) / 2, -0.02, 0], size: [e + 0.06, 0.036, w], bevel: 0.008 });
      b.box('brass', { at: [x < 0 ? -0.075 : L + 0.075, -0.02, 0], size: [0.03, 0.037, w], bevel: 0.006 });
    }
    const n = Math.max(2, Math.round(L / 1.5));
    for (let i = 1; i < n; i++) strut(b, 'iron', [(L * i) / n, -0.065, -w / 2], [(L * i) / n, -0.065, w / 2], { w: 0.06, t: 0.14, tint: 'soot' });
    for (const s of [-1, 1]) {
      const z = s * (w / 2 + 0.05);
      ibeam(b, [0, -0.12, z], [L, -0.12, z], { d: 0.36, w: 0.14, tint });
      ibeam(b, [0, h - 0.04, z], [L, h - 0.04, z], { d: 0.12, w: 0.13, tf: 0.024, tw: 0.024, tint });
      b.tube('brass', { path: trios([0.02, h + 0.05, z, L - 0.02, h + 0.05, z]), r: 0.026, radial: 8 });
      const pts = [];
      for (let i = 0; i < n; i++) {
        const a = (L * i) / n;
        const c = (L * (i + 1)) / n;
        strut(b, 'enamel', [a, 0.06, z + 0.012], [c, h - 0.1, z + 0.012], { w: 0.06, t: 0.012, up: [0, 0, 1], tint });
        strut(b, 'enamel', [a, h - 0.1, z - 0.012], [c, 0.06, z - 0.012], { w: 0.06, t: 0.012, up: [0, 0, 1], tint });
        if (i) post(b, 'enamel', [a, 0.05, z], [a, h - 0.08, z], { w: 0.07, t: 0.05, tint });
        pts.push([(a + c) / 2, (h - 0.04) / 2, z - s * 0.02]);
      }
      rivets(b, pts, [0, 0, -s], { r: 0.034, mat: 'brass' });
      for (const x of [0.04, L - 0.04]) b.box('iron', { at: [x, -0.32, z], size: [0.22, h + 0.44, 0.2], tint: 'soot', bevel: 0.03 });
      b.wall({ at: [L / 2, 0, z], size: [L, h, 0.1], see: true, noNav: true, shot: false });
    }
    b.wall({ at: [L / 2, -0.14, 0], size: [L, 0.14, w], noBake: true });
  });
}

/** Iron platform: grating on joists, rails where you ask for them. at = centre of the deck, top surface at its y. Local n is -z, e is +x.
 *  o: size [w, d], rails ('nesw'), gaps {n: [[from, to], …]} in metres from the west or north end, legs (their height, 0 for none), tint, floor,
 *  rail (infill), cross (braces between the legs) */
export function platform(b, o) {
  const [w, d] = o.size;
  const tint = o.tint || 'oxide';
  const x = w / 2;
  const z = d / 2;
  b.at(place(o), () => {
    b.quad(o.floor || 'grate', { p: trios([-x, 0, z, x, 0, z, x, 0, -z, -x, 0, -z]), seg: 1.2 });
    const m = { d: 0.28, w: 0.12, tint };
    ibeam(b, [-x, -0.15, z - 0.06], [x, -0.15, z - 0.06], m);
    ibeam(b, [-x, -0.15, -z + 0.06], [x, -0.15, -z + 0.06], m);
    ibeam(b, [-x + 0.06, -0.151, -z + 0.12], [-x + 0.06, -0.151, z - 0.12], m);
    ibeam(b, [x - 0.06, -0.151, -z + 0.12], [x - 0.06, -0.151, z - 0.12], m);
    const n = Math.max(1, Math.round(w / 1.4));
    for (let i = 1; i < n; i++)
      strut(b, 'iron', [-x + (w * i) / n, -0.075, -z + 0.1], [-x + (w * i) / n, -0.075, z - 0.1], { w: 0.05, t: 0.12, tint: 'soot' });
    b.wall({ at: [0, -0.14, 0], size: [w, 0.14, d], noBake: true });
    if (o.legs)
      for (const sx of [-1, 1])
        for (const sz of [-1, 1]) {
          const px = sx * (x - 0.12);
          const pz = sz * (z - 0.12);
          post(b, 'enamel', [px, -o.legs, pz], [px, -0.3, pz], { w: 0.15, t: 0.15, tint });
          b.box('iron', { at: [px, -o.legs, pz], size: [0.34, 0.08, 0.34], tint: 'ink', bevel: 0.02, skip: 'y-' });
          b.wall({ at: [px, -o.legs, pz], size: [0.16, o.legs - 0.3, 0.16] });
          if (o.cross !== false && sx > 0) {
            strut(b, 'enamel', [px, -o.legs + 0.4, pz + sz * 0.02], [-px, -0.5, pz + sz * 0.02], { w: 0.07, t: 0.014, up: [0, 0, 1], tint });
            strut(b, 'enamel', [-px, -o.legs + 0.4, pz + sz * 0.036], [px, -0.5, pz + sz * 0.036], { w: 0.07, t: 0.014, up: [0, 0, 1], tint });
          }
        }
    const g = { infill: o.rail || 'cross', tint, ...o.guard };
    const rails = o.rails ?? 'nesw';
    const line = {
      n: (a, c) => [a - x, 0.06 - z, c - x, 0.06 - z],
      s: (a, c) => [a - x, z - 0.06, c - x, z - 0.06],
      w: (a, c) => [0.06 - x, a - z, 0.06 - x, c - z],
      e: (a, c) => [x - 0.06, a - z, x - 0.06, c - z],
    };
    for (const k of rails)
      for (const [a, c] of runsOf(0.06, (k === 'n' || k === 's' ? w : d) - 0.06, o.gaps?.[k])) guard(b, pairs(line[k](a, c)), 0, g);
  });
}

// ---- stairs and ladders --------------------------------------------------------------------------------------------
/** Open iron stair climbing toward local -z from `at` (centre of its foot). Walks as a ramp.
 *  o: rise, run (rise × 1.35), w (1.4), tint, tread (tint of the treads), nose ('brass' | 'steel'), rail ('cross' | 'lines' | false), rails
 *  'both' | 'left' | 'right', landing (metres of level deck at the top), closed (solid risers) */
export function ironStairs(b, o) {
  const w = o.w || 1.4;
  const rise = o.rise;
  const n = Math.max(2, Math.round(rise / 0.19));
  const run = o.run || rise * 1.35;
  const sh = rise / n;
  const sd = run / n;
  const tint = o.tint || 'oxide';
  b.at(place(o), () => {
    for (let i = 0; i < n; i++) {
      const y = (i + 1) * sh;
      const z = -(i + 0.5) * sd;
      if (i < n - 1 || o.landing) b.box('tread', { at: [0, y - 0.04, z], size: [w - 0.02, 0.04, sd + 0.05], bevel: 0.008, tint: o.tread });
      strut(b, o.nose || 'brass', [-w / 2 + 0.02, y - 0.012, z + sd / 2 + 0.03], [w / 2 - 0.02, y - 0.012, z + sd / 2 + 0.03], { w: 0.02, t: 0.036 });
      if (o.closed)
        strut(b, 'enamel', [-w / 2, y - sh * 0.5, z + sd / 2 - 0.01], [w / 2, y - sh * 0.5, z + sd / 2 - 0.01], { w: 0.01, t: sh - 0.04, tint });
    }
    const L = Math.hypot(rise, run);
    const a = Math.atan2(rise, run);
    for (const s of [-1, 1]) {
      const x = s * (w / 2 + 0.03);
      strut(b, 'enamel', [x, 0.04, 0.16], [x, rise + 0.02, -run + 0.06], { w: 0.05, t: 0.3, tint, seg: 1.4, caps: true });
      strut(b, 'enamel', [x + s * 0.02, 0.2, 0.16], [x + s * 0.02, rise + 0.18, -run + 0.06], { w: 0.1, t: 0.03, tint, seg: 1.4, caps: true });
    }
    b.wall({ at: [0, rise / 2 - 0.1 * Math.cos(a), -run / 2 - 0.1 * Math.sin(a)], rot: [a, 0, 0], size: [w, 0.1, L + 0.06], noBake: true });
    // keep feet out of the wedge below the stair, without ever poking through the tread line
    for (const [f, g] of [
      [0.08, 0.24],
      [0.24, 0.4],
    ])
      if (rise * f > 0.12)
        b.wall({ at: [0, 0, -run * ((f + g) / 2)], size: [w, rise * f - 0.1, run * (g - f)], see: true, noNav: true, shot: false });
    const rails = o.rails || 'both';
    if (o.rail !== false)
      for (const s of [-1, 1]) {
        if ((rails === 'left' && s > 0) || (rails === 'right' && s < 0)) continue;
        const x = s * (w / 2 + 0.03);
        const m = Math.max(1, Math.round(L / 1.5));
        const at = (t, h) => [x, rise * t + h, -run * t];
        for (let i = 0; i <= m; i++) post(b, 'enamel', at(i / m, 0.05), at(i / m, 1.02), { w: 0.045, t: 0.036, tint });
        b.tube('brass', { path: [[x, 0.72, 0.22], [x, 1.02, 0.02], at(1, 1.02), [x, rise + 1.04, -run - 0.12]], r: 0.027, bend: 0.12, radial: 8 });
        for (const h of o.rail === 'cross' ? [0.24, 0.88] : [0.35, 0.68])
          strut(b, 'enamel', at(0, h), at(1, h), { w: 0.024, t: 0.024, tint, seg: 1.7 });
        if (o.rail === 'cross')
          for (let i = 0; i < m; i++) {
            strut(b, 'enamel', at(i / m, 0.24), at((i + 1) / m, 0.88), { w: 0.032, t: 0.01, up: [1, 0, 0], tint });
            strut(b, 'enamel', at(i / m, 0.88), at((i + 1) / m, 0.24), { w: 0.032, t: 0.01, up: [1, 0, 0], tint });
          }
        b.wall({ at: [x, 0, -run / 2], size: [0.08, rise + 1, run], see: true, noNav: true, shot: false });
      }
    if (o.landing)
      b.at({ y: rise, z: -run }, () => {
        const d = o.landing;
        b.quad('grate', { p: trios([-w / 2, 0, 0, w / 2, 0, 0, w / 2, 0, -d, -w / 2, 0, -d]), seg: 1.2 });
        for (const s of [-1, 1]) ibeam(b, [s * (w / 2), -0.15, 0], [s * (w / 2), -0.15, -d], { d: 0.28, w: 0.1, tint });
        b.wall({ at: [0, -0.12, -d / 2], size: [w, 0.12, d], noBake: true });
      });
  });
}
/** Wall ladder, for the look of it (nobody can climb it). at = foot, against a wall at local z = 0. o: h, w (0.42), cage (true above 3 m), tint */
export function ladder(b, o) {
  const h = o.h;
  const w = o.w || 0.42;
  const tint = o.tint || 'mustard';
  b.at(place(o), () => {
    const z = 0.18;
    for (const s of [-1, 1]) {
      strut(b, 'enamel', [(s * w) / 2, 0, z], [(s * w) / 2, h, z], { w: 0.02, t: 0.06, tint, seg: 2, up: [0, 0, 1], caps: true });
      for (let y = 0.4; y < h; y += 2.2) strut(b, 'iron', [(s * w) / 2, y, 0], [(s * w) / 2, y, z], { w: 0.03, t: 0.03, tint: 'soot' });
    }
    for (let y = 0.3; y < h - 0.1; y += 0.3) strut(b, 'steel', [-w / 2, y, z], [w / 2, y, z], { w: 0.026, t: 0.026 });
    if (o.cage ?? h > 4) {
      const r = 0.36;
      const pt = (t, y) => [Math.cos(t) * r, y, z + Math.sin(t) * r * 1.5];
      const k = 7;
      for (let y = 2.4; y < h; y += 0.9)
        for (let i = 0; i < k; i++)
          strut(b, 'enamel', pt((Math.PI * i) / k, y), pt((Math.PI * (i + 1)) / k, y), { w: 0.045, t: 0.01, up: [0, 1, 0], tint });
      for (let i = 1; i < k; i += 2)
        strut(b, 'enamel', pt((Math.PI * i) / k, 2.4), pt((Math.PI * i) / k, h), { w: 0.035, t: 0.01, up: [0, 0, 1], tint, seg: 2 });
    }
  });
}
/** Big spoked hand wheel or flywheel standing upright, axis along local z. at = hub centre. o: r, spokes, tint, rim */
export function flywheel(b, o) {
  const r = o.r || 0.6;
  const n = o.spokes || 6;
  const tint = o.tint || 'oxide';
  const t = o.rim || r * 0.07;
  b.at({ ...place(o), rx: o.rx || 0 }, () => {
    b.at({ rx: Math.PI / 2 }, () => {
      b.torus('enamel', { at: [0, 0, 0], R: r - t, r: t, tint, seg: Math.round(12 + r * 9), tubeSeg: 5 });
      b.lathe('iron', {
        tint: 'soot',
        profile: pairs([0, -t * 1.7, t * 2.2, -t * 1.7, t * 2.4, -t * 1.2, t * 2.4, t * 1.2, t * 2.2, t * 1.7, 0, t * 1.7]),
        seg: 9,
      });
    });
    for (let i = 0; i < n; i++) {
      const a = (TAU * i) / n;
      strut(b, 'enamel', [Math.cos(a) * t * 2, Math.sin(a) * t * 2, 0], [Math.cos(a) * (r - t), Math.sin(a) * (r - t), 0], {
        w: t * 0.8,
        t: t * 1.1,
        up: [0, 0, 1],
        tint,
      });
    }
  });
}

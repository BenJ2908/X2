// Deck style "console": walnut panelling, fluted pilasters, herringbone floors and a coffered ceiling lit from its cornice.
// Used by Plan rooms: antechambers, lift lobbies, the Captain's landing. The bridge itself is bridge.js.
import { STYLES } from '../../kit.js';
import { lod, polished } from './util.js';
import { sconce } from './parts.js';
import { panelling, pilaster } from './shell.js';


/** Carpet runner between two points on the floor, brass-edged. o: from [x, z], to [x, z], w, y */
export function runner(b, o) {
  const [ax, az] = o.from;
  const [cx, cz] = o.to;
  const L = Math.hypot(cx - ax, cz - az);
  const w = (o.w || 1.8) / 2;
  const y = (o.y || 0) + 0.007;
  b.at({ x: ax, z: az, ry: Math.atan2(cx - ax, cz - az) }, () => {
    b.quad('carpet', { p: [[-w, y, L], [w, y, L], [w, y, 0], [-w, y, 0]], seg: o.seg || 1.1, tint: o.tint });
    for (const s of [-1, 1]) b.box('brass', { at: [s * w, y - 0.007, L / 2], size: [0.04, 0.011, L], bevel: 0.002, skip: 'y- z- z+', seg: 4 });
  });
}

/** Bays along a stretch of wall: how many, and how wide. */
const bays = (len, bay) => {
  const n = Math.max(1, Math.round(len / bay));
  return [n, len / n];
};

STYLES.console = {
  surf: 'wood',
  /** room: runner 'x' | 'z' | false, runnerW */
  floor(b, r) {
    const { x, z } = r;
    const m = Math.min(0.62, r.w * 0.12, r.d * 0.12);
    const y = r.y;
    polished(b, () => {
      const q = (mat, x0, z0, x1, z1, yy, o) => b.quad(mat, { p: [[x0, yy, z1], [x1, yy, z1], [x1, yy, z0], [x0, yy, z0]], ...o });
      q('parquet', x[0] + m, z[0] + m, x[1] - m, z[1] - m, y, { seg: 1.1 });
      for (const [x0, z0, x1, z1] of [
        [x[0], z[0], x[1], z[0] + m], [x[0], z[1] - m, x[1], z[1]], [x[0], z[0] + m, x[0] + m, z[1] - m], [x[1] - m, z[0] + m, x[1], z[1] - m],
      ]) q('walnut', x0, z0, x1, z1, y, { seg: 1.2, gloss: 0.8 });
      for (const [k, w] of [[m, 0.016], [m * 0.72, 0.008]]) {
        const X = [x[0] + k, x[1] - k];
        const Z = [z[0] + k, z[1] - k];
        for (const zz of Z) b.box('brass', {
          at: [(X[0] + X[1]) / 2, y, zz], size: [X[1] - X[0], 0.003, w * 2], bevel: 0, skip: 'y- z- z+ x- x+', seg: 3,
        });
        for (const xx of X) b.box('brass', {
          at: [xx, y, (Z[0] + Z[1]) / 2], size: [w * 2, 0.003, Z[1] - Z[0]], bevel: 0, skip: 'y- z- z+ x- x+', seg: 3,
        });
      }
      if (r.runner) {
        const cx = r.runnerAt ?? (r.runner === 'z' ? (x[0] + x[1]) / 2 : (z[0] + z[1]) / 2);
        runner(b, r.runner === 'z' ? { from: [cx, z[0]], to: [cx, z[1]], w: r.runnerW, y } : { from: [x[0], cx], to: [x[1], cx], w: r.runnerW, y });
      }
    });
    b.wall({ at: [(x[0] + x[1]) / 2, y - 0.4, (z[0] + z[1]) / 2], size: [r.w, 0.4, r.d], surf: 'wood' });
  },
  wall(b, w, ctx) {
    const r = ctx.room;
    const H = w.h;
    const top = H - 0.42;
    const bay = r.bay || 3.6;
    polished(b, () => {
      for (const g of w.segs) {
        const len = g.x1 - g.x0;
        if (len < 0.02) continue;
        if (g.full && len > 1.1) {
          const [n, k] = bays(len, bay);
          panelling(b, g.x0, g.x1, { y0: 0, y1: top, n: Math.max(1, Math.round(len / 1.8)), dado: r.dado });
          for (let i = 0; i <= n; i++) {
            const x = Math.max(g.x0 + 0.24, Math.min(g.x1 - 0.24, g.x0 + k * i));
            pilaster(b, x, 0, top, 0.44, { d: 0.1, flutes: 4 });
            if (H > 3 && r.lamp !== 'none' && !(n > 1 && i % 2)) sconce(b, { at: [x, Math.min(2.25, top * 0.62), 0.1], power: r.lampPower || 3 });
          }
        } else {
          const y1 = Math.min(g.y1, top);
          if (y1 > g.y0) b.quad('burl', { p: [[g.x0, g.y0, 0], [g.x1, g.y0, 0], [g.x1, y1, 0], [g.x0, y1, 0]], seg: 1.2 });
          if (g.over) b.box('walnut', { at: [(g.x0 + g.x1) / 2, g.y0 + 0.16, 0.05], size: [len + 0.3, 0.09, 0.1], bevel: 0.016, skip: 'z-' });
        }
      }
      // cornice: a box with the light inside it
      const line = [[0, 0, 0], [w.len, 0, 0]];
      const c = (mat, p, o) => b.at({ y: top }, () => b.sweep(mat, { path: line, profile: p, seg: 2.2, ...o }));
      c('walnut', [
        [0, -0.12], [0.05, -0.1], [0.08, -0.03], [0.2, 0.05], [0.24, 0.12], [0.24, 0.21], [0.19, 0.22], [0.18, 0.1], [0, 0.1],
      ], { crease: 0.5 });
      c('brass', [[0.24, 0.13], [0.252, 0.14], [0.252, 0.18], [0.24, 0.19]], { crease: 1.2, seg: 9 });
      b.at({ y: top }, () => b.glow('sweep', { path: line, profile: [[0.15, 0.104], [0.04, 0.104]], tint: 0xffcf96, power: 2.4, seg: 9 }));
      b.quad('burl', { p: [[0, top + 0.1, 0], [w.len, top + 0.1, 0], [w.len, H, 0], [0, H, 0]], seg: 1.6 });
      const n = Math.max(1, Math.round(w.len / 6));
      for (let i = 0; i < n; i++) {
        const a = (w.len * i) / n + 0.35;
        const d = (w.len * (i + 1)) / n - 0.35;
        if (d > a) b.light({
          type: 'tube', at: [a, top + 0.24, 0.12], to: [d, top + 0.24, 0.12], color: 0xffcf98, power: (r.cove ?? 1) * 1.15 * (d - a),
          range: Math.max(5, H * 1.4), size: 0.1, clear: 0.2,
        });
      }
    });
  },
  /** Beams both ways with gold leaf between them. room.panel: size of a coffer (1.5) */
  ceiling(b, r) {
    const s = r.panel || 1.5;
    const [nx, dx] = bays(r.w, s);
    const [nz, dz] = bays(r.d, s);
    const y = r.y + r.h;
    const D = 0.24;
    const m = Math.min(dx, dz) * 0.14;
    polished(b, () => {
      const Q = (mat, p, o) => b.quad(mat, { p, nu: 1, nv: 1, ...o });
      for (let i = 0; i < nx; i++)
        for (let j = 0; j < nz; j++) {
          const x0 = r.x[0] + dx * i;
          const z0 = r.z[0] + dz * j;
          const box = (k, h) => [[x0 + k, h, z0 + k], [x0 + dx - k, h, z0 + k], [x0 + dx - k, h, z0 + dz - k], [x0 + k, h, z0 + dz - k]];
          const A = box(0, y);
          const B = box(m, y);
          const E = box(m * 1.35, y + D);
          for (let q = 0; q < 4; q++) {
            const p = (q + 1) % 4;
            Q('walnut', [A[q], A[p], B[p], B[q]]);
            Q('burl', [B[q], B[p], E[p], E[q]]);
          }
          Q('brass', E, { tint: 0xf2dcb4, gloss: 1.9 });
          b.lathe('brass', {
            at: [x0 + dx / 2, y + D, z0 + dz / 2], rot: [Math.PI, 0, 0], profile: [[0.09, 0], [0.07, 0.03], [0, 0.07]], seg: 4, crease: 0.2,
          });
        }
    });
    b.wall({ at: [(r.x[0] + r.x[1]) / 2, y + D, (r.z[0] + r.z[1]) / 2], size: [r.w, 0.3, r.d], noNav: true });
  },
  /** The cornice and the wall lamps do the work; a room can ask for hanging bowls down the middle with lamp: 'bowl'. */
  lamps(b, r) {
    if (r.lamp !== 'bowl') return;
    polished(b, () => {
      const long = r.w > r.d ? 'x' : 'z';
      const L = long === 'x' ? r.w : r.d;
      const n = Math.max(1, Math.round(L / 5));
      for (let i = 0; i < n; i++) {
        const t = (L * (i + 0.5)) / n;
        const x = long === 'x' ? r.x[0] + t : (r.x[0] + r.x[1]) / 2;
        const z = long === 'z' ? r.z[0] + t : (r.z[0] + r.z[1]) / 2;
        bowlLamp(b, { at: [x, r.y + r.h, z], drop: r.lampDrop || r.h * 0.24, power: r.lampPower ? r.lampPower * 3 : 9 });
      }
    });
  },
};

/** Alabaster bowl on three brass chains. at = the ceiling. o: drop, r, power. About 420 triangles. */
export function bowlLamp(b, o) {
  const r = o.r || 0.34;
  const d = o.drop || 1;
  b.at({ x: o.at[0], y: o.at[1], z: o.at[2] }, () => {
    const seg = lod(b, 20, 12);
    b.lathe('brass', { rot: [Math.PI, 0, 0], profile: [[0.1, 0], [0.09, 0.03], [0.03, 0.06], [0, 0.065]], seg: 10 });
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      b.tube('brass', { path: [[0, -0.05, 0], [Math.sin(a) * r * 0.97, -d + r * 0.42, Math.cos(a) * r * 0.97]], r: 0.0055, radial: 5, seg: 3 });
    }
    b.glow('lathe', {
      at: [0, -d, 0], tint: 0xffe4bd, power: o.glow || 1.9, group: o.group,
      profile: [[0, 0], [r * 0.45, r * 0.05], [r * 0.82, r * 0.24], [r, r * 0.46], [r * 0.95, r * 0.47], [r * 0.6, r * 0.24], [0, r * 0.16]], seg,
      crease: 1.2,
    });
    b.lathe('brass', {
      at: [0, -d, 0], profile: [[r * 1.0, r * 0.4], [r * 1.03, r * 0.42], [r * 1.03, r * 0.5], [r * 0.99, r * 0.51]], seg, crease: 1,
    });
    b.lathe('brass', { at: [0, -d - 0.05, 0], profile: [[0, 0], [0.022, 0.018], [0.04, 0.055]], seg: 8, crease: 1.2 });
    if (o.light !== false) b.light({
      at: [0, -d + r * 0.85, 0], color: 0xffdcae, power: o.power || 9, range: o.range || 11, size: r, clear: r + 0.15, group: o.group,
    });
  });
}

// The giant faceted window and the cloth that hangs beside it.
import { frameOf, lod, prop, surface, TAU } from './util.js';

/**
 * A window wall bowed outward in flat facets, with slim brass mullions that lean away from the room.
 * Local frame: the middle of the bow at the origin, the room on the +z side.
 * o: at, ry, w (chord), sag (depth of the bow), lean (metres the head overhangs the foot), y0, y1, facets,
 *    rows [heights of the transoms], fin (mullion depth), glass, solid, light {color, power, range}
 * Returns { facets:[frame + w, h], edge(inset) -> [[x, z], ...] a line parallel to the glass, R }.
 */
export function windowWall(b, o) {
  const w = o.w || 40;
  const sag = o.sag ?? 3;
  const lean = o.lean ?? 1.5;
  const y0 = o.y0 ?? 0;
  const y1 = o.y1 ?? 14;
  const n = o.facets || Math.max(3, Math.round(w / 3.6));
  const R = (w * w * 0.25 + sag * sag) / (2 * sag);
  const half = Math.asin(w / 2 / R);
  const th = (i) => -half + (2 * half * i) / n;
  const H = y1 - y0;
  const pt = (t, y, inset = 0) => {
    const r = R - inset + (lean * (y - y0)) / H;
    return [r * Math.sin(t), y, R - r * Math.cos(t)];
  };
  const fin = o.fin || 0.34;
  const out = {
    facets: [], R, half,
    edge: (inset, m = n) => Array.from({ length: m + 1 }, (_, i) => pt(-half + (2 * half * i) / m, y0, inset)).map((p) => [p[0], p[2]]),
  };
  const tilt = Math.atan2(lean, H);
  const L = Math.hypot(H, lean);
  prop(b, o, () => {
    for (let i = 0; i <= n; i++) {
      const p = pt(th(i), y0);
      const big = o.major ? i % o.major === 0 : false;
      b.at({ x: p[0], y: p[1], z: p[2], ry: -th(i), rx: -tilt }, () => {
        b.box('brass', { at: [0, 0, 0.02], size: [big ? 0.075 : 0.042, L, fin], bevel: 0.008, seg: 3.4, skip: 'z- y- y+' });
        b.box('brass', { at: [0, 0, fin / 2 + 0.03], size: [big ? 0.15 : 0.09, L, 0.028], bevel: 0.009, seg: 3.4, skip: 'z- y- y+' });
      });
    }
    for (let i = 0; i < n; i++) {
      const t = (th(i) + th(i + 1)) / 2;
      for (const y of o.rows || []) {
        const a = pt(th(i), y);
        const c = pt(th(i + 1), y);
        const len = Math.hypot(c[0] - a[0], c[2] - a[2]);
        b.at({ x: (a[0] + c[0]) / 2, y, z: (a[2] + c[2]) / 2, ry: -t, rx: -tilt }, () =>
          b.box('brass', { at: [0, -0.02, 0.05], size: [len - 0.04, 0.04, fin * 0.6], bevel: 0.008, seg: 4, skip: 'z- x- x+' }),
        );
      }
      const q = [pt(th(i), y0), pt(th(i + 1), y0), pt(th(i + 1), y1), pt(th(i), y1)];
      if (o.glass !== false) b.quad('glass', { p: q, nu: 1, nv: 1 });
      const mid = pt(t, y0);
      const fw = Math.hypot(q[1][0] - q[0][0], q[1][2] - q[0][2]);
      b.at({ x: mid[0], y: y0, z: mid[2], ry: -t, rx: -tilt }, () => {
        if (o.solid !== false) b.wall({ at: [0, 0, -0.06], size: [fw + 0.1, L, 0.12], see: true, noNav: true, surf: 'glass' });
        out.facets.push(frameOf(b, [0, L / 2, 0], { w: fw, h: L }));
      });
    }
    // head and foot
    const line = (y, sx, prof) => b.sweep('brass', {
      path: Array.from({ length: n + 1 }, (_, i) => pt(th(i), y)), profile: prof, seg: 9, crease: 0.4,
    });
    line(y0, 1, [
      [0.0, -0.02],
      [0.2, 0],
      [0.2, 0.06],
      [0.05, 0.09],
    ]);
    if (o.light !== false) {
      const k = o.light || {};
      // two long soft sources just outside the glass stand in for the whole sky
      for (const f of [0.2, 0.62]) {
        const z = -(k.off ?? 0.9);
        b.light({
          type: 'tube',
          at: [-w * 0.44, y0 + H * f, z],
          to: [w * 0.44, y0 + H * f, z],
          color: k.color || 0xffc29a,
          power: (k.power || 300) * (f < 0.5 ? 0.55 : 0.45),
          range: k.range || 62,
          size: 1.2,
          clear: 1.2,
        });
      }
    }
  });
  return out;
}

/**
 * Hanging cloth, facing +z, from y = 0 at the foot up to h. o: w, h, folds, depth, tint, mat,
 * tie: { y, w, x } gathers it at a height; swing: how far the free edge is drawn to one side at the foot.
 */
export function drape(b, o) {
  const w = o.w || 2;
  const h = o.h || 3;
  const folds = o.folds || Math.max(3, Math.round(w / 0.28));
  const depth = o.depth || 0.09;
  const nu = folds * lod(b, 4, 3);
  const nv = o.rows || Math.max(3, Math.round(h / lod(b, 0.9, 1.5)));
  const T = o.tie;
  prop(b, o, () => {
    surface(
      b,
      o.mat || 'cloth',
      nu,
      nv,
      (u, v) => {
        const y = v * h;
        let ww = w;
        let xc = 0;
        let d = depth;
        if (T) {
          // cloth narrows to the tie and fans out again below and above it
          const k = Math.min(1, Math.abs(y - T.y) / (y < T.y ? T.y : h - T.y));
          const g = 1 - Math.pow(1 - k, 1.7);
          ww = T.w + (w - T.w) * g;
          xc = (T.x || 0) * (1 - g);
          d = depth * (1.5 - 0.5 * g);
        }
        const s = Math.sin(u * folds * TAU + 0.7 * Math.sin(v * 2.2 + u * 5));
        const x = (u - 0.5) * ww + xc;
        const hem = v < 0.02 ? 0 : 0;
        return [x, y + hem, d * s * (0.75 + 0.25 * Math.sin(u * 17 + v * 3)) - (o.belly || 0) * Math.sin(Math.PI * v)];
      },
      { tint: o.tint || 'oxblood', gloss: o.gloss ?? 1, us: w * 1.6, vs: h, both: o.both },
    );
    if (T) {
      const r = T.w * 0.56;
      b.lathe('brass', {
        at: [T.x || 0, T.y - 0.05, 0],
        profile: [
          [r, 0],
          [r + 0.02, 0.02],
          [r + 0.02, 0.08],
          [r, 0.1],
        ],
        seg: 14,
      });
    }
    if (o.rod) {
      b.cyl('brass', { at: [-w / 2 - 0.12, h + 0.02, 0], rot: [0, 0, -Math.PI / 2], r: 0.022, h: w + 0.24, seg: 7 });
      for (const s of [-1, 1]) b.sphere('brass', { at: [s * (w / 2 + 0.14), h - 0.022, 0], r: 0.042, seg: 8, rings: 5 });
    }
  });
}

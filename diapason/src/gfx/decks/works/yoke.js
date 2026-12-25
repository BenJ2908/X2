// THE YOKE. The station's own station: bottle tile, a cream vault, a clock that is always right and a gap four kilometres wide.
import { STYLES, face, rail, sign, floorSign, globe } from '../../kit.js';
import { SIGN_STYLES, FONTS } from '../../signs.js';
import { hoop, footprint } from './bellows.js';
import { bolts, cShape, ibeam, pairs, rect, ringPts, section, slab, strut, trios, wear } from './common.js';
import { place } from './ironwork.js';
import { tileVault } from './pedal.js';

const OPAL = 0xffeccb;
const IRON = 0x24443a; // the green of railings, one coat short of black

// ---- lettering ----------------------------------------------------------------------------------------------------------
/** Station name: cream enamel, bottle border, brass studs. */
SIGN_STYLES.station = (g, w, h, t, o) => {
  g.fillStyle = o.bg || '#ece2c9';
  g.fillRect(0, 0, w, h);
  g.strokeStyle = g.fillStyle = o.fg || '#1f4a3f';
  g.lineWidth = h * 0.07;
  g.strokeRect(h * 0.09, h * 0.09, w - h * 0.18, h - h * 0.18);
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = `${h * 0.56}px ${FONTS.sign}`;
  g.fillText(t, w / 2, h * 0.53, w * 0.86);
};
/** The whole tram map. There are two stops. t: 'A|B'. */
SIGN_STYLES.tramMap = (g, w, h, t, o) => {
  const [a, b] = String(t).split('|');
  g.fillStyle = o.bg || '#ece2c9';
  g.fillRect(0, 0, w, h);
  const y = h * 0.56;
  g.strokeStyle = '#8a2f22';
  g.lineWidth = h * 0.09;
  g.beginPath();
  g.moveTo(w * 0.07, y);
  g.lineTo(w * 0.93, y);
  g.stroke();
  const ink = '#231f1b';
  for (const x of [0.07, 0.93]) {
    g.fillStyle = '#ece2c9';
    g.strokeStyle = ink;
    g.lineWidth = h * 0.05;
    g.beginPath();
    g.arc(w * x, y, h * 0.12, 0, 7);
    g.fill();
    g.stroke();
  }
  g.fillStyle = ink;
  g.textBaseline = 'middle';
  g.font = `600 ${h * 0.2}px ${FONTS.ui}`;
  g.textAlign = 'left';
  g.fillText(a, w * 0.05, h * 0.24);
  g.textAlign = 'right';
  g.fillText(b, w * 0.95, h * 0.24);
  g.textAlign = 'center';
  g.font = `italic 500 ${h * 0.15}px ${FONTS.ui}`;
  ['nothing', 'nothing', 'nothing, but look left', 'nothing', 'nothing'].forEach((q, i) => g.fillText(q, w * (0.2 + i * 0.15), h * 0.82));
};

// ---- the style --------------------------------------------------------------------------------------------------------------
const slotOf = (r) => (r.slot ? { side: 'w', w: 4, deep: 8, ...r.slot } : null);
/** The part of the floor you can stand on: [x0, x1]. */
export const platformX = (r) => {
  const s = slotOf(r);
  return s ? (s.side === 'w' ? [r.x[0] + s.w, r.x[1]] : [r.x[0], r.x[1] - s.w]) : [...r.x];
};

/** Room options read by this style: slot ({ side: 'w' | 'e', w: 4, deep: 8 }: where the tram hangs; the floor stops at a lettered edge), title
 * (station name on the walls),
 *  bay (3.6 between ribs), spring (height where the vault starts, 0.62 h; rooms under 4.6 m get a flat ceiling), field (floor tint), dado, tint
 *  (wall above), lamp (power, 6; 3.4 under a flat ceiling), step (metres between lamps, one per bay) */
STYLES.yoke = {
  surf: 'stone',
  floor(b, r) {
    const { z, y } = r;
    const s = slotOf(r);
    const x = platformX(r);
    const m = 0.34;
    const e = s ? 0.62 : 0; // the edge of the platform
    const a = x[0] + (s?.side === 'w' ? e : m);
    const c = x[1] - (s?.side === 'e' ? e : m);
    const k = { tint: 0x2c5a4c, gloss: 0.7, seg: 1.6 };
    slab(b, 'terrazzo', a, c, z[0] + m, z[1] - m, y, { tint: r.field || 0xd9cdb2, gloss: 0.8, seg: 1.1 });
    slab(b, 'mosaic', a, c, z[0], z[0] + m, y, k);
    slab(b, 'mosaic', a, c, z[1] - m, z[1], y, k);
    if (c - a > 6 && r.d > 6) {
      const e2 = 0.8; // a second line further in
      const line = (x0, x1, z0, z1) => slab(b, 'mosaic', x0, x1, z0, z1, y + 0.005, { tint: 0x6d2a20, gloss: 0.7, seg: 2 });
      line(a + e2, c - e2, z[0] + m + e2, z[0] + m + e2 + 0.13);
      line(a + e2, c - e2, z[1] - m - e2 - 0.13, z[1] - m - e2);
      line(a + e2, a + e2 + 0.13, z[0] + m + e2 + 0.13, z[1] - m - e2 - 0.13);
      line(c - e2 - 0.13, c - e2, z[0] + m + e2 + 0.13, z[1] - m - e2 - 0.13);
    }
    if (s?.side !== 'w') slab(b, 'mosaic', x[0], x[0] + m, z[0], z[1], y, k);
    if (s?.side !== 'e') slab(b, 'mosaic', x[1] - m, x[1], z[0], z[1], y, k);
    b.wall({ at: [(x[0] + x[1]) / 2, y - 0.4, (z[0] + z[1]) / 2], size: [x[1] - x[0] + (s ? 0.35 : 0.7), 0.4, r.d + 0.7], surf: 'stone' });
    if (!s) return;
    const d = s.side === 'w' ? 1 : -1; // from the edge toward the platform
    const E = d > 0 ? x[0] : x[1];
    const at = (o) => E + d * o;
    const strip = (o0, o1, mat, o) => slab(b, mat, Math.min(at(o0), at(o1)), Math.max(at(o0), at(o1)), z[0], z[1], y, o);
    strip(0.05, 0.36, 'tread', { seg: 1.4 });
    strip(0.36, 0.5, 'enamel', { tint: 'bone', gloss: 0.8, seg: 1.4 });
    strip(0.5, 0.62, 'mosaic', k);
    b.box('brass', { at: [at(0.02), y - 0.05, (z[0] + z[1]) / 2], size: [0.07, 0.056, r.d], bevel: 0.012, seg: 2 });
    const n = Math.max(1, Math.round(r.d / 7));
    for (let i = 0; i < n; i++)
      floorSign(b, i % 2 ? 'IT IS FOUR KILOMETRES' : 'MIND THE GAP', {
        at: [at(0.86), y, z[0] + (r.d * (i + 0.5)) / n],
        ry: d > 0 ? -Math.PI / 2 : Math.PI / 2,
        h: 0.3,
        w: i % 2 ? 3.4 : 2.1,
        style: 'paint',
        fg: '#2a4a40',
      });
    // the slot: brick going down into the dark, an iron lip, and lamps for whoever has to fetch your hat
    const far = d > 0 ? r.x[0] : r.x[1];
    const drop = (p, q, yTop) => {
      let v = yTop;
      for (const t of [2.4, s.deep].filter((q2) => q2 > -yTop)) {
        b.quad('brick', {
          tint: 0x5c645c,
          gloss: 1.1,
          seg: 1.6,
          p: [
            [p[0], y - t, p[1]],
            [q[0], y - t, q[1]],
            [q[0], y + v, q[1]],
            [p[0], y + v, p[1]],
          ],
        });
        v = -t;
      }
    };
    const ends = [(p, q) => drop(p, q, s.open?.includes('n') ? -1.5 : 0), (p, q) => drop(p, q, s.open?.includes('s') ? -1.5 : 0)];
    const lo = Math.min(E, far);
    const hi = Math.max(E, far);
    drop(d > 0 ? [E, z[1]] : [E, z[0]], d > 0 ? [E, z[0]] : [E, z[1]], -0.05);
    drop(d > 0 ? [far, z[0]] : [far, z[1]], d > 0 ? [far, z[1]] : [far, z[0]], 0);
    ends[0](
      [hi, z[0]].map((v, i) => (i ? v : lo)),
      [hi, z[0]],
    );
    ends[1]([hi, z[1]], [lo, z[1]]);
    b.quad('iron', { tint: 'ink', seg: 3, p: trios([lo, y - s.deep, z[1], hi, y - s.deep, z[1], hi, y - s.deep, z[0], lo, y - s.deep, z[0]]) });
    ibeam(b, [at(-0.02), y - 0.3, z[0]], [at(-0.02), y - 0.3, z[1]], { d: 0.44, w: 0.2, tint: IRON, seg: 2.2 });
    for (let i = 0; i < n * 2; i++) {
      const lz = z[0] + (r.d * (i + 0.5)) / (n * 2);
      const deep = i % 2 ? 1.5 : 4.2;
      b.glow('sphere', { at: [far + d * 0.09, y - deep, lz], r: 0.07, tint: 0xffb765, power: 5, seg: 6, rings: 4 });
      b.light({ at: [far + d * 0.7, y - deep, lz], color: 0xffb765, power: 3.2, range: 7, size: 0.4 });
    }
    b.wall({ at: [(lo + hi) / 2, y - s.deep - 0.2, (z[0] + z[1]) / 2], size: [s.w, 0.2, r.d], noNav: true });
  },
  wall(b, w, { rng, room }) {
    const H = w.h;
    const vaulted = H >= 4.6 && room.ceil !== 'none';
    const sp = vaulted ? room.spring || H * 0.62 : H;
    const long = (w.side === 'e' || w.side === 'w') === room.d >= room.w;
    const D = 1.5;
    const F = vaulted ? sp - 0.62 : H - 0.5; // frieze
    const lo = room.dado || 0x2c5a4c;
    const up = room.tint || 0xf0e6cc;
    for (const s of w.segs) {
      const lay = (y0, y1, tint, o) => {
        const a = Math.max(s.y0, y0);
        const c = Math.min(s.y1, y1);
        if (c - a > 0.01) face(b, 'tile', s.x0, s.x1, a, c, { tint, seg: 1.1, gloss: 0.9, ...o });
      };
      lay(0, D, lo);
      lay(D + 0.08, F, up);
      lay(F, F + 0.1, 'oxblood', { seg: 1.8 });
      lay(F + 0.1, long || !vaulted ? sp : H, up, { seg: 1.8 });
    }
    rail(b, 'enamel', w, 0, pairs([0.09, 0, 0.06, 0.03, 0.03, 0.08, 0.014, 0.16, 0, 0.17]), { tint: 'ink', crease: 1 });
    rail(b, 'enamel', w, D - 0.03, pairs([0, 0, 0.03, 0.01, 0.05, 0.05, 0.035, 0.1, 0, 0.12]), { tint: lo, crease: 1, gloss: 0.6 });
    if (vaulted && long)
      rail(b, 'enamel', w, sp - 0.16, pairs([0, 0, 0.07, 0.02, 0.1, 0.09, 0.2, 0.15, 0.2, 0.2, 0, 0.2]), { tint: 'cream', crease: 0.5 });
    else rail(b, 'enamel', w, F + 0.1, pairs([0, 0, 0.03, 0.01, 0.045, 0.04, 0, 0.06]), { tint: 'cream', crease: 0.8 });
    if (!vaulted) rail(b, 'enamel', w, H - 0.14, pairs([0, 0, 0.04, 0, 0.08, 0.05, 0.14, 0.1, 0.14, 0.14]), { tint: 'cream', crease: 0.8 });
    for (const s of w.full) {
      const L = s.x1 - s.x0;
      const n = Math.max(1, Math.round(L / 7));
      if (room.title && long && L > 4) for (let i = 0; i < n; i++) nameBoard(b, { at: [s.x0 + (L * (i + 0.5)) / n, 1.86, 0], text: room.title });
      if (L > 1.4) wear(b, 'hands', { at: [s.x0 + rng.range(0.5, L - 0.5), 0.86, 0.002], w: 1, h: 0.4 });
      if (L > 2) wear(b, 'runs', { at: [s.x0 + rng.range(0.6, L - 0.6), F - 1.1, 0.002], w: 0.5, h: 1.05, v: 1, fg: '#8a8468' });
    }
  },
  ceiling(b, r) {
    const { x, z } = r;
    const H = r.h;
    const y = r.y + H;
    const alongZ = r.d >= r.w;
    const L = alongZ ? r.d : r.w;
    const W = alongZ ? r.w : r.d;
    const n = Math.max(1, Math.round(L / (r.bay || 3.6)));
    b.wall({ at: [(x[0] + x[1]) / 2, y, (z[0] + z[1]) / 2], size: [r.w + 0.7, 0.3, r.d + 0.7], noNav: true });
    b.at({ x: alongZ ? (x[0] + x[1]) / 2 : x[0], y: r.y, z: alongZ ? z[0] : (z[0] + z[1]) / 2, ry: alongZ ? -Math.PI / 2 : 0 }, () => {
      if (H < 4.6) {
        b.quad('panel', { tint: 'cream', seg: 1.3, p: trios([0, H, -W / 2, L, H, -W / 2, L, H, W / 2, 0, H, W / 2]) });
        for (let i = 0; i <= n; i++)
          ibeam(
            b,
            [Math.min(L - 0.1, Math.max(0.1, (L * i) / n)), H - 0.11, -W / 2],
            [Math.min(L - 0.1, Math.max(0.1, (L * i) / n)), H - 0.11, W / 2],
            { d: 0.22, w: 0.13, tint: IRON },
          );
        return;
      }
      const c = barrel(W, H, r.spring || H * 0.62);
      tileVault(b, L, c, 0.02, 0, { tint: 0xf4ecd6, seg: 1.5 });
      for (let i = 0; i <= n; i++) barrelRib(b, { x: Math.min(L - 0.12, Math.max(0.12, (L * i) / n)), w: W, h: H, spring: c.sp });
      // a picture rail for the wiring
      for (const s of [-1, 1])
        b.tube('brass', { path: trios([0, c.sp + 0.34, s * (W / 2 - 0.09), L, c.sp + 0.34, s * (W / 2 - 0.09)]), r: 0.018, radial: 6, seg: 2.4 });
    });
  },
  lamps(b, r) {
    const alongZ = r.d >= r.w;
    const L = alongZ ? r.d : r.w;
    const W = alongZ ? r.w : r.d;
    const n = Math.max(1, Math.round(L / (r.step || (r.h >= 4.6 ? r.bay || 3.6 : 4.6))));
    const s = slotOf(r);
    const off = s && alongZ ? (s.side === 'w' ? s.w / 2 : -s.w / 2) : 0; // over the platform, not over the drop
    const high = r.h >= 4.6;
    const rows = W > 8 && !s ? [-W / 4, W / 4] : [0];
    for (let i = 0; i < n; i++)
      for (const v of rows) {
        const u = (L * (i + 0.5)) / n;
        const px = alongZ ? (r.x[0] + r.x[1]) / 2 + off + v : r.x[0] + u;
        const pz = alongZ ? r.z[0] + u : (r.z[0] + r.z[1]) / 2 + v;
        const roof = high ? barrel(W, r.h, r.spring || r.h * 0.62).over(off + v) : r.h;
        const y = high ? Math.min(3.5, roof - 0.6) : r.h - 0.62;
        globe(b, {
          at: [px, r.y + y, pz],
          r: high ? 0.22 : 0.17,
          stem: roof - y - (high ? 0.32 : 0.22),
          color: OPAL,
          power: r.lamp ?? (high ? 6 : 3.4),
          range: high ? 13 : 9,
        });
      }
  },
};
/** Flat elliptical barrel over a room w wide: at(t) runs from the springing (0) to the crown (1); over(v) is its height v metres off the middle. */
export function barrel(w, h, spring) {
  const half = w / 2;
  const rise = h - spring - 0.05;
  return {
    sp: spring,
    half,
    at: (t) => [half * Math.cos((t * Math.PI) / 2), spring + rise * Math.sin((t * Math.PI) / 2)],
    over: (v) => spring + rise * Math.sqrt(Math.max(0, 1 - (v / half) ** 2)),
  };
}
/** Slim cast rib under a barrel, with a foliage of bolts at its foot. In a frame with x along the room and y up from the floor. o: x, w, h, spring,
 * d (0.16), tint */
export function barrelRib(b, o) {
  const c = barrel(o.w - 0.02, o.h, o.spring);
  const n = b.detail ? 14 : 9;
  const d = o.d || 0.16;
  const P = [];
  for (const s of [-1, 1])
    for (let i = 0; i <= n; i++) {
      const [x, y] = c.at(i / n);
      if (s < 0 || i < n) P.push([s * x, y]);
    }
  const left = P.slice(0, n + 1);
  const right = P.slice(n + 1).reverse();
  const line = [...left, ...right];
  b.at({ x: o.x, ry: -Math.PI / 2 }, () => {
    for (let i = 0; i + 1 < line.length; i++) {
      const [p, q] = [line[i], line[i + 1]];
      const u = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2 - c.sp + 0.001];
      section(
        b,
        'enamel',
        [p[0] * (1 - (d * 0.5) / c.half), p[1] - d * 0.5, 0],
        [q[0] * (1 - (d * 0.5) / c.half), q[1] - d * 0.5, 0],
        rect(0.12, d),
        { tint: o.tint || IRON, up: [u[0] / Math.hypot(...u), u[1] / Math.hypot(...u), 0], skip: [2], seg: 9 },
      );
    }
    for (const s of [-1, 1]) {
      b.box('enamel', { at: [s * (c.half - 0.1), c.sp - 0.3, 0], size: [0.2, 0.42, 0.2], tint: o.tint || IRON, bevel: 0.03 });
      b.box('brass', { at: [s * (c.half - 0.1), c.sp + 0.12, 0], size: [0.215, 0.03, 0.215], bevel: 0.008 });
    }
  });
}

// ---- platform furniture --------------------------------------------------------------------------------------------------------
/** Enamel station name on a wall. at = bottom centre. o: text, w (2.4), h (0.5) */
export function nameBoard(b, o) {
  const w = o.w || 2.4;
  const h = o.h || 0.5;
  b.at(place(o), () => {
    b.box('enamel', { at: [0, 0, 0.02], size: [w + 0.06, h + 0.06, 0.04], tint: IRON, bevel: 0.012, skip: 'z-' });
    sign(b, o.text || 'THE YOKE', { at: [0, 0.03, 0.0365], h, w, style: 'station' });
  });
}
/** Two-faced clock hanging from an iron scroll. at = point on the ceiling; the faces look along ±z. o: drop (0.8), r (0.3), light (2.5) */
export function stationClock(b, o) {
  const r = o.r || 0.3;
  const drop = o.drop ?? 0.8;
  b.at(place(o), () => {
    b.lathe('enamel', { at: [0, -0.06, 0], tint: IRON, seg: 12, profile: pairs([0.02, 0, 0.09, 0.03, 0.1, 0.06]) });
    b.cyl('enamel', { at: [0, -drop, 0], r: 0.016, h: drop, seg: 6, caps: false, tint: IRON });
    b.at({ y: -drop - r }, () => {
      for (const s of [1, -1])
        b.at({ ry: s > 0 ? 0 : Math.PI }, () => {
          b.lathe('brass', {
            rot: [Math.PI / 2, 0, 0],
            seg: 24,
            crease: 0.5,
            profile: pairs([r * 1.02, 0, r * 1.05, 0.07, r * 1.0, 0.1, r * 0.95, 0.09, r * 0.94, 0.07]),
          });
          b.screen({ at: [0, -r * 0.95, 0.072], size: [r * 1.9, r * 1.9], kind: 9, tint: 0xffe6b8, power: 5 });
        });
      if (o.light !== 0) b.light({ at: [0, -r - 0.2, 0], color: 0xffe6b8, power: o.light ?? 2.5, range: 6, size: r, noShadow: true });
      b.lathe('brass', { at: [0, -r * 1.05 - 0.06, 0], seg: 8, profile: pairs([0, 0, 0.022, 0.02, 0.012, 0.045, 0.03, 0.07]) });
    });
  });
}
/** Kiosk for tea, with its shutter down. Backs onto a wall. at = floor. o: w (2.4), h (2.5), d (1.1), text, note */
export function teaKiosk(b, o = {}) {
  const w = o.w || 2.4;
  const h = o.h || 2.5;
  const d = o.d || 1.1;
  b.at(place(o), () => {
    b.at({ z: d / 2 }, () => {
      const F = footprint(w, d, 0.16, 9, b.detail ? 4 : 2);
      hoop(b, 'rubber', F, 0, pairs([0.012, 0, 0.012, 0.11, 0, 0.13]), { tint: 'ink' });
      hoop(b, 'walnut', F, 0.12, pairs([0, 0, 0, 0.88]));
      hoop(b, 'brass', F, 0.3, pairs([0, 0, 0.012, 0.008, 0.012, 0.03, 0, 0.038]));
      hoop(b, 'walnut', F, 1.0, pairs([0, 0, 0.06, 0.015, 0.07, 0.04, 0.05, 0.055, -0.1, 0.055]));
      hoop(b, 'enamel', F, h - 0.52, pairs([-0.03, 0, 0.02, 0.02, 0.02, 0.42, 0.07, 0.47, 0.07, 0.52, -0.4, 0.52]), { tint: IRON });
    });
    // the shutter, with somebody's fingers' worth of light under it
    b.quad('corrugated', {
      tint: 'cream',
      p: trios([-w / 2 + 0.16, 1.1, d - 0.07, w / 2 - 0.16, 1.1, d - 0.07, w / 2 - 0.16, h - 0.5, d - 0.07, -w / 2 + 0.16, h - 0.5, d - 0.07]),
    });
    for (const s of [-1, 1])
      b.box('enamel', { at: [s * (w / 2 - 0.1), 1.05, d / 2], size: [0.18, h - 1.55, d - 0.12], tint: IRON, bevel: 0.03, skip: 'y- y+' });
    b.glow('box', { at: [0, 1.062, d - 0.09], size: [w - 0.4, 0.03, 0.03], tint: 0xffc47a, power: 3 });
    b.light({ at: [0, 1.12, d + 0.12], color: 0xffc47a, power: 1.6, range: 3, size: 0.8, noShadow: true });
    sign(b, o.text || 'TEA', { at: [0, h - 0.46, d + 0.0215], h: 0.36, w: Math.min(1.7, w - 0.5), style: 'paint', fg: '#ece2c9' });
    sign(b, o.note || 'BACK IN\nNINE SECONDS', { at: [0.2, 1.5, d - 0.066], rot: [0, 0, 0.05], h: 0.22, w: 0.5, style: 'note' });
    b.wall({ at: [0, 0, d / 2], size: [w, h, d], noBake: true });
    b.wall({ at: [0, 0.2, d / 2 - 0.2], size: [w - 0.5, h - 0.6, d - 0.7], ghost: true });
  });
}
/** Overhead running rail for a hanging tram, on brackets from the vault or ceiling. p, q = its ends. o: up (how far to the ceiling, 0.9), step
 * (3.6) */
export function tramRail(b, p, q, o = {}) {
  const L = Math.hypot(q[0] - p[0], q[2] - p[2]);
  const t = [(q[0] - p[0]) / L, 0, (q[2] - p[2]) / L];
  ibeam(b, p, q, { d: 0.34, w: 0.2, tint: IRON, seg: 2.4 });
  strut(b, 'steel', [p[0], p[1] - 0.185, p[2]], [q[0], q[1] - 0.185, q[2]], { w: 0.09, t: 0.03, seg: 2.4 });
  const n = Math.max(1, Math.round(L / (o.step || 3.6)));
  for (let i = 0; i <= n; i++) {
    const k = Math.min(L - 0.2, Math.max(0.2, (L * i) / n));
    const c = [p[0] + t[0] * k, p[1] + 0.17, p[2] + t[2] * k];
    b.box('enamel', { at: c, ry: Math.atan2(t[0], t[2]), size: [0.34, 0.05, 0.4], tint: IRON, bevel: 0.012 });
    section(b, 'enamel', c, [c[0], c[1] + (o.up ?? 0.9), c[2]], cShape(0.2, 0.12), { tint: IRON });
    bolts(b, ringPts([c[0], c[1] + 0.05, c[2]], 0.15, [0, 1, 0], 4, 0.785), [0, 1, 0], { r: 0.018 });
  }
}

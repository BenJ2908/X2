// Joinery shared by the working decks: straight sections, struts, rivets, girders, columns, stains and painted lanes.
// Everything takes (b, …) and works in the current frame. Functions marked "both" also accept a ModelBuilder.
import * as THREE from 'three';
import { ModelBuilder, PALETTE } from '../../builder.js';
import { SIGN_STYLES, FONTS } from '../../signs.js';
import { RECIPES } from '../../texgen.js';
import { makeRng, smooth, TAU } from '../../../core/util.js';

// ---- surfaces only the works use ------------------------------------------------------------------------
Object.assign(RECIPES, {
  // Glazed brick, English size, running bond. Every brick sits a hair out of true, so each one catches the lamp differently.
  brick: {
    tile: 1.5,
    relief: 0.007,
    body: `
    vec2 g = uv*vec2(6.0,18.0); float row = floor(g.y); g.x += mod(row,2.0)*.5; vec2 c = floor(g); c.x = floor(mod(c.x+.5,6.0)); vec2 f = fract(g)-.5;
    vec2 sz = vec2(.25,.0833); float d = box(f*sz, sz*.5 - vec2(.0062)) - .0032; float mortar = smoothstep(-.0010,.0016,d);
    float id = hash(c+11.0), id2 = hash(c*3.0+5.0); float big = fbm(uv, vec2(2.0),5), fine = fbm(uv, vec2(70.0),3), run = fbm(uv, vec2(26.0,2.0),4);
    float pool = smoothstep(-.016,-.002,d); float soot = smoothstep(.46,.84,big*.6+run*.4);
    s.alb = vec3(.82)*mix(.74,1.08,id)*mix(vec3(1.03,.99,.93),vec3(.95,1.0,1.03),id2)*mix(1.0,.84,pool)*mix(.97,1.03,fine);
    float chip = step(.86,id2)*smoothstep(.60,.65,fbm(uv+.3, vec2(34.0),3))*smoothstep(-.026,-.004,d); s.alb = mix(s.alb, vec3(.40,.19,.115), chip);
    s.alb = mix(s.alb, vec3(.19,.175,.155)*mix(.7,1.25,fine), mortar); s.alb *= mix(1.0,.66,soot);
    s.h = .74 - pool*.16 - mortar*.52 - chip*.16 + (id-.5)*.10 + (f.x*(id-.5) + f.y*(id2-.5)*.6)*.34 + fine*.02;
    s.r = mix(.11+fine*.09, .93, max(mortar,chip*.8)) + soot*.24; s.m = 0.0; s.ao = 1.0 - mortar*.5;`,
  },
  // Steel wires laid along a strand, crowns polished and hollows packed with grease.
  strand: {
    tile: 0.5,
    relief: 0.008,
    body: `
    float a = uv.x*9.0 + uv.y*2.0; float f = abs(fract(a)-.5)*2.0; float w = sqrt(max(0.0,1.0-f*f));
    float big = fbm(uv, vec2(2.0),5), fine = fbm(uv, vec2(60.0),3), run = fbm(uv, vec2(9.0,2.0),4);
    float grease = smoothstep(.44,.74,big*.55+run*.45);
    s.alb = mix(vec3(.055,.048,.042), vec3(.47,.455,.43), smoothstep(.15,.85,w))*mix(.8,1.12,fine);
    s.alb = mix(s.alb, vec3(.12,.092,.068), grease*.62);
    float rust = smoothstep(.66,.84,fbm(uv+.4,vec2(6.0),5)); s.alb = mix(s.alb, vec3(.30,.145,.07), rust*.5);
    s.h = w; s.r = mix(.36,.62,1.0-w) + grease*.12 + rust*.2; s.m = .88*(1.0-rust*.6); s.ao = mix(.35,1.0,w);`,
  },
  // Penny mosaic: five centimetre hexagons, the floor of every good swimming bath.
  mosaic: {
    tile: 1,
    relief: 0.003,
    body: `
    vec2 p = uv*vec2(20.0,24.0); float bd = 9.0; vec2 bi = vec2(0.0), bq = vec2(0.0);
    for (int k = 0; k < 2; k++) { float j = floor(p.y)+float(k); float off = .5*mod(j,2.0); float i = floor(p.x-off+.5);
    vec2 q = vec2((p.x-i-off)*.05, (p.y-j)*.0416667);
      vec2 a = abs(q); float d = max(a.x, a.x*.5+a.y*.866); if (d < bd) { bd = d; bi = floor(mod(vec2(i,j)+.5, vec2(20.0,24.0))); bq = q; } }
    float id = hash(bi+7.0), id2 = hash(bi*2.0+31.0); float grout = smoothstep(.0222,.0240,bd), pillow = smoothstep(.013,.0225,bd);
    float big = fbm(uv, vec2(3.0),5), fine = fbm(uv, vec2(50.0),3); float dirt = smoothstep(.48,.80,big);
    s.alb = vec3(.80,.795,.765)*mix(.84,1.06,id)*mix(.97,1.03,fine); s.alb = mix(s.alb, s.alb*vec3(.74,.70,.60), dirt*.7);
    s.alb = mix(s.alb, vec3(.20,.185,.16)*mix(.7,1.2,fine), grout);
    s.h = .8-pillow*.12-grout*.5+(id-.5)*.10+(bq.x*(id-.5)+bq.y*(id2-.5))*6.0; s.r = mix(.13+fine*.07+dirt*.14, .92, grout);
    s.m = 0.0; s.ao = 1.0-grout*.45;`,
  },
  // Woven wire, five centimetre squares. Alpha tested, like the grating.
  mesh: {
    tile: 0.8,
    relief: 0.012,
    alpha: true,
    body: `
    vec2 g = uv*16.0; vec2 c = floor(g); vec2 f = abs(fract(g)-.5); float wx = smoothstep(.375,.405,f.x), wy = smoothstep(.375,.405,f.y);
    float o = mod(c.x+c.y,2.0); float cx = sqrt(max(0.0,1.0-pow((.5-f.x)/.12,2.0))), cy = sqrt(max(0.0,1.0-pow((.5-f.y)/.12,2.0)));
    float fine = fbm(uv, vec2(60.0),3), big = fbm(uv, vec2(3.0),5);
    s.alb = vec3(.36,.355,.34)*mix(.75,1.15,fine)*mix(1.0,.72,big)*mix(.55,1.0,max(cx*wx,cy*wy)); s.h = max(cx*(o<.5?1.0:.6)*wx, cy*(o<.5?.6:1.0)*wy);
    s.r = .42+fine*.2; s.m = .85; s.ao = 1.0; s.a = max(wx,wy);`,
  },
});

export const isModel = (b) => b instanceof ModelBuilder;
const SWAP = {
  panel: 'enamel',
  tread: 'steel',
  strand: 'steel',
  corrugated: 'enamel',
  foam: 'felt',
  tile: 'enamel',
  brick: 'enamel',
  mosaic: 'enamel',
  grate: 'steel',
};
/** Material name that this builder can take: moving things have a shorter list. */
export const mat = (b, m) => (isModel(b) ? SWAP[m] || m : m);
/** A tint that looks the same on moving things as on the walls: static surfaces carry a texture that darkens them, models do not. */
export const tone = (b, tint, k = 0.62) => {
  if (!isModel(b)) return tint;
  const c = typeof tint === 'number' ? tint : (PALETTE[tint] ?? 0x808080);
  const f = (v) => Math.round(((v / 255) ** 2.2 * k) ** (1 / 2.2) * 255);
  return (f(c >> 16) << 16) | (f((c >> 8) & 255) << 8) | f(c & 255);
};

/** Flat list of numbers to [[x, y], …]. Keeps long profiles on one line. */
export const pairs = (a) => {
  const o = [];
  for (let i = 0; i < a.length; i += 2) o.push([a[i], a[i + 1]]);
  return o;
};
/** Flat list of numbers to [[x, y, z], …]. */
export const trios = (a) => {
  const o = [];
  for (let i = 0; i < a.length; i += 3) o.push([a[i], a[i + 1], a[i + 2]]);
  return o;
};
export const lerp3 = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t];
const sub = (p, q) => [p[0] - q[0], p[1] - q[1], p[2] - q[2]];
const cross = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]];
const norm = (p) => {
  const l = Math.hypot(...p) || 1;
  return [p[0] / l, p[1] / l, p[2] / l];
};

// ---- straight sections ------------------------------------------------------------------------------------
/** Rectangle, optionally with cut corners. For section(). */
export const rect = (w, h, c = 0) =>
  c
    ? pairs([
        -w / 2 + c,
        -h / 2,
        w / 2 - c,
        -h / 2,
        w / 2,
        -h / 2 + c,
        w / 2,
        h / 2 - c,
        w / 2 - c,
        h / 2,
        -w / 2 + c,
        h / 2,
        -w / 2,
        h / 2 - c,
        -w / 2,
        -h / 2 + c,
      ])
    : pairs([-w / 2, -h / 2, w / 2, -h / 2, w / 2, h / 2, -w / 2, h / 2]);
/** I-beam: d deep, w across the flanges. */
export const iShape = (d, w, tf = d * 0.09, tw = d * 0.06) => {
  const a = w / 2;
  const t = tw / 2;
  const h = d / 2;
  return pairs([-a, -h, a, -h, a, -h + tf, t, -h + tf, t, h - tf, a, h - tf, a, h, -a, h, -a, h - tf, -t, h - tf, -t, -h + tf, -a, -h + tf]);
};
/** Channel lying on its back: open side up. w across, d deep, wall t. */
export const cShape = (w, d, t = 0.02) => pairs([-w / 2, 0, w / 2, 0, w / 2, d, w / 2 - t, d, w / 2 - t, t, -w / 2 + t, t, -w / 2 + t, d, -w / 2, d]);

/** Both. A bar of constant section from p to q. shape: [[side, up], …] counter-clockwise looking along the bar.
 *  o: up (which way is up for the section), seg, caps, tint, gloss, smooth (round the corners' shading), skip:[edge numbers] */
export function section(b, m, p, q, shape, o = {}) {
  const t = norm(sub(q, p));
  const L = Math.hypot(...sub(q, p));
  const up = o.up || (Math.abs(t[1]) > 0.95 ? [0, 0, 1] : [0, 1, 0]);
  const s = norm(cross(t, up));
  const u = cross(s, t);
  const n = Math.max(1, Math.ceil(L / (o.seg ?? b.defaultSeg) - 0.001));
  const pos = [];
  const nor = [];
  const uv = [];
  const idx = [];
  const N = shape.length;
  const en = shape.map((a, i) => {
    const c = shape[(i + 1) % N];
    const l = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1;
    return [(c[1] - a[1]) / l, -(c[0] - a[0]) / l, l];
  });
  const put = (e, k, nn, v) => {
    const y = k * L;
    for (let i = 0; i < 3; i++) pos.push(p[i] + s[i] * e[0] + u[i] * e[1] + t[i] * y);
    for (let i = 0; i < 3; i++) nor.push(s[i] * nn[0] + u[i] * nn[1]);
    uv.push(y, v);
  };
  let run = 0;
  for (let i = 0; i < N; i++) {
    const a = shape[i];
    const c = shape[(i + 1) % N];
    const e = en[i];
    if (o.skip?.includes(i)) {
      run += e[2];
      continue;
    }
    let n0 = e;
    let n1 = e;
    if (o.smooth) {
      const w = en[(i + N - 1) % N];
      const x = en[(i + 1) % N];
      n0 = [e[0] + w[0], e[1] + w[1]];
      n1 = [e[0] + x[0], e[1] + x[1]];
    }
    const base = pos.length / 3;
    for (let k = 0; k <= n; k++) {
      put(a, k / n, n0, run);
      put(c, k / n, n1, run + e[2]);
    }
    for (let k = 0; k < n; k++) {
      const v = base + k * 2;
      idx.push(v, v + 2, v + 3, v, v + 3, v + 1);
    }
    run += e[2];
  }
  if (o.caps) {
    const tri = THREE.ShapeUtils.triangulateShape(
      shape.map((k) => new THREE.Vector2(k[0], k[1])),
      [],
    );
    for (const end of o.caps === 'end' ? [1] : o.caps === 'start' ? [0] : [0, 1]) {
      const base = pos.length / 3;
      for (const e of shape) {
        for (let i = 0; i < 3; i++) pos.push(p[i] + s[i] * e[0] + u[i] * e[1] + t[i] * L * end);
        nor.push(...t.map((v) => (end ? v : -v)));
        uv.push(e[0], e[1]);
      }
      for (const f of tri) end ? idx.push(base + f[0], base + f[2], base + f[1]) : idx.push(base + f[0], base + f[1], base + f[2]);
    }
  }
  return b.mesh(mat(b, m), { tint: o.tint, gloss: o.gloss, pos, nor, uv, idx });
}
/** Both. Flat bar between two points: w across, t thick, flat face toward `up`. Eight triangles. */
export const strut = (b, m, p, q, o = {}) => section(b, m, p, q, rect(o.w || 0.08, o.t || 0.02), { seg: 99, ...o });
/** Both. Round-shouldered bar: reads as bevelled for sixteen triangles. */
export const post = (b, m, p, q, o = {}) => {
  const w = o.w || 0.06;
  const t = o.t || w;
  return section(b, m, p, q, rect(w, t, Math.min(w, t) * 0.22), { smooth: true, seg: 3, ...o });
};
/** Both. I-beam from p to q. d deep, w wide. */
export const ibeam = (b, p, q, o = {}) => section(b, o.mat || 'enamel', p, q, iShape(o.d || 0.4, o.w || 0.2, o.tf, o.tw), { tint: 'oxide', ...o });

/** Both. A section swept along a polyline that lies in one plane (normal n), corners mitred and soft. shape: [[along n, outward], …] as for
 * section().
 *  Outward is to the right of travel when you look against n. o: tint, gloss, seg, caps */
export function bend(b, m, pts, n, shape, o = {}) {
  const N = norm(n);
  const seg = o.seg ?? b.defaultSeg;
  // cut long straights so that light can change along them
  const P = [pts[0]];
  for (let i = 1; i < pts.length; i++) {
    const k = Math.max(1, Math.ceil(Math.hypot(...sub(pts[i], pts[i - 1])) / seg - 0.001));
    for (let j = 1; j <= k; j++) P.push(lerp3(pts[i - 1], pts[i], j / k));
  }
  const T = P.slice(1).map((p, i) => norm(sub(p, P[i])));
  const U = T.map((t) => cross(N, t));
  const pos = [];
  const nor = [];
  const uv = [];
  const idx = [];
  const E = shape.length;
  const joint = P.map((p, i) => {
    const a = U[Math.max(0, i - 1)];
    const c = U[Math.min(T.length - 1, i)];
    const w = norm([a[0] + c[0], a[1] + c[1], a[2] + c[2]]);
    const k = 1 / Math.max(0.5, w[0] * a[0] + w[1] * a[1] + w[2] * a[2]);
    return { p, w, k };
  });
  const run = [0];
  for (let i = 1; i < P.length; i++) run.push(run[i - 1] + Math.hypot(...sub(P[i], P[i - 1])));
  let across = 0;
  for (let e = 0; e < E; e++) {
    const a = shape[e];
    const c = shape[(e + 1) % E];
    const l = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1;
    const en = [(c[1] - a[1]) / l, -(c[0] - a[0]) / l];
    if (o.skip?.includes(e)) {
      across += l;
      continue;
    }
    const base = pos.length / 3;
    joint.forEach((j, i) => {
      for (const [q, v] of [
        [a, across],
        [c, across + l],
      ]) {
        for (let x = 0; x < 3; x++) pos.push(j.p[x] + N[x] * q[0] + j.w[x] * q[1] * j.k);
        for (let x = 0; x < 3; x++) nor.push(N[x] * en[0] + j.w[x] * en[1]);
        uv.push(run[i], v);
      }
      if (i) {
        const v = base + i * 2 - 2;
        idx.push(v, v + 2, v + 3, v, v + 3, v + 1);
      }
    });
    across += l;
  }
  return b.mesh(mat(b, m), { tint: o.tint, gloss: o.gloss, pos, nor, uv, idx });
}
/** Points of an arc in the xy plane: centre [x, y], radius, from angle a to angle c (radians). z fixed. */
export const arc = (x, y, r, a, c, n, z = 0) =>
  Array.from({ length: n + 1 }, (_, i) => {
    const t = a + ((c - a) * i) / n;
    return [x + Math.cos(t) * r, y + Math.sin(t) * r, z];
  });

/** Typed card: every line fits, first line a little heavier. For notices, labels and jokes of more than one line. */
SIGN_STYLES.note = (g, w, h, t, o) => {
  g.fillStyle = o.bg || '#ece3cb';
  g.fillRect(0, 0, w, h);
  g.strokeStyle = 'rgba(60,45,30,.35)';
  g.lineWidth = Math.max(1, h * 0.012);
  g.strokeRect(h * 0.03, h * 0.03, w - h * 0.06, h - h * 0.06);
  const lines = String(t).split('\n');
  const font = (px) => `600 ${px}px ${FONTS.ui}`;
  g.font = font(100);
  const wide = Math.max(...lines.map((l) => g.measureText(l).width));
  const px = Math.min((h * 0.84) / (lines.length * 1.22), (w * 0.86 * 100) / wide);
  g.fillStyle = o.fg || '#26211b';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = font(px);
  lines.forEach((l, i) => g.fillText(l, w / 2, h / 2 + (i - (lines.length - 1) / 2) * px * 1.22));
};
/** Both. Soft body through elliptical rings [[y, rx, rz, cx, cz], …] from bottom to top: coats, sacks, cushions. o: seg (8), tint, gloss, at */
export function loft(b, m, rings, o = {}) {
  const n = o.seg || 8;
  const pos = [];
  const nor = [];
  const uv = [];
  const idx = [];
  rings.forEach(([y, rx, rz, cx = 0, cz = 0], i) => {
    const lo = rings[Math.max(0, i - 1)];
    const hi = rings[Math.min(rings.length - 1, i + 1)];
    for (let k = 0; k <= n; k++) {
      const a = (TAU * k) / n;
      const [s, c] = [Math.sin(a), Math.cos(a)];
      pos.push(cx + s * rx, y, cz + c * rz);
      const lean = ((hi[1] - lo[1]) * s * s + (hi[2] - lo[2]) * c * c) / (hi[0] - lo[0] || 1);
      const v = norm([s / Math.max(rx, 0.01), 0, c / Math.max(rz, 0.01)]);
      nor.push(...norm([v[0], -lean, v[2]]));
      uv.push((k / n) * (rx + rz) * 3, y);
      if (i && k) {
        const q = (i - 1) * (n + 1) + k - 1;
        idx.push(q, q + 1, q + n + 2, q, q + n + 2, q + n + 1);
      }
    }
  });
  return b.mesh(mat(b, m), { at: o.at, ry: o.ry, tint: o.tint, gloss: o.gloss, pos, nor, uv, idx });
}

// ---- small hardware ------------------------------------------------------------------------------------------
/** Both. Small ball for rail posts and finials, twelve triangles and a soft shine. */
export const ball = (b, m, at, r, o = {}) =>
  b.lathe(mat(b, m), { at, seg: o.seg || 6, crease: 1.7, tint: o.tint, profile: pairs([0, -r, r * 1.04, 0, 0, r]) });
/** Both. Domed rivets at these points, all facing n. Six triangles each (o.sides). */
export function rivets(b, pts, n, o = {}) {
  const r = o.r || 0.024;
  const h = o.h || r * 0.62;
  const N = norm(n);
  const a = norm(cross(Math.abs(N[1]) > 0.8 ? [1, 0, 0] : [0, 1, 0], N));
  const c = cross(N, a);
  const pos = [];
  const nor = [];
  const idx = [];
  const k = o.sides || 6;
  for (const p of pts) {
    const base = pos.length / 3;
    pos.push(p[0] + N[0] * h, p[1] + N[1] * h, p[2] + N[2] * h);
    nor.push(...N);
    for (let i = 0; i < k; i++) {
      const t = (TAU * i) / k + 0.3;
      const x = Math.cos(t);
      const y = Math.sin(t);
      const d = [a[0] * x + c[0] * y, a[1] * x + c[1] * y, a[2] * x + c[2] * y];
      pos.push(p[0] + d[0] * r, p[1] + d[1] * r, p[2] + d[2] * r);
      nor.push(...norm([d[0] + N[0] * 0.35, d[1] + N[1] * 0.35, d[2] + N[2] * 0.35]));
      idx.push(base, base + 1 + i, base + 1 + ((i + 1) % k));
    }
  }
  return b.mesh(o.mat || 'enamel', { tint: o.tint, gloss: o.gloss, pos, nor, idx });
}
/** Evenly spaced points from p to q, both ends included. */
export const spaced = (p, q, pitch) => {
  const n = Math.max(1, Math.round(Math.hypot(...sub(q, p)) / pitch));
  return Array.from({ length: n + 1 }, (_, i) => lerp3(p, q, i / n));
};
/** Points on a circle in the plane facing n. */
export const ringPts = (c, r, n, k, a0 = 0) => {
  const N = norm(n);
  const a = norm(cross(Math.abs(N[1]) > 0.8 ? [1, 0, 0] : [0, 1, 0], N));
  const e = cross(N, a);
  return Array.from({ length: k }, (_, i) => {
    const t = a0 + (TAU * i) / k;
    const x = Math.cos(t) * r;
    const y = Math.sin(t) * r;
    return [c[0] + a[0] * x + e[0] * y, c[1] + a[1] * x + e[1] * y, c[2] + a[2] * x + e[2] * y];
  });
};
/** Both. Six-sided bolt heads with a washer, facing +y of a frame turned to n. For things seen up close. */
export function bolts(b, pts, n, o = {}) {
  const r = o.r || 0.03;
  const N = norm(n);
  const rx = Math.acos(Math.max(-1, Math.min(1, N[1])));
  const ry = Math.atan2(N[0], N[2]);
  for (const p of pts)
    b.lathe(o.mat || 'steel', {
      at: p,
      rot: [rx, ry, 0],
      tint: o.tint,
      profile: pairs([r * 1.45, 0, r * 1.45, r * 0.2, r, r * 0.22, r, r * 0.85, r * 0.8, r, 0, r]),
      seg: 6,
      crease: 0.3,
    });
}
/** Both. Wheel or gear blank with teeth, lying flat (axis y). teeth: 'ratchet' | 'gear'. Origin at its underside. */
export function gear(b, m, o) {
  const { r, n, h } = o;
  const d = o.depth || r * 0.09;
  const pts = [];
  for (let i = 0; i < n; i++) {
    const a = (TAU * i) / n;
    const s = TAU / n;
    const ps =
      o.teeth === 'ratchet'
        ? [
            [a, r],
            [a + s * 0.1, r],
            [a + s * 0.94, r - d],
          ]
        : [
            [a, r - d],
            [a + s * 0.2, r - d],
            [a + s * 0.32, r],
            [a + s * 0.68, r],
            [a + s * 0.8, r - d],
          ];
    for (const [t, q] of ps) pts.push([Math.cos(t) * q, Math.sin(t) * q]);
  }
  return b.extrude(mat(b, m), {
    at: o.at,
    rot: o.rot ? o.rot : [-Math.PI / 2, 0, 0],
    shape: pts,
    d: h,
    bevel: o.bevel ?? 0.012,
    tint: o.tint,
    crease: 0.2,
    back: o.back,
    gloss: o.gloss,
  });
}
/** Both. Chain between two points, drawn as alternating flat links. Keep it short: 28 triangles a link. */
export function chain(b, p, q, o = {}) {
  const r = o.r || 0.045;
  const L = Math.hypot(...sub(q, p));
  const n = Math.max(1, Math.round(L / (r * 2.5)));
  const t = norm(sub(q, p));
  const a = norm(cross(t, Math.abs(t[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]));
  const c = cross(t, a);
  for (let i = 0; i < n; i++) {
    const m = lerp3(p, q, (i + 0.5) / n);
    const w = i % 2 ? a : c;
    const e = (L / n) * 0.62;
    for (const s of [-1, 1]) {
      const k = r * 0.62 * s;
      const x = [m[0] + w[0] * k, m[1] + w[1] * k, m[2] + w[2] * k];
      strut(b, o.mat || 'iron', [x[0] - t[0] * e, x[1] - t[1] * e, x[2] - t[2] * e], [x[0] + t[0] * e, x[1] + t[1] * e, x[2] + t[2] * e], {
        w: r * 0.42,
        t: r * 0.42,
        up: w,
        tint: o.tint || 'soot',
      });
    }
  }
}
/** Both. Twisted rope or cable from p to q; strands stand proud. Vertical runs only need p and q.
 *  o: r, strands (6), pitch (metres per turn), mat ('strand'), tint, mark (tint of one painted strand), seg (radians per ring) */
export function rope(b, p, q, o = {}) {
  const R = o.r || 0.05;
  const S = o.strands || 6;
  const t = norm(sub(q, p));
  const L = Math.hypot(...sub(q, p));
  const a = norm(cross(t, Math.abs(t[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]));
  const c = cross(t, a);
  const pitch = o.pitch || Math.max(R * 13, 1.2);
  const turns = L / pitch;
  const rings = Math.max(1, Math.ceil((turns * TAU) / (o.seg || 0.5)), Math.ceil(L / (o.step || 1.4)));
  const per = o.per || (b.detail || o.fine ? 4 : 3);
  const half = Math.PI / S;
  const rs = 1 / (1 + 1 / Math.sin(half));
  const rc = 1 - rs;
  const prof = [];
  for (let i = 0; i <= per; i++) {
    const f = -half * 0.985 + (2 * half * 0.985 * i) / per;
    const w = rc * Math.sin(f);
    const r = rc * Math.cos(f) + Math.sqrt(Math.max(0, rs * rs - w * w));
    // normal of the strand circle at this point
    const nx = r * Math.cos(f) - rc;
    const ny = r * Math.sin(f);
    const l = Math.hypot(nx, ny) || 1;
    prof.push([f, r * R, nx / l, ny / l, i / per]);
  }
  const lean = (TAU * R * 0.8) / pitch;
  for (let s = 0; s < S; s++) {
    const pos = [];
    const nor = [];
    const uv = [];
    const idx = [];
    for (let k = 0; k <= rings; k++) {
      const y = (k / rings) * L;
      const w = (TAU * s) / S + (y / pitch) * TAU * (o.left ? -1 : 1) + (o.phase || 0);
      for (const [f, r, nx, ny, v] of prof) {
        const g = w + f;
        const x = Math.cos(g) * r;
        const z = Math.sin(g) * r;
        for (let i = 0; i < 3; i++) pos.push(p[i] + a[i] * x + c[i] * z + t[i] * y);
        const mx = Math.cos(w) * nx - Math.sin(w) * ny;
        const mz = Math.sin(w) * nx + Math.cos(w) * ny;
        const lt = -ny * lean;
        nor.push(...norm([0, 1, 2].map((i) => a[i] * mx + c[i] * mz + t[i] * lt)));
        uv.push(v * (o.grain || 0.5), y);
      }
    }
    const W = prof.length;
    for (let k = 0; k < rings; k++)
      for (let i = 0; i < per; i++) {
        const v = k * W + i;
        idx.push(v, v + 1, v + W + 1, v, v + W + 1, v + W);
      }
    b.mesh(mat(b, o.mat || 'strand'), { tint: s === 0 && o.mark ? o.mark : o.tint, gloss: o.gloss, pos, nor, uv, idx });
  }
}

/** Both. Like b.mesh, with a brightness per vertex (o.shade, 0..1: dark in the folds, bright on the crowns) and, if you like, a gloss per vertex
 * (o.shine). */
export function shaded(b, m, o) {
  const k = b._begin(mat(b, m), o);
  const base = k.nv;
  const c = [b._cr, b._cg, b._cb];
  const n = o.pos.length / 3;
  for (let i = 0; i < n; i++) {
    if (o.shine) b._ca = Math.max(0, Math.min(255, o.shine[i] * 127.5));
    const s = Math.sqrt(o.shade[i]); // colours are kept as square roots
    b._cr = c[0] * s;
    b._cg = c[1] * s;
    b._cb = c[2] * s;
    b._v(
      k,
      o.pos[i * 3],
      o.pos[i * 3 + 1],
      o.pos[i * 3 + 2],
      o.nor[i * 3],
      o.nor[i * 3 + 1],
      o.nor[i * 3 + 2],
      o.uv ? o.uv[i * 2] : 0,
      o.uv ? o.uv[i * 2 + 1] : 0,
    );
  }
  [b._cr, b._cg, b._cb] = c;
  for (let i = 0; i < o.idx.length; i += 3) k.tri(base + o.idx[i], base + o.idx[i + 1], base + o.idx[i + 2]);
  b._end();
  return b;
}

/** Slow, soft noise over the floor plan, 0..1. */
export function patchy(x, z, k = 1) {
  const f = (a, c) => Math.sin(a * 0.71 * k + 1.3 * Math.sin(c * 0.43 * k + 0.7)) + Math.sin(c * 0.83 * k + 1.7 * Math.sin(a * 0.31 * k + 2.1));
  return 0.5 + 0.17 * f(x, z) + 0.08 * f(z * 2.3 + 4, x * 2.1 - 7);
}
/** Flat floor with wet places in it: dull where dry, a mirror where not. Same frame as slab(). o: tint, gloss (1 dry), wet (0..1 share of the
 * floor, or a function (x, z) giving 0..1), seg */
export function wetSlab(b, m, x0, x1, z0, z1, y, o = {}) {
  const seg = o.seg || b.defaultSeg;
  const nu = Math.max(1, Math.round((x1 - x0) / seg));
  const nv = Math.max(1, Math.round((z1 - z0) / seg));
  const share = o.wet ?? 0.5;
  const wet = typeof share === 'function' ? share : (x, z) => smooth((patchy(x, z) - (0.86 - share * 0.72)) / 0.16);
  const g = { pos: [], nor: [], uv: [], idx: [], shade: [], shine: [] };
  for (let j = 0; j <= nv; j++)
    for (let i = 0; i <= nu; i++) {
      const x = x0 + ((x1 - x0) * i) / nu;
      const z = z1 + ((z0 - z1) * j) / nv;
      const w = wet(x, z);
      g.pos.push(x, y, z);
      g.nor.push(0, 1, 0);
      g.uv.push(x, -z);
      g.shade.push(1 - 0.34 * w);
      g.shine.push((o.gloss ?? 1) * (1 - w) + 0.12 * w);
      if (i && j) {
        const v = j * (nu + 1) + i;
        g.idx.push(v - nu - 2, v - nu - 1, v, v - nu - 2, v, v - 1);
      }
    }
  return shaded(b, m, { ...g, tint: o.tint });
}

// ---- solid things ------------------------------------------------------------------------------------------------
/** Collider for something whose visible surface is inside the box: you bump into the box, but the shadow comes from a smaller core, so the
 *  outside of the thing stays lit. o: like b.wall, plus core (metres taken off each side and the top, 0.25) */
export function bulk(b, o) {
  b.wall({ ...o, noBake: true });
  const c = o.core ?? 0.25;
  const [w, h, d] = o.size;
  if (Math.min(w, d) > c * 2 + 0.12 && h > c + 0.1) b.wall({ ...o, size: [w - c * 2, h - c, d - c * 2], ghost: true });
}

// ---- stains, paint, chalk ---------------------------------------------------------------------------------------
const rnd = makeRng(77);
/** Wear and paint drawn into the sign atlas. t: one of the keys of WEAR. */
const WEAR = {
  /** Rust or damp running down from a fixing. */
  runs(g, w, h, o) {
    const n = Math.max(3, Math.round(w / 9));
    for (let i = 0; i < n; i++) {
      const x = w * (0.08 + 0.84 * rnd());
      const l = h * (0.25 + 0.72 * rnd() * rnd());
      const k = w * (0.02 + 0.05 * rnd());
      const s = g.createLinearGradient(0, 0, 0, l);
      s.addColorStop(0, o.fg);
      s.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = s;
      g.globalAlpha = 0.25 + 0.45 * rnd();
      g.beginPath();
      g.moveTo(x - k, 0);
      g.quadraticCurveTo(x - k * 0.6, l * 0.6, x, l);
      g.quadraticCurveTo(x + k * 0.6, l * 0.6, x + k, 0);
      g.fill();
    }
  },
  /** Soft-edged blot: oil, tea, damp. */
  blot(g, w, h, o) {
    for (let i = 0; i < 16; i++) {
      const a = rnd() * 7;
      const d = rnd() * 0.24;
      const r = Math.min(w, h) * (0.12 + 0.17 * rnd());
      const x = w * (0.5 + Math.cos(a) * d);
      const y = h * (0.5 + Math.sin(a) * d);
      const s = g.createRadialGradient(x, y, r * 0.4, x, y, r);
      s.addColorStop(0, o.fg);
      s.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = s;
      g.globalAlpha = 0.5;
      g.fillRect(0, 0, w, h);
    }
  },
  /** Standing water: a clear shape with a darker shore. */
  wet(g, w, h, o) {
    const path = () => {
      g.beginPath();
      const n = 14;
      const k = Array.from({ length: n }, () => 0.62 + 0.34 * rnd());
      const at = (i) => {
        const a = (i / n) * Math.PI * 2;
        return [w * (0.5 + 0.49 * Math.cos(a) * k[i % n]), h * (0.5 + 0.49 * Math.sin(a) * k[i % n])];
      };
      const mid = (i) => at(i).map((v, q) => (v + at(i + 1)[q]) / 2);
      g.moveTo(...mid(0));
      for (let i = 1; i <= n; i++) g.quadraticCurveTo(...at(i), ...mid(i));
      g.closePath();
    };
    path();
    g.fillStyle = o.fg;
    g.globalAlpha = 0.34;
    g.fill();
    g.strokeStyle = o.fg;
    g.lineWidth = Math.max(1, h * 0.03);
    g.globalAlpha = 0.3;
    g.stroke();
  },
  /** Where hands go: a band of grubby smears, thickest in the middle. */
  hands(g, w, h, o) {
    g.fillStyle = o.fg;
    for (let i = 0; i < 70; i++) {
      const x = w * rnd();
      const y = h * (0.5 + (rnd() - 0.5) * 0.7 * (0.4 + rnd()));
      const r = h * (0.05 + 0.13 * rnd());
      const s = g.createRadialGradient(x, y, 0, x, y, r);
      s.addColorStop(0, o.fg);
      s.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = s;
      g.globalAlpha = 0.1 + 0.2 * rnd();
      g.fillRect(x - r, y - r, r * 2, r * 2);
    }
  },
  /** Boot scuffs and trolley marks low on a wall or on a floor. */
  scuffs(g, w, h, o) {
    g.strokeStyle = o.fg;
    for (let i = 0; i < 26; i++) {
      const x = w * rnd();
      const y = h * (0.15 + 0.8 * rnd());
      g.globalAlpha = 0.18 + 0.4 * rnd();
      g.lineWidth = 0.6 + rnd() * h * 0.035;
      g.beginPath();
      g.moveTo(x, y);
      g.quadraticCurveTo(x + w * 0.09 * (rnd() - 0.3), y - h * 0.12 * rnd(), x + w * 0.2 * (rnd() - 0.25), y - h * 0.1 * rnd());
      g.stroke();
    }
  },
  /** Shift tallies in chalk. */
  tally(g, w, h, o) {
    g.strokeStyle = o.fg;
    g.lineCap = 'round';
    g.lineWidth = Math.max(1, h * 0.035);
    const rows = Math.max(1, Math.round((h / w) * 4));
    for (let r = 0; r < rows; r++)
      for (let k = 0; k < 4; k++) {
        const x = w * (0.04 + k * 0.245);
        const y = (h * (r + 0.14)) / rows;
        const e = (h / rows) * 0.66;
        const n = r === rows - 1 && k > 1 ? (k === 2 ? 3 : 0) : 5;
        g.globalAlpha = 0.6 + 0.3 * rnd();
        for (let i = 0; i < Math.min(4, n); i++) {
          const q = x + w * 0.038 * i + rnd() * 2;
          g.beginPath();
          g.moveTo(q, y + rnd() * 2);
          g.lineTo(q + rnd() * 3 - 1.5, y + e);
          g.stroke();
        }
        if (n > 4) {
          g.beginPath();
          g.moveTo(x - w * 0.02, y + e * 0.8);
          g.lineTo(x + w * 0.145, y + e * 0.15);
          g.stroke();
        }
      }
  },
  /** Handwriting in chalk; o.text. */
  chalk(g, w, h, o) {
    const L = String(o.text).split('\n');
    const s = (h * 0.84) / L.length;
    g.fillStyle = o.fg;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = `italic 500 ${s}px ${FONTS.ui}`;
    L.forEach((l, i) => {
      g.save();
      g.translate(w / 2, (h * (i + 0.5)) / L.length);
      g.rotate((rnd() - 0.5) * 0.05);
      g.globalAlpha = 0.86;
      g.fillText(l, 0, 0, w * 0.95);
      g.restore();
    });
    g.globalCompositeOperation = 'destination-out';
    g.globalAlpha = 0.5;
    for (let i = 0; i < (w * h) / 26; i++) g.fillRect(rnd() * w, rnd() * h, 1.2, 1.2);
  },
};
SIGN_STYLES.wear = (g, w, h, t, o) => WEAR[t.split('|')[0]](g, w, h, { fg: '#2a1a10', text: t.split('|')[1] || '', ...o });

const WEAR_INK = { runs: '#5a2c14', blot: '#0f0d0b', wet: '#1c2423', hands: '#241a12', scuffs: '#15120f', tally: '#efe8d8', chalk: '#efe8d8' };
/** A mark somebody left. kind: runs | blot | wet | hands | scuffs | tally | chalk. Stands on +z like a sign; flat:true lays it on the floor.
 *  o: at, ry, w, h, fg, text (chalk), gloss (0.1 makes a blot look wet), v (pick another drawing) */
export function wear(b, kind, o) {
  if (isModel(b)) return b;
  const w = o.w || 1;
  const h = o.h || 0.6;
  const text = kind === 'chalk' ? `chalk|${o.text}` : `${kind}|${o.v || 0}`;
  // one drawing per kind serves every size, so the atlas stays small
  const [aw, ah] = kind === 'chalk' ? [w, h] : [0.9, Math.min(1.4, Math.max(0.35, (0.9 * h) / w))];
  const uv = b.signs.region(text, 'wear', aw, +ah.toFixed(1), { fg: o.fg || WEAR_INK[kind], px: kind === 'chalk' ? 220 : 110 });
  const e = o.flat ? 0.005 : 0;
  const z = o.flat ? 0 : (o.z ?? 0.003);
  const p = o.flat
    ? trios([-w / 2, e, h / 2, w / 2, e, h / 2, w / 2, e, -h / 2, -w / 2, e, -h / 2])
    : trios([-w / 2, 0, z, w / 2, 0, z, w / 2, h, z, -w / 2, h, z]);
  return b.quad('decal', { at: o.at, ry: o.ry, rot: o.rot, gloss: o.gloss ?? 1.2, tint: o.tint, p, uv01: uv });
}

/** Lettering wrapped round something cylindrical. at = on the axis, at the bottom of the lettering; ry = the way it faces. o: r, h, w (measured
 * round the curve), style … */
export function curvedSign(b, text, o) {
  if (isModel(b)) return b;
  const h = o.h || 0.2;
  const w = o.w || h * (0.55 * String(text).length + 0.6);
  const uv = b.signs.region(text, o.style || 'stencil', w, h, o);
  const n = Math.max(2, Math.ceil(w / o.r / 0.22));
  const pos = [];
  const nor = [];
  const t = [];
  const idx = [];
  for (let i = 0; i <= n; i++) {
    const a = (i / n - 0.5) * (w / o.r);
    const x = Math.sin(a);
    const z = Math.cos(a);
    const u = uv[0] + ((uv[2] - uv[0]) * i) / n;
    const r = o.r + 0.004;
    const r1 = (o.r1 ?? o.r) + 0.004;
    pos.push(x * r, 0, z * r, x * r1, h, z * r1);
    nor.push(x, 0, z, x, 0, z);
    t.push(u, uv[1], u, uv[3]);
    if (i) idx.push(i * 2 - 2, i * 2, i * 2 + 1, i * 2 - 2, i * 2 + 1, i * 2 - 1);
  }
  return b.mesh('decal', { at: o.at, ry: o.ry, rot: o.rot, gloss: o.gloss ?? 1, pos, nor, uv: t, idx, rawUV: true });
}

/** Painted line on a floor through [[x, z], …] at height y. Split finely so that it takes the same light as the floor. */
export function lane(b, pts, o = {}) {
  const w = o.w || 0.12;
  const y = (o.y || 0) + 0.005;
  const style = o.hazard ? 'hazard' : 'line';
  const uv = b.signs.region('', style, 2.4, o.hazard ? 0.3 : 0.14, { fg: o.fg || '#ece2c9', px: 90 });
  for (let i = 0; i < pts.length - (o.loop ? 0 : 1); i++) {
    const p = pts[i];
    const q = pts[(i + 1) % pts.length];
    const L = Math.hypot(q[0] - p[0], q[1] - p[1]);
    if (L < 0.01) continue;
    const d = [(q[0] - p[0]) / L, (q[1] - p[1]) / L];
    const s = [-d[1] * (w / 2), d[0] * (w / 2)];
    const e = o.butt ? 0 : w / 2;
    const n = Math.max(1, Math.round((L + e * 2) / (o.hazard ? w * 8 : 2.4)));
    for (let k = 0; k < n; k++) {
      const a = -e + ((L + e * 2) * k) / n;
      const c = -e + ((L + e * 2) * (k + 1)) / n;
      const A = [p[0] + d[0] * a, p[1] + d[1] * a];
      const C = [p[0] + d[0] * c, p[1] + d[1] * c];
      b.quad('decal', {
        gloss: 1.1,
        p: [
          [A[0] + s[0], y, A[1] + s[1]],
          [C[0] + s[0], y, C[1] + s[1]],
          [C[0] - s[0], y, C[1] - s[1]],
          [A[0] - s[0], y, A[1] - s[1]],
        ],
        uv01: uv,
        nu: Math.max(1, Math.ceil((c - a) / b.defaultSeg)),
        nv: 1,
      });
    }
  }
}

// ---- floors ---------------------------------------------------------------------------------------------------------
/** Rectangle of floor at height y, seen from above. */
export const slab = (b, m, x0, x1, z0, z1, y, o = {}) =>
  b.quad(m, {
    p: [
      [x0, y, z1],
      [x1, y, z1],
      [x1, y, z0],
      [x0, y, z0],
    ],
    ...o,
  });
/** What is left of rectangle [x0, z0, x1, z1] once the holes are cut out of it: a list of rectangles. */
export function cutRects(r, holes = []) {
  let list = [r];
  for (const h of holes) {
    const next = [];
    for (const q of list) {
      const x0 = Math.max(q[0], h[0]);
      const x1 = Math.min(q[2], h[2]);
      const z0 = Math.max(q[1], h[1]);
      const z1 = Math.min(q[3], h[3]);
      if (x0 >= x1 || z0 >= z1) {
        next.push(q);
        continue;
      }
      if (q[1] < z0) next.push([q[0], q[1], q[2], z0]);
      if (z1 < q[3]) next.push([q[0], z1, q[2], q[3]]);
      if (q[0] < x0) next.push([q[0], z0, x0, z1]);
      if (x1 < q[2]) next.push([x1, z0, q[2], z1]);
    }
    list = next;
  }
  return list.filter((q) => q[2] - q[0] >= 0.01 && q[3] - q[1] >= 0.01);
}
/** Floor with rectangular holes [[x0, z0, x1, z1], …]; also adds the colliders unless solid:false. */
export function floorWithHoles(b, m, r, holes, y, o = {}) {
  const list = cutRects(r, holes);
  for (const q of list) {
    slab(b, m, q[0], q[2], q[1], q[3], y, o);
    if (o.solid !== false)
      b.wall({ at: [(q[0] + q[2]) / 2, y - 0.4, (q[1] + q[3]) / 2], size: [q[2] - q[0], 0.4, q[3] - q[1]], surf: o.surf || 'metal' });
  }
  return list;
}
/** Invisible slope to walk up, its surface running from p (foot, middle) to q (top, middle), w wide. People's feet climb 0.14 m and no more, so
 * every step higher than that needs one. o: surf, over (0.05: how far it goes on at both ends) */
export function ramp(b, p, q, w, o = {}) {
  const [dx, dy, dz] = sub(q, p);
  const flat = Math.hypot(dx, dz);
  const e = o.over ?? 0.05;
  b.at({ x: p[0], y: p[1], z: p[2], ry: Math.atan2(dx, dz), rx: -Math.atan2(dy, flat) }, () => {
    const L = Math.hypot(flat, dy);
    b.wall({ at: [0, -0.1, L / 2], size: [w, 0.1, L + e * 2], surf: o.surf || 'metal', noBake: true });
  });
}

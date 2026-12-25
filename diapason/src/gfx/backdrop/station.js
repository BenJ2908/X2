// The Diapason itself: two tines sixty kilometres long, the bend that joins them, and the handle behind.
// One unit is a hundred metres. Tines run from z = 0 (the root) to z = -600 (the tips), either side of x = 0.
import * as THREE from 'three';
import { makeRng } from '../../core/util.js';
import { Geo, K, M, seenAlso, seenFirst } from './geo.js';
import { DISTRICTS, cityMaterial } from './citymat.js';
import { bracketGeometry, couplerGeometry, hammerGeometry, keywork, makeBlocks, pipework, sortBlocks } from './works.js';
import { LAMP, Lamps, Wires, sag, traffic } from './lights.js';
import { furniture, softPath, tramline } from './rides.js';

export const HALF_GAP = 20; // four kilometres, wall to wall
export const TINE = 24; // thick and tall
export const MID = HALF_GAP + TINE / 2; // centre line of a tine
const H = TINE / 2;
const BEND_R = MID;

// Views from inside the fork foreshorten it a little, so the tips stand wide enough apart to frame the moon.
// Everything below is laid out from these four, set by setLength().
export let LEN = 600;
export let PATH_LEN = 0;
export let RIBS = [];
export function setLength(len) {
  LEN = len;
  PATH_LEN = LEN * 2 + Math.PI * BEND_R;
  // ribs are spaced like the frets of a lute, closing up toward the tips
  RIBS = [];
  for (let k = 0; k <= 26; k++) {
    const z = -LEN * (1 - Math.pow(2, -k / 12)) * 1.06;
    if (z > -LEN + 14) RIBS.push(z);
  }
}
setLength(600);

/** The centre line of the bent bar. s = 0 at the left tip, runs round the bend, ends at the right tip. */
export function along(s) {
  // returns centre x,z, the unit vector w that points into the Gap, and the unit direction of travel t
  if (s <= LEN) return { x: -MID, z: s - LEN, w: [1, 0], t: [0, 1] };
  if (s >= PATH_LEN - LEN) return { x: MID, z: -(s - (PATH_LEN - LEN)), w: [-1, 0], t: [0, -1] };
  const a = (s - LEN) / BEND_R; // 0..PI
  return { x: -Math.cos(a) * MID, z: Math.sin(a) * MID, w: [Math.cos(a), -Math.sin(a)], t: [Math.sin(a), Math.cos(a)] };
}
/** Place a piece built in (a = away from the Gap, y, along the bar) coordinates at distance s along the bar. */
export function setAt(s, line = along) {
  const c = line(s);
  return (a, y, q) => [c.x - c.w[0] * a + c.t[0] * q, y, c.z - c.w[1] * a + c.t[1] * q];
}

const bulge = (y, k = 3) => H + k * (1 - (y / H) * (y / H));

/** Height of the roof of a tine, a units outward from its middle. */
const deck = (a) => (Math.abs(a) < 2.2 ? H + 1.5 : a < 0 ? H + 0.35 : H + 0.5 - (a - 2.6) * 0.085);

/** Heights of the balconies (mirrored above and below the avenue) and how far back each one stands. */
export function tiers(kind) {
  const Y = kind === 'fine' ? [10.7, 9.5, 8.2, 6.9, 5.6, 4.3, 3.0, 1.5] : kind === 'broad' ? [10.6, 7.0, 3.6, 1.3] : [10.7, 8.5, 6.5, 4.6, 2.9, 1.4];
  return { Y, R: Y.map((_, i) => (i ? 0.5 + 3.4 * Math.pow(i / (Y.length - 1), 0.8) : 0)) };
}

/**
 * Cross-section of the bar as a loop of [a, y, kind, extra], counter-clockwise with the Gap on the left.
 * The Gap side is a theatre: balconies stepping back to a deep lit avenue in the middle. The far side is a curved hull.
 */
export function section(kind) {
  const p = [];
  const add = (a, y, k, e = 0) => p.push([a, y, k, e]);
  const top = (sgn) => {
    // deck, inner lip to outer shoulder (or back again for the top)
    const d = [
      [-H + 0.7, H, K.bone],
      [-H + 2.2, H, K.plate],
      [-H + 2.2, H - 0.7, K.dark],
      [-H + 4.6, H - 0.7, K.dark],
      [-H + 4.6, H + 0.2, K.plate],
      [-2.6, H + 0.5, K.bone],
      [-2.2, H + 1.5, K.plate],
      [2.2, H + 1.5, K.bone],
      [2.6, H + 0.5, K.plate],
      [H - 2.4, H - 0.1, K.plate],
    ];
    if (sgn < 0) for (const q of d) add(q[0], -q[1], q[2]);
    else for (let i = d.length - 1; i >= 0; i--) add(d[i][0], d[i][1], i ? d[i - 1][2] : K.bone);
  };
  top(-1);
  // hull side, a shallow curve in overlapping plates
  const n = 9;
  for (let i = 0; i <= n; i++) {
    const y = -H + 0.7 + ((TINE - 1.4) * i) / n;
    add(bulge(y), y, i === 4 ? K.bone : K.plate);
  }
  top(1);
  add(-H, H - 0.7, K.bone);
  // Gap side, from the top down: hanging galleries, avenue, terraces
  const { Y, R } = tiers(kind);
  if (kind === 'case') {
    // an organ case: one tall shallow bay, filled with pipes by pipework()
    add(-H, 10.4, K.dark);
    add(-H + 2.6, 10.4, K.dark);
    add(-H + 2.6, 1.5, K.dark);
    add(-H + 6.4, 1.5, K.facade, 300);
    add(-H + 6.4, -1.5, K.street, 380);
    add(-H + 2.6, -1.5, K.dark);
    add(-H + 2.6, -10.4, K.street, 260);
    add(-H, -10.4, K.bone);
    add(-H, -H + 0.7, K.bone);
    return p;
  }
  for (let i = 0; i < Y.length; i++) {
    const next = i < Y.length - 1 ? R[i + 1] : 6.4;
    add(-H + R[i], Y[i], K.dark);
    add(-H + next, Y[i], K.facade, (Y[i] - (Y[i + 1] ?? -Y[i])) * M);
  }
  for (let i = Y.length - 1; i >= 0; i--) {
    const inner = i < Y.length - 1 ? R[i + 1] : 6.4;
    add(-H + inner, -Y[i], K.street, (inner - R[i]) * M);
    add(-H + R[i], -Y[i], i ? K.facade : K.bone, i ? (Y[i - 1] - Y[i]) * M : 0);
  }
  add(-H, -H + 0.7, K.bone);
  return p;
}

/** Push a section along the bar from s0 to s1. */
export function sweep(g, sec, s0, s1, steps, district, rng, grow = () => 1, line = along) {
  const n = sec.length;
  const pts = [];
  for (let i = 0; i <= steps; i++) {
    const s = s0 + ((s1 - s0) * i) / steps;
    pts.push([line(s), s, grow(s)]);
  }
  for (let j = 0; j < n; j++) {
    const A = sec[j];
    const B = sec[(j + 1) % n];
    const da = B[0] - A[0];
    const dy = B[1] - A[1];
    const l = Math.hypot(da, dy);
    if (l < 1e-4) continue;
    const na = dy / l;
    const ny = -da / l;
    // heights are measured up from the foot of a wall, widths out from the edge of a street
    const up = Math.abs(dy) > Math.abs(da) ? dy > 0 : da > 0;
    const v0 = up ? 0 : l * M;
    const v1 = up ? l * M : 0;
    g.paint(A[2], district, rng(), A[3]);
    const base = g.nv;
    for (const [c, s, k] of pts) {
      const q = (a, y) => [c.x - c.w[0] * (a > 0 ? a * k : a), y * (a > 0 ? 1 + (k - 1) * 0.35 : 1), c.z - c.w[1] * (a > 0 ? a * k : a)];
      const nn = [-c.w[0] * na, ny, -c.w[1] * na];
      g.v(q(A[0], A[1]), nn, s * M, v0);
      g.v(q(B[0], B[1]), nn, s * M, v1);
    }
    for (let i = 0; i < steps; i++) {
      const q = base + i * 2;
      g.tri(q, q + 2, q + 3);
      g.tri(q, q + 3, q + 1);
    }
  }
}

/**
 * One rib: a moulded ring clasped round the bar, with an arch left for the avenue.
 * arch, back: in how many steps the arch and the side away from the Gap are drawn; back: 0 leaves that side flat.
 */
export function rib(g, s, w, out, district, rng, line = along, { arch = 12, back = 6 } = {}) {
  const ring = (o, y) => {
    const p = [];
    const a0 = -H - o;
    p.push([a0 + 0.8, -H - y, K.bone], [H - 1.4, -H - y, K.plate]);
    for (let i = 0; back && i <= back; i++) {
      const t = -H + 0.4 + ((TINE - 0.8) * i) / back;
      p.push([bulge(t) + o * 0.9, t * (1 + (y / H) * 0.8), K.plate]);
    }
    p.push([H - 1.4, H + y, K.bone], [a0 + 0.8, H + y, K.bone], [a0, H + y - 0.9, K.facade, 800]);
    // the arch over the avenue, drawn like the waist of a violin
    for (let i = 0; i <= arch; i++) {
      const t = (i / arch) * Math.PI;
      p.push([a0 + 4.9 * Math.pow(Math.max(0, Math.sin(t)), 0.72), 3.15 * Math.cos(t), i === arch ? K.facade : K.brass, 800]);
    }
    p.push([a0, -H - y + 0.9, K.bone]);
    return p;
  };
  const f = new Geo();
  const place = setAt(s, line);
  f.paint(K.plate, district, rng(), 0);
  // prism() pushes along z, which here means along the bar
  f.prism(ring(out, out * 0.75), -w / 2, w / 2, { capKind: K.facade });
  f.prism(ring(out + 0.5, out * 0.75 + 0.45), -w * 0.22, w * 0.22, { capKind: K.bone });
  // (away from the Gap, up, along the bar) is a left-handed set, so faces turn over on the way
  g.copy(f, place, true);
}

const districtOf = (side, z) => (side < 0 ? 0 : DISTRICTS / 2) + Math.min(DISTRICTS / 2 - 1, Math.floor((-z / LEN) * (DISTRICTS / 2)));

/**
 * Everything that is one solid piece: bar, ribs, pipes, keywork, tips, handle. Also returns the bays between ribs.
 * near: 1 when only the right-hand tine's back can be seen, so the other one goes without its keywork. inside: whether the
 * Gap can be seen into at all. off(z): on a slow machine, how far from there the nearest eye will ever be: what is far off gets
 * less made of it.
 */
export function hullGeometry(q = 1, { outside = true, bare = null, near = 0, inside = true, off } = {}) {
  const lean = !!off;
  const g = new Geo();
  const rng = makeRng('hull');
  const order = ['fine', 'terraces', 'case', 'broad', 'case', 'terraces', 'fine', 'case', 'terraces', 'broad'];
  const secs = Object.fromEntries(['fine', 'terraces', 'broad', 'case'].map((k) => [k, section(k)]));
  const bays = [];
  const bay = (kind, s0, s1, district, far, side) => {
    const b = { kind, s0, s1, district, far, side, tiers: tiers(kind), put: (a, y, o, s) => setAt(s)(a, y, o), dirs: along };
    bays.push(b);
    return b;
  };
  for (const side of [-1, 1]) {
    for (let i = 0; i < RIBS.length; i++) {
      const z0 = RIBS[i];
      const z1 = i + 1 < RIBS.length ? RIBS[i + 1] : -LEN;
      const d = districtOf(side, (z0 + z1) / 2);
      const s = (z) => (side < 0 ? LEN + z : PATH_LEN - LEN - z);
      const kind = i === 0 ? 'fine' : order[(i + (side > 0 ? 3 : 0)) % order.length];
      const [a, b] = [Math.min(s(z0), s(z1)), Math.max(s(z0), s(z1))];
      sweep(g, secs[kind], a, b, 1, d, rng);
      bay(kind, a, b, d, i / RIBS.length, side);
      const t = 1 - (0.5 * i) / RIBS.length;
      const far = lean ? off(z0) : 0;
      // the arches stay round: the strike console looks at the tips through a long lens
      const plain = { arch: inside && far < 40 ? 12 : 10, back: !outside ? 0 : far > 40 ? 3 : 6 };
      const within = bare && side > 0 && Math.abs(z0 - bare) < 1; // Watch Four walks about inside this one: from its edge it is a wall
      if (!within) rib(g, s(z0), (i ? 2.6 : 3.4) * t, (i ? 1.5 : 1.9) * t, d, rng, along, lean ? plain : undefined);
      if (kind === 'case' && inside) pipework(g, [2, b - a - 2], setAt(a), d, rng, q && i < 8 ? 1 : 0, far > 130 ? 2 : far > 30 ? 1 : 0);
      const cleared = bare && side > 0 && z0 > bare && z1 < bare; // the battery's own stretch of roof is the level's to furnish
      if (outside && i && i < 20 && side >= near && !cleared) keywork(g, 1.6, b - a - 1.6, setAt(a), d, rng, q && i < 6 ? 1 : 0);
    }
  }
  // the bend: swells outward like the shoulder of a real fork
  const round = (s) => 1 + 0.34 * Math.sin(((s - LEN) / (PATH_LEN - 2 * LEN)) * Math.PI);
  const n = q ? 9 : 7;
  for (let i = 0; i < n; i++) {
    const a = LEN + ((PATH_LEN - 2 * LEN) * i) / n;
    const b = LEN + ((PATH_LEN - 2 * LEN) * (i + 1)) / n;
    const d = i < n / 2 ? 0 : DISTRICTS / 2;
    sweep(g, secs.fine, a, b, 3, d, rng, round);
    bay('fine', a, b, d, 0, 0);
  }
  tips(g, rng);
  handle(g, rng, q);
  return { g, bays };
}

function tips(g, rng) {
  for (const side of [-1, 1]) {
    const s = side < 0 ? 0 : PATH_LEN;
    const out = side < 0 ? -1 : 1; // which way along the path is off the end
    const f = new Geo();
    const d = side < 0 ? 7 : 15;
    const cap = (k, l0, l1, kind, capKind) => {
      // simplified outline: the four corners rounded, following the hull curve
      const r = [];
      r.push([-H * k, -H * k + 1.4], [-H * k + 1.4, -H * k]);
      r.push([H * k - 1.4, -H * k]);
      for (let i = 0; i <= 6; i++) {
        const y = -H + 0.6 + ((TINE - 1.2) * i) / 6;
        r.push([bulge(y) * k, y * k]);
      }
      r.push([H * k - 1.4, H * k], [-H * k + 1.4, H * k], [-H * k, H * k - 1.4]);
      f.paint(kind, d, rng(), 900);
      f.prism(r, Math.min(l0, l1) * 1, Math.max(l0, l1) * 1, { capKind });
    };
    cap(1.06, 0, 5 * out, K.bone, K.plate);
    cap(1.1, 1.2 * out, 2.2 * out, K.brass, K.brass);
    cap(1.1, 3.2 * out, 3.8 * out, K.brass, K.brass);
    cap(0.9, 5 * out, 7.5 * out, K.plate, K.facade);
    cap(0.6, 7.5 * out, 9.5 * out, K.bone, K.facade);
    g.copy(f, setAt(s), true);
  }
}

/** The stem: turned like a chess piece, brass at the joints, a bulb on the end. */
function handle(g, rng, q) {
  const z0 = MID + bulge(0) * 1.34 - 3;
  const seg = q ? 28 : 20;
  g.paint(K.plate, 0, rng(), 0);
  const p = [
    [17, -4, K.plate],
    [16.4, 2, K.bone],
    [13.2, 6, K.plate],
    [10.8, 12, K.brass],
    [11.6, 13.2, K.brass],
    [10.6, 14.4, K.facade, 1600],
    [9.4, 34, K.bone],
    [10.4, 35.5, K.brass],
    [10.4, 37, K.bone],
    [8.4, 39, K.plate],
    [7.6, 70, K.bone],
    [8.8, 71, K.brass],
    [8.8, 72.4, K.bone],
    [7.2, 74, K.facade, 3000],
    [6.6, 106, K.bone],
    [8.0, 107, K.brass],
    [8.0, 108.4, K.bone],
    [6.4, 110, K.plate],
    [6.2, 138, K.brass],
    [7.6, 139.5, K.brass],
    [7.6, 141, K.bone],
    [9.6, 144, K.plate],
    [11.2, 149, K.facade, 700],
    [11.4, 155, K.plate],
    [9.8, 161, K.bone],
    [6.4, 165.5, K.brass],
    [2.6, 167.5, K.brass],
    [0, 168, K.brass],
  ];
  g.lathe([0, 0, z0], [0, 0, 1], p, { seg });
}

/** Lamps along every edge that needs one, so the lines run true to the vanishing point. */
function hangLamps(lamps, q) {
  const step = q ? 0.9 : 1.5;
  for (const side of [-1, 1]) {
    for (let z = -1; z > -LEN; z -= step * (1 + (-z / LEN) * 1.5)) {
      const d = districtOf(side, z);
      for (const y of [H - 0.55, -H + 0.55]) lamps.add([side * (HALF_GAP - 0.06), y, z], LAMP.CREAM, 3.2, 0.055, { district: d });
      for (const y of [1.35, -1.35]) lamps.add([side * (HALF_GAP + 3.6), y, z], LAMP.AMBER, 3.6, 0.07, { district: d });
    }
    RIBS.forEach((z, i) => {
      if (!i) return;
      const d = districtOf(side, z);
      const t = 1 - (0.5 * i) / RIBS.length;
      for (const y of [H * 0.98, -H * 0.98]) {
        lamps.add([side * (HALF_GAP - 1.5 * t - 0.6), y, z], LAMP.RED, 14, 0.13, { blink: 0.42, phase: (i * 0.09) % 1, district: d });
        lamps.add([side * (MID + H + 1.6), y * 0.9, z], LAMP.RED, 10, 0.12, { blink: 0.42, phase: (i * 0.09) % 1, district: d });
      }
      for (let k = -4; k <= 4; k++) if (k) lamps.add([side * (HALF_GAP - 1.5 * t - 0.1), k * 2.3 + Math.sign(k) * 1.4, z + 1.4 * t], LAMP.CREAM,
        5, 0.075, { district: d });
    });
    // the tips: a steady crown of white and one slow gold beacon
    const d = districtOf(side, -LEN + 1);
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      lamps.add([side * (MID + Math.cos(a) * 11), Math.sin(a) * 11, -LEN - 5.2], LAMP.WHITE, 7, 0.12, { district: d });
    }
    lamps.add([side * MID, 0, -LEN - 10], LAMP.WHITE, 40, 0.5, { sweep: 0.13, phase: 0, district: d });
  }
}

/** Trams on wires, wall to wall. */
function hangWires(wires, lamps, q, lean) {
  const rng = makeRng('wires');
  const n = q ? 13 : 8;
  for (let i = 0; i < n; i++) {
    const z = -LEN * (0.035 + 0.62 * Math.pow(i / n, 1.25));
    const [y0, y1] = [rng.range(-6, 6.5), rng.range(-6, 6.5)];
    const a = [-HALF_GAP - 1.5, y0, z];
    const b = [HALF_GAP + 1.5, y1, z + rng.range(-5, 5)];
    for (const o of [-0.09, 0.09]) wires.add(sag([a[0], a[1], a[2] + o], [b[0], b[1], b[2] + o], 0.9, lean ? 9 : 18), 0.012);
    const back = rng() < 0.5;
    const [s, e] = back ? [b, a] : [a, b];
    const go = [e[0] - s[0], e[1] - s[1], e[2] - s[2]];
    const ph = rng();
    const speed = rng.range(0.011, 0.018);
    // three lit windows and a tail lamp; the sag is small enough not to miss
    for (let k = 0; k < 3; k++) lamps.add([s[0] + Math.sign(go[0]) * k * 0.055, s[1] - 0.45, s[2]], LAMP.CREAM, 9, 0.085, { go, speed, phase: ph });
    lamps.add([s[0] - Math.sign(go[0]) * 0.05, s[1] - 0.45, s[2]], LAMP.RED, 6, 0.05, { go, speed, phase: ph });
  }
}

/**
 * A box round everywhere this view will be looked at from: along the tram's way, or within a few hundred metres of where the level
 * stands. What shows its back to all of it is never drawn. here, end: corners of the smaller boxes that do until the tram first
 * moves, and once it stands at the platform. roam: true is for a camera that goes anywhere, and draws everything.
 */
function eyesOf(o, path) {
  if (o.roam) return null;
  const room = o.room ?? 4;
  const round = (pts) => {
    const [lo, hi] = [-1, 1].map((s) => [0, 1, 2].map((c) => s * (Math.max(...pts.map((p) => s * p[c])) + room)));
    return { lo, hi, corners: Array.from({ length: 8 }, (_, i) => [0, 1, 2].map((c) => ((i >> c) & 1 ? hi : lo)[c])) };
  };
  const [k0, k1] = o.stretch || [0, 1];
  const way = path ? Array.from({ length: 33 }, (_, i) => path.at(k0 + ((k1 - k0) * i) / 32)) : [];
  if (o.stretch) return round(way);
  const stops = path ? { here: round([o.at]).corners, end: round([path.at(1)]).corners } : {};
  return { ...round([...way, o.at]), ...stops };
}

export function makeStation(G, u, o = {}) {
  setLength(o.len || 600);
  u.uLen.value = LEN;
  const q = o.detail ?? G.engine.tier.detail;
  const lean = o.lean ?? G.engine.tier.name === 'low';
  const group = new THREE.Group();
  const mat = cityMaterial(u);
  const inside = o.houses !== 0;
  const path = o.ride && softPath(o.ride);
  const eyes = eyesOf(o, path);
  const off = lean && eyes ? (z) => Math.max(0, eyes.lo[2] - z, z - eyes.hi[2]) : undefined;
  const { g, bays } = hullGeometry(q, {
    inside, outside: o.outside !== false, bare: o.bare, near: o.houses === undefined ? 0 : 1, off });
  const facing = []; // for each geometry, which stretch of its index shows itself along the way, from here and at the end
  const face = (geo, as = (corners) => corners) => {
    const way = [0, seenFirst(geo, as(eyes.corners))];
    const here = eyes.here ? [0, seenFirst(geo, as(eyes.here), way[1])] : way;
    facing.push({ geo, way, here, end: eyes.end ? seenAlso(geo, as(eyes.end)) : way });
  };
  const add = (geo, name, sort = !!eyes) => {
    const m = new THREE.Mesh(geo, mat);
    m.name = name;
    m.frustumCulled = false;
    group.add(m);
    if (sort) face(geo);
    return m;
  };
  const hull = add(g.build(), 'hull');
  // o.houses: -1 when only the far wall of the Gap can be seen from here, 0 when neither can
  const homes = o.houses === undefined ? bays : bays.filter((b) => o.houses && b.side === o.houses);
  const all = homes.length ? makeBlocks(homes, cityMaterial(u, { blocks: true }), q, undefined, lean) : null;
  const blocks = [];
  for (const lot of !all ? [] : eyes ? sortBlocks(all, eyes.corners, eyes.here, eyes.end) : [{ mesh: all }]) {
    blocks.push(lot.mesh);
    group.add(lot.mesh);
    if (eyes) facing.push({ geo: lot.mesh.geometry, ...lot });
  }

  // four couplers, standing where ribs already do
  const cg = new Geo();
  const at = [3, 6, 10, 15].map((i) => RIBS[Math.min(i, RIBS.length - 2)]);
  const one = inside && couplerGeometry(q, { lean });
  const far = inside && q ? couplerGeometry(0) : one;
  if (inside) at.forEach((z, i) => cg.copy(i < 2 ? one : far, (x, y, w) => [x, y, w + z], false));
  const couplers = inside ? add(cg.build(), 'couplers') : null;

  // two hammers stand on brackets at the root and lean in, noses to the walls
  const PIVOT = [13.4, -9, -5];
  const swing = (k) => 0.13 - k * 0.335;
  const hg = hammerGeometry(q, lean).build();
  const bg = bracketGeometry(HALF_GAP, PIVOT, [HALF_GAP, 4.2, 2.1], q).build();
  if (inside && eyes) {
    // both sides share one shape and one mirrors the other, so look at it from both; and at the hammer in all its positions
    const both = (corners) => corners.flatMap(([x, y, z]) => [1, -1].map((s) => [x * s, y, z - PIVOT[2]]));
    const turned = (corners) => [-0.6, 0, 0.5, 1.05].flatMap((k) => both(corners).map(([x, y, z]) => {
      const [c, s, dx, dy] = [Math.cos(swing(k)), Math.sin(swing(k)), x - PIVOT[0], y - PIVOT[1]];
      return [c * dx + s * dy, c * dy - s * dx, z];
    }));
    face(hg, turned);
    face(bg, both);
  }
  const hammers = [];
  const brackets = [];
  for (const side of inside ? [-1, 1] : []) {
    const m = add(hg, 'hammer', false);
    m.position.set(side * PIVOT[0], PIVOT[1], PIVOT[2]);
    m.scale.x = side;
    hammers.push(m);
    const k = add(bg, 'bracket', false);
    k.position.z = PIVOT[2];
    k.scale.x = side;
    brackets.push(k);
  }
  // the only things here small enough to be wholly behind somebody at the window; with a little room to tremble in
  for (const m of [...hammers, ...brackets]) m.frustumCulled = true;
  for (const geo of [hg, bg]) {
    geo.computeBoundingSphere();
    geo.boundingSphere.radius += 1;
  }
  /** 0 is at rest, 1 is felt on brass. */
  const setHammer = (k) => hammers.forEach((m, i) => (m.rotation.z = (i ? 1 : -1) * swing(k)));
  setHammer(0);

  const lamps = new Lamps();
  const wires = new Wires();
  hangLamps(lamps, q);
  hangWires(wires, lamps, q, lean);
  traffic(lamps, LEN, q ? 110 : 60);
  for (const z of at)
    for (const s of [1, -1]) {
      for (let i = -13; i <= 13; i++) lamps.add([i * 1.55, s * 6.42, z + 0.52], LAMP.AMBER, 4, 0.06, { district: districtOf(i || 1, z) });
      lamps.add([0, s * 16.2, z], LAMP.RED, 22, 0.2, { blink: 0.5, phase: z * 0.01 });
    }
  // whatever is close to the window this view looks out of
  const solid = [hull, ...blocks, couplers, ...hammers, ...brackets].filter(Boolean);
  let ride = null;
  if (path) {
    const line = tramline(path, lamps, wires, { q, lean });
    add(line.g.build(), 'tramline');
    ride = { at: path.at, total: path.total, hoops: line.hoops };
  }
  if (o.roof) {
    const f = new Geo();
    const [x, y, z] = o.at;
    const put =
      o.roof === 'side'
        ? (a, h, c) => [MID + bulge(y + c) + h, y + c, z - a]
        : (a, h, c) => [x + c, deck(x + c - MID) + h, z - a];
    furniture(f, lamps, put, { q, ...o.roofing });
    solid.push(add(f.build(), 'roof'));
  }
  // leading lights out of the hangar, blinking away from you one after another
  if (o.lead) {
    const [x, y, z] = o.at;
    const f = o.forward;
    for (let i = 1; i < 16; i++)
      for (const s of [-1, 1]) lamps.add([x + f[0] * i * 0.9 - f[2] * s * 0.62, y - 0.32, z + f[2] * i * 0.9 + f[0] * s * 0.62],
        i % 5 ? LAMP.AMBER : LAMP.MINT, 9, 0.02, { blink: 0.55, phase: 1 - i * 0.055 });
  }
  const shining = [lamps.build(u), wires.build(u)];
  group.add(...shining);
  /** Copies of everything that shakes, one for each end of the swing. */
  const expose = () => {
    const out = [];
    for (const side of [1, -1]) {
      const own = { ...u, uSwing: { value: 0 }, uSide: { value: side } };
      const [plain, inst] = [cityMaterial(own, { ghost: true }), cityMaterial(own, { ghost: true, blocks: true })];
      const g = new THREE.Group();
      for (const m of [hull, couplers].filter(Boolean)) g.add(new THREE.Mesh(m.geometry, plain));
      for (const m of blocks) {
        const b = new THREE.InstancedMesh(m.geometry, inst, 1);
        b.instanceMatrix = m.instanceMatrix;
        b.count = m.count;
        g.add(b);
      }
      g.traverse((m) => (m.frustumCulled = false));
      g.userData.swing = own.uSwing;
      g.material = { dispose: () => [plain, inst].forEach((m) => m.dispose()) };
      group.add(g);
      out.push(g);
    }
    return out;
  };
  for (const m of [...hammers, ...brackets]) m.userData.stiff = true;
  /**
   * Call when the sun has taken its picture, which needs every side of everything: from then on only what can be seen is drawn.
   * from: 'here' where the view begins, 'way' when the tram moves, 'end' when it stands at the platform.
   */
  const settle = (from = 'here') => facing.forEach((f) => f.geo.setDrawRange(...f[from]));
  return { group, mat, hull, blocks, couplers, hammers, expose, settle, ride, setHammer, couplersAt: at, solid, shining };
}

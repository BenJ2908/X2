// The tram: twelve metres of walnut and leather hung from one rail over four kilometres of nothing.
import { sign, floorSign, gauge } from '../../kit.js';
import { bend, bolts, mat, pairs, ringPts, section, slab, strut, tone, trios } from './common.js';
import { place } from './ironwork.js';
import { hoop } from './bellows.js';

/** Sizes that a level author needs: w and len outside, sill and head of the windows, doorway width, and how far above the floor the middle of the
 * running rail is. */
export const TRAM = { w: 2.9, len: 12, sill: 0.92, head: 2.06, door: 1.5, rail: 3.52 };
const T = 0.1; // wall
const R = 0.7; // corners
const LAMP = 0xffe3b4;

/** Outline of the car, clockwise from above, starting and ending at the doorway: [{ x, z, nx, nz, s }]. gap 0 = the whole way round. */
function outline(gap, step, arcs) {
  const x = TRAM.w / 2;
  const z = TRAM.len / 2;
  const P = [];
  const line = (x0, z0, x1, z1, nx, nz) => {
    const n = Math.max(1, Math.round(Math.hypot(x1 - x0, z1 - z0) / step));
    for (let i = 0; i <= n; i++) P.push({ x: x0 + ((x1 - x0) * i) / n, z: z0 + ((z1 - z0) * i) / n, nx, nz });
  };
  const turn = (cx, cz, k) => {
    for (let j = 1; j < arcs; j++) {
      const a = (k + j / arcs) * (Math.PI / 2);
      P.push({ x: cx + Math.sin(a) * R, z: cz + Math.cos(a) * R, nx: Math.sin(a), nz: Math.cos(a) });
    }
  };
  line(x, -gap / 2, x, R - z, 1, 0);
  turn(x - R, R - z, 1);
  line(x - R, -z, R - x, -z, 0, -1);
  turn(R - x, R - z, 2);
  line(-x, R - z, -x, z - R, -1, 0);
  turn(R - x, z - R, 3);
  line(R - x, z, x - R, z, 0, 1);
  turn(x - R, z - R, 0);
  line(x, z - R, x, gap / 2, 1, 0);
  P.forEach((p, i) => (p.s = i ? P[i - 1].s + Math.hypot(p.x - P[i - 1].x, p.z - P[i - 1].z) : 0));
  return P;
}
/** Points along the outline where a window post stands: [x, z, turn]. */
function posts() {
  const x = TRAM.w / 2;
  const z = TRAM.len / 2;
  const out = [];
  const D = TRAM.door / 2 + 0.06;
  for (const s of [-1, 1]) {
    for (const v of [D, (D + z - R) / 2, z - R]) out.push([x, s * v, Math.PI / 2]);
    for (let i = 0; i < 3; i++) out.push([-x, s * ((z - R) * (0.2 + i * 0.4)), -Math.PI / 2]);
    for (const v of [-1, 1]) out.push([v * (x - R), s * z, s > 0 ? 0 : Math.PI]);
  }
  return out;
}

/** The car, still. at = middle of its floor; it runs along its own z with the driver's end at -z and the doorway on +x. Put it in a cell with sky:
 * true. Its middle belongs 1.57 m from the platform's edge.
 *  o: n ('3'), dest ('THE YOKE'), lamps (3: power each), glass (true), hanger (true), lost (true: umbrella, lunch tin), straps (true; false when
 *  you use TramStraps), color */
export function tramCar(b, o = {}) {
  const { w, len, sill, head } = TRAM;
  const x = w / 2;
  const z = len / 2;
  const fine = b.detail;
  const S = outline(TRAM.door, fine ? 0.8 : 1.1, fine ? 5 : 3);
  const A = outline(0, fine ? 0.8 : 1.1, fine ? 5 : 3);
  const band = (m, F, tint, prof, gloss) => hoop(b, m, F, 0, pairs(prof), { tint, gloss, open: true });
  b.at(place(o), () => {
    // ---- outside
    band('iron', A, 'soot', [-0.4, -0.46, -0.12, -0.46, -0.06, -0.4, -0.05, -0.3]);
    band('enamel', A, 'bottle', [-0.03, -0.32, 0, -0.29, 0, -0.045]);
    band('brass', A, null, [0, -0.045, 0.016, -0.04, 0.016, -0.006, 0, 0, -0.06, 0]);
    band('enamel', S, 'bottle', [0, 0, 0, sill - 0.09]);
    band('enamel', S, 'cream', [0, sill - 0.09, 0.02, sill - 0.08, 0.02, sill - 0.02, 0, sill, -T / 2, sill]);
    band('enamel', A, 'cream', [-T / 2, head, 0, head, 0, 2.34]);
    band('enamel', A, 'bottle', [0, 2.34, 0.05, 2.35, 0.055, 2.385, 0.02, 2.4, -0.12, 2.49, -0.34, 2.58, -R, 2.65]);
    b.quad('enamel', { tint: 'bottle', seg: 3, p: trios([R - x, 2.65, z - R, x - R, 2.65, z - R, x - R, 2.65, R - z, R - x, 2.65, R - z]) });
    b.at({ x: -x - 0.002, y: 0.2, ry: -Math.PI / 2 }, () =>
      sign(b, 'THE GAP TRAMWAY', { at: [0, 0, 0], h: 0.3, w: 4.6, style: 'stencil', fg: '#e8d9b0' }),
    );
    for (const s of [-1, 1])
      b.at({ x: x + 0.002, y: 0.22, z: s * 3.1, ry: Math.PI / 2 }, () =>
        sign(b, o.n || '3', { at: [0, 0, 0], h: 0.36, w: 0.4, style: 'stencil', fg: '#e8d9b0' }),
      );
    for (const s of [-1, 1])
      b.at({ z: s * z, ry: s > 0 ? 0 : Math.PI }, () => {
        for (const u of [-1, 1]) {
          b.lathe('brass', {
            at: [u * 0.52, 0.42, 0],
            rot: [Math.PI / 2, 0, 0],
            seg: 14,
            crease: 0.5,
            profile: pairs([0.13, 0, 0.14, 0.05, 0.125, 0.09, 0.105, 0.085, 0.1, 0.05]),
          });
          b.glow('cyl', {
            at: [u * 0.52, 0.42, 0.03],
            rot: [Math.PI / 2, 0, 0],
            r: 0.102,
            h: 0.03,
            seg: 12,
            tint: s < 0 ? 0xffe9c4 : 0xc8341c,
            power: s < 0 ? 9 : 2.5,
          });
        }
        b.box('iron', { at: [0, -0.4, 0.1], size: [1.2, 0.12, 0.12], tint: 'ink', bevel: 0.03 });
      });
    // ---- shell, inside
    band('walnut', S, null, [-T, sill - 0.05, -T, 0.12]);
    band('walnut', S, 0xa08a78, [-T, 0.12, -T - 0.02, 0.1, -T - 0.02, 0]);
    band('walnut', S, null, [-T / 2, sill, -T - 0.035, sill, -T - 0.045, sill - 0.012, -T - 0.035, sill - 0.045, -T, sill - 0.055]);
    band('brass', S, null, [-T - 0.002, 0.54, -T - 0.012, 0.535, -T - 0.012, 0.515, -T - 0.002, 0.51]);
    band('walnut', A, null, [-T, head + 0.05, -T - 0.02, head + 0.04, -T - 0.02, head, -T / 2, head]);
    band('enamel', A, 'cream', [-T, 2.31, -T, head + 0.05]);
    band('walnut', A, null, [-T - 0.05, 2.36, -T - 0.05, 2.33, -T, 2.31]);
    band('enamel', A, 'bone', [-R, 2.56, -0.38, 2.52, -0.22, 2.44, -T - 0.04, 2.36]);
    b.quad('enamel', { tint: 'bone', seg: 0.75, p: trios([R - x, 2.56, R - z, x - R, 2.56, R - z, x - R, 2.56, z - R, R - x, 2.56, z - R]) });
    for (let i = 0; i < 6; i++) {
      const v = (z - R) * (-1 + (i * 2) / 5) * 0.96;
      const cove = (s) => [
        [s * (x - T - 0.045), 2.362, v],
        [s * (x - 0.225), 2.437, v],
        [s * (x - 0.385), 2.517, v],
        [s * (x - R), 2.555, v],
      ];
      bend(b, 'walnut', [...cove(-1), ...cove(1).reverse()], [0, 0, 1], pairs([-0.03, -0.022, 0.03, -0.022, 0.022, 0, -0.022, 0]), {
        skip: [2],
        seg: 9,
      });
    }
    // ---- window posts, with the corners of the glass rounded off
    const fillet = (sx, sy) => {
      const r = 0.13;
      const P = [[0, 0], [r, 0]]; // prettier-ignore
      for (let i = 1; i < 3; i++) P.push([r - Math.sin((i * Math.PI) / 6) * r, r - Math.cos((i * Math.PI) / 6) * r]);
      P.push([0, r]);
      const Q = P.map(([u, v]) => [u * sx, v * sy]);
      return sx * sy > 0 ? Q : Q.reverse();
    };
    for (const [px, pz, ry] of posts())
      b.at({ x: px, z: pz, ry }, () => {
        const door = ry === Math.PI / 2 && Math.abs(pz) < 1.2;
        const y0 = door ? 0 : sill;
        b.box('walnut', { at: [0, y0, -T * 0.72], size: [0.12, head - y0, T * 0.62], bevel: 0.012, skip: 'y- y+' });
        b.box('enamel', { at: [0, y0, -T * 0.2 - 0.004], size: [0.13, head - y0, T * 0.4], tint: 'cream', bevel: 0.008, skip: 'y- y+ z-' });
        for (const u of [-1, 1])
          for (const [yy, v] of [
            [sill, 1],
            [head, -1],
          ])
            if (!door || v < 0 || u * pz < 0) b.extrude('walnut', { at: [u * 0.058, yy, -T * 0.86], shape: fillet(u, v), d: T * 0.8, bevel: 0 });
      });
    if (o.glass !== false)
      for (let i = 0; i + 1 < S.length; i++) {
        const [p, q] = [S[i], S[i + 1]];
        const g = (c, y) => [c.x - c.nx * T * 0.45, y, c.z - c.nz * T * 0.45];
        if (Math.hypot(p.x - q.x, p.z - q.z) > 0.01) b.quad('glass', { p: [g(p, sill), g(q, sill), g(q, head), g(p, head)], nu: 1, nv: 1 });
      }
    // ---- floor
    const ix = x - T;
    const iz = z - R;
    slab(b, 'walnut', -ix, ix, -iz, iz, 0, { tint: 0xb39c86, seg: 0.8 });
    for (const s of [-1, 1]) {
      const [x0, x1] = [x - R, ix];
      const z1 = z - T;
      const mid = (R - T) * Math.SQRT1_2;
      const flat = (P) => b.quad('walnut', { tint: 0xb39c86, seg: 0.8, p: s > 0 ? P : P.slice().reverse() });
      flat([[-x0, 0, s * z1], [x0, 0, s * z1], [x0, 0, s * iz], [-x0, 0, s * iz]]); // prettier-ignore
      for (const u of [-1, 1]) {
        const c = [[u * x0, 0, s * iz], [u * x0, 0, s * z1], [u * (x0 + mid), 0, s * (iz + mid)], [u * x1, 0, s * iz]]; // prettier-ignore
        flat(u > 0 ? c.slice().reverse() : c);
      }
    }
    b.box('rubber', { at: [-0.12, 0, 0], size: [1.05, 0.014, len - 2.6], tint: 'bottle', bevel: 0.004, skip: 'y-', seg: 0.9 });
    b.box('tread', { at: [ix - 0.2, 0, 0], size: [0.78, 0.018, TRAM.door - 0.02], bevel: 0.004, skip: 'y-' });
    floorSign(b, 'STEP ACROSS. NEED NOT LOOK DOWN.', { at: [ix - 0.1, 0.0185, 0], ry: Math.PI / 2, h: 0.1, w: 1.3, style: 'paint', fg: '#ded2b4' });
    // ---- furniture
    const side = z - R - 0.06;
    tramBench(b, { at: [-ix, 0, 0], ry: Math.PI / 2, len: side * 2, solid: false });
    for (const s of [-1, 1])
      tramBench(b, { at: [ix, 0, s * ((side + TRAM.door / 2 + 0.12) / 2)], ry: -Math.PI / 2, len: side - TRAM.door / 2 - 0.12, solid: false });
    for (const s of [-1, 1]) {
      for (const v of fine ? [-4.1, -1.02, 1.02, 4.1] : [-1.02, 1.02]) handPole(b, [s * 0.66, 0, v], 2.555);
      b.tube('brass', { path: [[s * 0.5, 2.3, -side], [s * 0.5, 2.3, side]], r: 0.014, radial: 6, seg: 3 }); // prettier-ignore
      for (let i = 0; i < 5; i++) b.cyl('brass', { at: [s * 0.5, 2.3, side * (-0.96 + i * 0.48)], r: 0.008, h: 0.258, seg: 5, caps: false });
      if (o.straps !== false) b.at({ x: s * 0.5, y: 2.3 }, () => strapRow(b, { len: side * 1.86, n: fine ? 14 : 9 }));
    }
    for (let i = 0; i < 4; i++) {
      const v = (z - R) * (-0.75 + i * 0.5);
      b.lathe('brass', { at: [0, 2.56, v], seg: fine ? 16 : 10, crease: 0.5, profile: pairs([0.17, -0.035, 0.205, -0.03, 0.215, 0]) });
      b.glow('lathe', {
        at: [0, 2.545, v],
        seg: fine ? 14 : 9,
        tint: LAMP,
        power: 3,
        profile: pairs([0, -0.1, 0.07, -0.092, 0.135, -0.06, 0.17, 0]),
      });
      b.light({ at: [0, 2.3, v], color: o.color || LAMP, power: o.lamps ?? 3, range: 6.5, size: 0.2 });
    }
    console_(b, o);
    // ---- things to read
    b.at({ x: -ix + 0.003, y: head + 0.055, ry: Math.PI / 2 }, () => {
      sign(b, 'OTTAVA PIER|THE YOKE', { at: [0, 0, 0], h: 0.24, w: 2.9, style: 'tramMap' });
      sign(b, 'YOUR BREATH IS BEING HELD FOR YOU', { at: [-3.4, 0.02, 0], h: 0.2, w: 2.4, style: 'line' });
      sign(b, 'STAND FOR ANYONE CARRYING A TUBA', { at: [3.4, 0.02, 0], h: 0.2, w: 2.4, style: 'line' });
    });
    b.at({ x: ix - 0.003, y: head + 0.07, ry: -Math.PI / 2 }, () => {
      sign(b, 'THE DOORS OPEN WHEN THERE IS SOMEWHERE TO GO', { at: [0, 0, 0], h: 0.2, w: 2.2, style: 'line' });
      sign(b, 'LOST PROPERTY: ONE SEMITONE. ASK AT THE YOKE.', { at: [3.2, 0, 0], h: 0.2, w: 2.4, style: 'line' });
      sign(b, 'SMOKING IS PERMITTED OUTSIDE THE VEHICLE', { at: [-3.2, 0, 0], h: 0.2, w: 2.4, style: 'line' });
    });
    if (o.lost !== false) {
      b.at({ x: ix - 0.3, y: 0.488, z: 3.6, ry: 0.3 }, () => lunchTin(b));
      b.at({ x: -ix + 0.16, y: 0.5, z: -3.1 }, () => umbrella(b));
    }
    if (o.hanger !== false) for (const s of [-1, 1]) hangerArm(b, s * 3.1);
    // ---- solid. The band of glass is see-through but nobody falls out.
    const wall = (at, size, ex) => b.wall({ at, size, noNav: at[1] > 0.5, surf: 'wood', ...ex });
    wall([0, -0.42, 0], [w, 0.42, len - 0.1], { noNav: false });
    wall([x, -0.42, 0], [0.4, 0.42, TRAM.door], { noNav: false, surf: 'metal' });
    wall([0, 2.66, 0], [w, 0.12, len - 0.3], { noNav: true });
    const pane = { see: true, surf: 'glass' };
    const up = (at, size, ry) => {
      wall(at, [size[0], sill, size[1]], { ry });
      wall([at[0], sill, at[2]], [size[0], head - sill, size[1]], { ry, ...pane });
      wall([at[0], head, at[2]], [size[0], 0.6, size[1]], { ry });
    };
    up([-x + T / 2, 0, 0], [T, len - 2 * R]);
    for (const s of [-1, 1]) {
      const l = z - R - TRAM.door / 2;
      up([x - T / 2, 0, s * (TRAM.door / 2 + l / 2)], [T, l]);
      up([0, 0, s * (z - T / 2)], [w - 2 * R, T]);
      for (const u of [-1, 1]) up([u * (x - R * 0.36), 0, s * (z - R * 0.36)], [R * 1.42, T], (u * s * Math.PI) / 4);
    }
    wall([x - T / 2, head, 0], [T, 0.6, TRAM.door]);
    // seats: solid from the knee up, so small things can hide underneath
    wall([-ix + 0.28, 0.38, 0], [0.56, 0.12, side * 2], { noNav: false, surf: 'leather', noBake: true });
    for (const s of [-1, 1])
      wall([ix - 0.28, 0.38, s * ((side + TRAM.door / 2 + 0.12) / 2)], [0.56, 0.12, side - TRAM.door / 2 - 0.12], {
        noNav: false,
        surf: 'leather',
        noBake: true,
      });
  });
}
/** One of the two door leaves, hung outside the car on rollers. Model. Origin at the sill in the middle of the leaf, outside toward +z. o: w, hand
 * (which edge meets the other leaf: 1 or -1) */
export function tramDoor(b, o = {}) {
  const w = o.w || TRAM.door / 2 + 0.03;
  const h = TRAM.head + 0.03;
  const k = o.hand || 1;
  const c = tone(b, 'bottle');
  for (const y of [0.03, 0.86, h - 0.13]) b.box('enamel', { at: [0, y, 0.02], size: [w, y > 1 ? 0.13 : 0.1, 0.04], tint: c, bevel: 0.006 });
  for (const s of [-1, 1]) b.box('enamel', { at: [s * (w / 2 - 0.045), 0.03, 0.02], size: [0.09, h - 0.03, 0.041], tint: c, bevel: 0.006 });
  b.box('enamel', { at: [0, 0.12, 0.02], size: [w - 0.16, 0.76, 0.02], tint: c, bevel: 0, skip: 'x- x+ y- y+' });
  b.box('brass', { at: [0, 0.05, 0.02], size: [w - 0.06, 0.16, 0.05], bevel: 0.004 });
  b.box(mat(b, 'glass'), { at: [0, 0.95, 0.02], size: [w - 0.16, h - 1.07, 0.008], bevel: 0 });
  b.tube('brass', {
    path: trios([
      k * (w / 2 - 0.045),
      0.98,
      -0.0,
      k * (w / 2 - 0.045),
      1.0,
      -0.045,
      k * (w / 2 - 0.045),
      1.24,
      -0.045,
      k * (w / 2 - 0.045),
      1.26,
      -0.0,
    ]),
    r: 0.011,
    radial: 6,
    bend: 0.03,
  });
  b.box('rubber', { at: [k * (w / 2 + 0.006), 0.03, 0.02], size: [0.016, h - 0.05, 0.034], tint: 'ink', bevel: 0.004 });
  for (const s of [-1, 1])
    b.cyl('steel', { at: [s * (w / 2 - 0.14), h + 0.05, 0.0], rot: [Math.PI / 2, 0, 0], r: 0.045, h: 0.03, seg: 10 }).box('steel', {
      at: [s * (w / 2 - 0.14), h - 0.03, 0.03],
      size: [0.05, 0.1, 0.014],
      bevel: 0.003,
    });
}
/** Leather bench for trams and waiting rooms. Back against a wall at z = 0, sitting toward +z, 0.38 m clear underneath. o: at (floor), ry, len (3),
 * tint ('oxblood'), solid (true) */
export function tramBench(b, o) {
  const L = o.len || 3;
  const c = o.tint || 'oxblood';
  b.at(place(o), () => {
    const line = (y, z) => [[-L / 2, y, z], [L / 2, y, z]]; // prettier-ignore
    const roll = (m, shape, seg) => section(b, m, ...line(0, 0), pairs(shape), { smooth: true, caps: true, seg, tint: c, gloss: 0.8 });
    roll('leather', [0.05, 0.38, 0.45, 0.38, 0.53, 0.395, 0.548, 0.43, 0.53, 0.468, 0.45, 0.486, 0.12, 0.466, 0.05, 0.45], 0.9);
    roll(isStatic(b) ? 'tufted' : 'leather', [0.005, 0.47, 0.11, 0.475, 0.137, 0.52, 0.13, 0.72, 0.1, 0.83, 0.06, 0.862, 0.005, 0.862], 0.9);
    strut(b, 'walnut', [-L / 2 - 0.02, 0.36, 0.3], [L / 2 + 0.02, 0.36, 0.3], { w: 0.46, t: 0.035, caps: true, seg: 1.4 });
    const n = Math.max(2, Math.round(L / 1.5) + 1);
    for (let i = 0; i < n; i++) {
      const x = (L / 2 - 0.16) * (-1 + (i * 2) / (n - 1));
      b.tube('brass', { path: [[x, 0, 0.5], [x, 0.28, 0.47], [x, 0.345, 0.4]], r: 0.017, radial: 6, bend: 0.06 }); // prettier-ignore
      b.lathe('brass', { at: [x, 0, 0.5], seg: 8, profile: pairs([0.042, 0, 0.036, 0.012, 0.018, 0.02]) });
      strut(b, 'iron', [x, 0.33, 0.05], [x, 0.33, 0.5], { w: 0.035, t: 0.02, tint: 'ink' });
    }
    if (o.solid !== false) b.wall({ at: [0, 0.38, 0.28], size: [L, 0.12, 0.56], surf: 'leather', noBake: true });
  });
}
const isStatic = (b) => mat(b, 'tufted') === 'tufted';
/** Both. Leather straps with steel rings on a rail that runs along z through the origin. o: len, n, tint. One turn about z swings the lot (see
 * TramStraps). */
export function strapRow(b, o = {}) {
  const n = o.n || 12;
  const L = o.len || 6;
  for (let i = 0; i < n; i++) {
    const v = L * (-0.5 + (i + 0.5) / n);
    for (const s of [-1, 1])
      strut(b, 'leather', [s * 0.017, 0.016, v], [s * 0.005, -0.21, v], {
        w: 0.034,
        t: 0.006,
        up: [s, 0, 0],
        tint: tone(b, o.tint || 0x8a5a3c),
        skip: [s > 0 ? 0 : 2],
      });
    b.torus('steel', { at: [0, -0.262, v], rot: [0, Math.PI / 2, 0], R: 0.055, r: 0.0085, seg: b.detail === false ? 8 : 11, tubeSeg: 5 });
  }
}
/** Brass pole from floor to ceiling with rubber where hands go. p = foot, h */
export function handPole(b, p, h) {
  b.at(p, () => {
    b.cyl('brass', { r: 0.019, h, seg: 8, caps: false, vseg: 0.9 });
    for (const [y, s] of [
      [0, 1],
      [h, -1],
    ])
      b.lathe('brass', {
        at: [0, y, 0],
        rot: [s > 0 ? 0 : Math.PI, 0, 0],
        seg: 10,
        profile: pairs([0.055, 0, 0.05, 0.012, 0.028, 0.02, 0.024, 0.05]),
      });
    b.lathe('rubber', { at: [0, 1.02, 0], tint: 'ink', seg: 8, profile: pairs([0.02, 0, 0.026, 0.01, 0.026, 0.36, 0.02, 0.37]) });
    b.wall({ size: [0.06, h, 0.06], noBake: true, noNav: true, surf: 'metal' });
  });
}
function console_(b, o) {
  const z = -TRAM.len / 2 + T;
  b.at({ z }, () => {
    b.box('walnut', { at: [0, 0, 0.15], size: [1.16, 0.8, 0.28], bevel: 0.02, skip: 'z- y-' });
    b.box('brass', { at: [0, 0.8, 0.16], size: [1.2, 0.05, 0.34], bevel: 0.012 });
    b.at({ y: 0.85, z: 0.19, rx: -0.62 }, () => {
      b.box('enamel', { at: [0, 0, -0.02], size: [0.9, 0.2, 0.06], tint: 'ink', bevel: 0.012 });
      for (const [i, v] of [0.62, 0.3, 0.8].entries()) gauge(b, { at: [-0.3 + i * 0.3, 0.1, 0.012], r: 0.058, value: v, seed: i + 3 });
    });
    b.at({ x: 0.36, y: 0.85, z: 0.24 }, () => {
      b.lathe('brass', { seg: 12, profile: pairs([0.07, 0, 0.07, 0.02, 0.05, 0.05, 0.016, 0.06]) });
      strut(b, 'steel', [0, 0.05, 0], [0.1, 0.2, 0.05], { w: 0.018, t: 0.018 });
      b.sphere('walnut', { at: [0.106, 0.21, 0.053], r: 0.032, seg: 8, rings: 5 });
    });
    sign(b, 'THE TRAM KNOWS THE WAY', { at: [0, 0.42, 0.2925], h: 0.13, w: 0.86, style: 'plate' });
    b.wall({ at: [0, 0, 0.17], size: [1.2, 0.86, 0.34], surf: 'wood', noBake: true });
    b.light({ at: [0, 1.0, 0.42], color: 0xffd9a0, power: 0.5, range: 1.6, size: 0.3, noShadow: true });
    // where it is going, in case anyone is in doubt
    b.box('walnut', { at: [0, TRAM.head + 0.02, 0.07], size: [1.1, 0.24, 0.12], bevel: 0.016 });
    b.glow('quad', {
      p: trios([-0.48, 2.115, 0.1315, 0.48, 2.115, 0.1315, 0.48, 2.285, 0.1315, -0.48, 2.285, 0.1315]),
      nu: 1,
      nv: 1,
      tint: 0xffc985,
      power: 1.5,
    });
    sign(b, o.dest || 'THE YOKE', { at: [0, 2.13, 0.134], h: 0.14, w: 0.9, style: 'paint', fg: '#2a1a10' });
  });
}
/** Arms that hold the car up: a yoke round the running rail, with four wheels on its lower flange. */
function hangerArm(b, z) {
  const y = TRAM.rail;
  b.at({ z }, () => {
    b.box('iron', { at: [0, 2.64, 0], size: [0.9, 0.09, 0.6], tint: 'soot', bevel: 0.02 });
    b.lathe('iron', { at: [0, 2.72, 0], tint: 'soot', seg: 12, profile: pairs([0.2, 0, 0.17, 0.06, 0.09, 0.12, 0.09, 0.3]) });
    b.box('enamel', { at: [0, 2.98, 0], size: [0.66, 0.12, 0.44], tint: 'mustard', bevel: 0.025 });
    for (const s of [-1, 1]) {
      b.box('enamel', { at: [s * 0.29, 2.98, 0], size: [0.07, y - 2.86, 0.4], tint: 'mustard', bevel: 0.016 });
      for (const u of [-1, 1]) {
        b.lathe('steel', {
          at: [s * 0.2, y - 0.03, u * 0.11],
          rot: [0, 0, (s * Math.PI) / 2],
          seg: 12,
          crease: 0.4,
          profile: pairs([0, -0.03, 0.1, -0.03, 0.1, 0.02, 0.12, 0.025, 0.12, 0.045, 0, 0.045]),
        });
        b.cyl('steel', { at: [s * 0.32, y - 0.03, u * 0.11], rot: [0, 0, (s * Math.PI) / 2], r: 0.035, h: 0.03, seg: 6 });
      }
    }
    bolts(b, ringPts([0, 2.73, 0], 0.34, [0, 1, 0], 4, 0.6), [0, 1, 0], { r: 0.028 });
  });
}
/** Lunch tin with a leather strap round it. Origin on the shelf it stands on. */
export function lunchTin(b) {
  b.box('enamel', { size: [0.26, 0.13, 0.17], tint: 'celadon', bevel: 0.03 });
  b.box('leather', { size: [0.05, 0.136, 0.176], tint: 'oxide', bevel: 0.006, skip: 'y-' });
  b.tube('steel', { path: trios([-0.07, 0.125, 0, -0.06, 0.16, 0, 0.06, 0.16, 0, 0.07, 0.125, 0]), r: 0.005, radial: 5, bend: 0.02 });
  sign(b, 'NOT YOURS', { at: [0.075, 0.045, 0.0865], h: 0.04, w: 0.09, style: 'small' });
}
/** A furled umbrella lying along z. */
export function umbrella(b) {
  b.at({ rx: Math.PI / 2 }, () => {
    b.lathe('cloth', {
      tint: 0x23303c,
      seg: 9,
      crease: 0.2,
      at: [0, -0.4, 0],
      profile: pairs([0.006, 0, 0.022, 0.1, 0.034, 0.42, 0.026, 0.56, 0.012, 0.6]),
    });
    b.tube('walnut', { path: trios([0, 0.2, 0, 0, 0.36, 0, 0.03, 0.42, 0, 0.08, 0.41, 0, 0.09, 0.36, 0]), r: 0.011, radial: 6, bend: 0.03 });
    b.cyl('brass', { at: [0, -0.46, 0], r: 0.006, h: 0.07, seg: 5 });
  });
}

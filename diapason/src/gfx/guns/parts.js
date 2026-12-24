// Pieces every maker reaches for: the grip, the trigger and its bow, a cap, a shoulder pad.
import { C, loft, screw, seg, spindle } from './shapes.js';

/**
 * Pistol grip with the hand's middle at the origin.
 * o: { mat, tint, cap (tint of the foot, or null), lean (how far back the foot kicks), swell, lo }
 */
export function pistolGrip(b, o = {}) {
  const { mat = 'walnut', tint = C.walnut, cap = C.brass, lean = 1, swell = 0 } = o;
  const z = (v) => v * lean;
  loft(
    b,
    mat,
    [
      [0, 0.034, z(0.004), 0.0155, 0.022, 2.6],
      [0, 0.012, z(0.004), 0.0165, 0.0205, 2.5],
      [0, -0.016, z(0.011), 0.0175, 0.0215 + swell * 0.5, 2.4],
      [0, -0.05, z(0.021), 0.0172, 0.0215 + swell, 2.4],
      [0, -0.078, z(0.031), 0.0185, 0.0245 + swell, 2.4],
      [0, -0.09, z(0.036), 0.0185, 0.025 + swell, 2.4],
    ],
    { tint, n: 12, lo: 6 },
  );
  if (cap === null) return;
  const dir = [0, -0.96, 0.3 * lean];
  const at = [0, -0.092, z(0.0365)];
  spindle(
    b,
    'brass',
    at,
    at.map((v, i) => v + dir[i] * 0.008),
    [
      [0.02, -0.4],
      [0.022 + swell * 0.4, 0],
      [0.021 + swell * 0.4, 0.7],
      [0.012, 1.2],
      [0, 1.35],
    ],
    { tint: cap, n: 12, lo: 6 },
  );
}

/** Small brass escutcheon with two screws, one on each side of the grip. */
export function escutcheons(b, tint = C.brass) {
  if (!b.fine) return;
  for (const x of [-1, 1]) {
    b.at({ x: x * 0.0178, y: -0.026, z: 0.0135, ry: (x * Math.PI) / 2 }, () => {
      const shape = Array.from({ length: 10 }, (_, i) => [Math.cos((i / 10) * Math.PI * 2) * 0.0085, Math.sin((i / 10) * Math.PI * 2) * 0.02]);
      b.extrude('brass', { tint, shape, d: 0.002, bevel: 0.0007, center: true, back: false, rot: [0, 0, x * 0.24] });
    });
    screw(b, [x * 0.0186, -0.0125, 0.0105], [x, 0, 0], 0.0022);
    screw(b, [x * 0.0186, -0.0395, 0.0165], [x, 0, 0], 0.0022);
  }
}

/** Trigger and the bow round it, hanging under a receiver whose sole is at height `y`. */
export function trigger(b, y, o = {}) {
  const { mat = 'brass', tint = C.brass, blade = C.gilt, z = 0 } = o;
  b.tube(mat, {
    tint,
    r: 0.0032,
    radial: seg(b, 6, 4),
    bend: 0.016,
    seg: 1,
    path: [
      [0, y, z - 0.018],
      [0, y - 0.035, z - 0.024],
      [0, y - 0.039, z - 0.062],
      [0, y, z - 0.084],
    ],
  });
  loft(
    b,
    mat,
    [
      [0, y, z - 0.034, 0.0032, 0.0042, 2.4],
      [0, y - 0.014, z - 0.037, 0.0034, 0.0036, 2.4],
      [0, y - 0.026, z - 0.031, 0.0032, 0.0026, 2.4],
    ],
    { tint: blade, n: 7, lo: 4 },
  );
}

/** Leather shoulder pad on the end of a stock. rows: loft sections. */
export function pad(b, rows, tint = C.oxblood) {
  loft(b, 'leather', rows, { tint, n: 12, lo: 6, sub: 1, round0: 0.002, round1: 0.006 });
}

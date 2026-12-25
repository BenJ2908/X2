// What there is to walk on. Foam eats a footstep, steel does not, and anybody can see which is which: foam mats are pale and soft
// and lie on top; plate is dark, ridged and shiny; and where there is neither, it is the wire.
const PALE = 0xd2bf97;
const T = 0.03;

/** Steel deck plates from wall to wall, for a room option floorFn. */
export function plates(b, r) {
  const { x, z } = r;
  const y = r.y || 0;
  const W = x[1] - x[0];
  const D = z[1] - z[0];
  const nx = Math.max(1, Math.round(W / 1.6));
  const nz = Math.max(1, Math.round(D / 1.6));
  const quad = (m, a, c, e, f, h, o) => b.quad(m, { p: [[a, h, f], [c, h, f], [c, h, e], [a, h, e]], ...o }); // prettier-ignore
  quad('iron', x[0], x[1], z[0], z[1], y - 0.012, { tint: 'ink', seg: 3 });
  for (let i = 0; i < nx; i++)
    for (let j = 0; j < nz; j++) {
      const a = x[0] + (W * i) / nx + 0.012;
      const e = z[0] + (D * j) / nz + 0.012;
      quad('tread', a, a + W / nx - 0.024, e, e + D / nz - 0.024, y, { tint: (i * 7 + j * 3) % 5 ? 0x9c9a94 : 0x86847e, seg: 0.8 });
    }
  b.wall({ at: [(x[0] + x[1]) / 2, y - 0.4, (z[0] + z[1]) / 2], size: [W + 0.7, 0.4, D + 0.7], surf: 'metal' });
}
/** Foam to walk on, x0..x1 by z0..z1. */
export function mat(b, x0, x1, z0, z1, y = 0, tint = PALE) {
  const w = x1 - x0;
  const d = z1 - z0;
  const along = w > d;
  const n = Math.max(1, Math.round((along ? w : d) / 1.5));
  for (let i = 0; i < n; i++) {
    const c = ((along ? w : d) * (i + 0.5)) / n;
    const s = (along ? w : d) / n - 0.02;
    b.box('foam', {
      at: along ? [x0 + c, y, (z0 + z1) / 2] : [(x0 + x1) / 2, y, z0 + c],
      size: along ? [s, T, d] : [w, T, s],
      tint,
      bevel: 0.012,
      seg: 0.75,
      skip: 'y-',
    });
  }
  b.wall({ at: [(x0 + x1) / 2, y, (z0 + z1) / 2], size: [w, T, d], surf: 'foam', noBake: true });
}
/** How much of a footstep is left, by what it lands on; see Player and sneak.js. */
export const STEPS = { foam: 0.24, cloth: 0.4, carpet: 0.6, wood: 0.8, grate: 1, metal: 1.6 };

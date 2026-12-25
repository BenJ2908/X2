// Pell's tables, out on the terrazzo in front of the counter, and who generally has which.
import { sign } from '../../gfx/kit.js';
import { cardTable, cup, newspaper, pie, plates } from '../../gfx/decks/front.js';

/** F.tables: name -> { x, z, seats: [mark], top: height }. A seat is ready to hand to S.npc: floor height, facing the table. */
export function tables(b, F, T) {
  const D = [
    // Dunnock: the same table every night, his back to the promenade window
    ['dunnock', -4.7, -52.6, 2, 0.15],
    ['post', -4.4, -42.2, 2, 0.9],
    ['obuya', -4.8, -38.9, 2, -0.4],
    ['lot', -2.6, -53.9, 3, 0.4],
  ];
  F.tables = {};
  for (const [name, x, z, chairs, ry] of D) {
    let q;
    b.at({ x, z, ry }, () => (q = cardTable(b, { chairs, game: name === 'lot' })));
    const seats = (q?.seats || []).map((s) => {
      const yaw = Math.atan2(s.x - x, s.z - z);
      return { x: s.x, y: 0, z: s.z, yaw, seat: 0.46 };
    });
    F.tables[name] = { x, z, seats, top: 0.737 };
  }
  const at = (name, dx, dz) => [F.tables[name].x + dx, 0.737, F.tables[name].z + dz];
  plates(b, { at: at('dunnock', 0.12, -0.18), n: 1, r: 0.11 });
  pie(b, { at: at('dunnock', 0.12, -0.18).map((v, i) => v + (i === 1 ? 0.012 : 0)), r: 0.075 });
  cup(b, { at: at('dunnock', -0.24, 0.12), ry: 1 });
  cup(b, { at: at('post', 0.2, 0.1), ry: 2 });
  newspaper(b, { at: at('obuya', -0.08, 0.1), ry: 0.6, text: 'THE DAILY A|Forty-one worlds, one note. Again.' });
  cup(b, { at: at('obuya', 0.26, -0.16), ry: 0.4 });
  if (T.n !== 7 || T.path !== 'loyal') return;
  // two people who are not here. One of them has paid
  plates(b, { at: at('post', -0.05, -0.05), n: 1, r: 0.115 });
  pie(b, { at: at('post', -0.05, -0.05).map((v, i) => v + (i === 1 ? 0.012 : 0)), r: 0.08 });
  sign(b, '40', {
    style: 'notice',
    at: [at('post', 0.1, 0.02)[0], 0.7385, at('post', 0.1, 0.02)[2]],
    rot: [-Math.PI / 2, 0, 0.3],
    w: 0.13,
    h: 0.09,
    px: 420,
  });
  sign(b, 'IIII IIII IIII|IIII IIII III', {
    style: 'notice',
    at: [at('obuya', -0.05, 0.08)[0], 0.7395, at('obuya', -0.05, 0.08)[2]],
    rot: [-Math.PI / 2, 0, -0.2],
    w: 0.2,
    h: 0.2,
    px: 420,
  });
}

const BIN = { x: -7.69, y: 1.02, z: -48.9 };
/** The bread bin on Pell's counter, open at the top. The lid is hung by whoever is hiding in it. Returns its hinge. */
export function breadBin(b, shut) {
  const { x, y, z } = BIN;
  const w = 0.62;
  const d = 0.44;
  const h = 0.34;
  for (const s of [-1, 1])
    b.box('enamel', { at: [x + s * (d / 2 - 0.01), y, z], size: [0.02, h, w], tint: 'cream', bevel: 0.006, gloss: 0.6, skip: 'y-' });
  for (const s of [-1, 1])
    b.box('enamel', { at: [x, y, z + s * (w / 2 - 0.01)], size: [d - 0.04, h, 0.02], tint: 'cream', bevel: 0.006, gloss: 0.6, skip: 'y-' });
  sign(b, 'BREAD', { style: 'stencil', at: [x + d / 2 + 0.0015, y + 0.1, z], ry: Math.PI / 2, w: 0.4, h: 0.14, ink: '#6a2a24' });
  const hinge = { x: x - d / 2, y: y + h, z };
  if (shut) b.at(hinge, () => breadLid(b));
  return { ...BIN, ...hinge, cx: x };
}
/** Origin at the hinge along the back, reaching toward +x. */
export function breadLid(b) {
  b.box('enamel', { at: [0.22, 0, 0], size: [0.47, 0.03, 0.65], tint: 'bottle', bevel: 0.012, gloss: 0.6 });
  b.box('enamel', { at: [0.22, 0.03, 0], size: [0.36, 0.022, 0.52], tint: 'bottle', bevel: 0.01, gloss: 0.6 });
  b.lathe('brass', {
    at: [0.22, 0.05, 0],
    profile: [
      [0.012, 0],
      [0.012, 0.018],
      [0.026, 0.03],
      [0.02, 0.046],
      [0, 0.05],
    ],
    seg: 10,
  });
}

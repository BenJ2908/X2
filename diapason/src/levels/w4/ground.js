// The slates, laid over a round hull. The kit builds everything flat; drape() lets it down onto the curve.
import * as THREE from 'three';
import { hullField } from '../../gfx/decks/works.js';
import { cutRects } from '../../gfx/decks/works/common.js';
import { TRENCHES, ground, lean, slope } from './map.js';

const HALF = 88;
const FAR = 126;
const q = new THREE.Quaternion();
const v = new THREE.Vector3();

/** Run fn, then lower whatever it built (faces, colliders, lamps) onto the hull and lean it to suit. */
export function drape(b, fn) {
  const had = new Map();
  for (const m of b.cells.values()) for (const k of m.values()) had.set(k, k.nv);
  const c0 = b.colliders.length;
  const o0 = b.occluders.length;
  const l0 = b.lights.length;
  fn();
  for (const m of b.cells.values())
    for (const k of m.values())
      for (let i = had.get(k) || 0; i < k.nv; i++) {
        const x = k.pos[i * 3];
        const z = k.pos[i * 3 + 2];
        k.pos[i * 3 + 1] += ground(x, z);
        const [a, c] = slope(x, z);
        const [nx, ny, nz] = [k.nor[i * 4], k.nor[i * 4 + 1], k.nor[i * 4 + 2]];
        v.set(nx - a * ny, ny + a * nx + c * nz, nz - c * ny).normalize();
        k.nor[i * 4] = v.x * 32767;
        k.nor[i * 4 + 1] = v.y * 32767;
        k.nor[i * 4 + 2] = v.z * 32767;
      }
  for (const o of new Set([...b.colliders.slice(c0), ...b.occluders.slice(o0)])) {
    const [x, y, z] = o.c;
    lean(x, z, q);
    v.set(0, y, 0).applyQuaternion(q);
    o.c = [x + v.x, ground(x, z) + v.y, z + v.z];
    if (o.ax)
      o.ax = o.ax.map((d) =>
        v
          .set(...d)
          .applyQuaternion(q)
          .toArray(),
      );
  }
  for (const l of b.lights.slice(l0)) for (const k of ['pos', 'pos2']) if (l[k]) l[k] = [l[k][0], l[k][1] + ground(l[k][0], l[k][2]), l[k][2]];
}

const HOLES = TRENCHES.map((t) => t.r);

/** What you walk on: small boxes, each lying along the hull where it is. */
function floor(b) {
  const tile = (x0, z0, s) => {
    for (const r of cutRects([x0, z0, x0 + s, z0 + s], HOLES)) {
      const x = (r[0] + r[2]) / 2;
      const z = (r[1] + r[3]) / 2;
      lean(x, z, q);
      const e = new THREE.Euler().setFromQuaternion(q, 'YXZ');
      b.wall({
        at: [x, ground(x, z), z],
        rot: [e.x, e.y, e.z],
        size: [r[2] - r[0] + 0.02, 1.2, r[3] - r[1] + 0.02],
        surf: 'hull',
        noBake: true,
      });
      b.colliders.at(-1).c = v
        .set(0, -0.6, 0)
        .applyQuaternion(q)
        .add({ x, y: ground(x, z), z })
        .toArray(); // its top is the plating, not its foot
    }
  };
  for (let x = -FAR; x < FAR; x += 6)
    for (let z = -FAR; z < FAR; z += 6) {
      const inner = Math.abs(x + 3) < 60 && Math.abs(z + 3) < 72;
      if (inner) tile(x, z, 6);
      else for (const [i, j] of [[0, 0], [3, 0], [0, 3], [3, 3]]) tile(x + i, z + j, 3); // prettier-ignore
    }
  // the light only needs to know that there is something underneath
  for (let x = -90; x < 90; x += 30)
    for (let z = -90; z < 90; z += 30)
      for (const r of cutRects([x, z, x + 30, z + 30], HOLES)) {
        const c = [(r[0] + r[2]) / 2, (r[1] + r[3]) / 2];
        b.wall({ at: [c[0], ground(...c) - 1.4, c[1]], size: [r[2] - r[0], 1, r[3] - r[1]], ghost: true });
      }
}

/** Dark sheet under the plates, so that nothing shines up between them. */
function under(b) {
  for (let x = -FAR; x < FAR; x += 9)
    for (let z = -FAR; z < FAR; z += 9)
      for (const r of cutRects([x, z, x + 9, z + 9], HOLES)) {
        const y = -0.2;
        b.quad('iron', { tint: 'ink', nu: 1, nv: 1, p: [[r[0], y, r[3]], [r[2], y, r[3]], [r[2], y, r[1]], [r[0], y, r[1]]] }); // prettier-ignore
      }
}

export const NUMBERS = [
  { text: '4', at: [-13, 57], h: 15, ry: 0.06 },
  { text: '07', at: [14, -14], h: 11, tint: 'oxblood', ry: 0.3 },
  { text: '22', at: [-44, -30], h: 13, ry: -0.25 },
  { text: '3', at: [44, 32], h: 16, tint: 'mustard', ry: 0.2 },
];

/** They are slates, not mirrors: without this the sun leaves a white hole in the picture wherever you look towards it. */
function matt(b) {
  for (const [name, k] of b.cells.get('slates')) if (name !== 'iron') for (let i = 3; i < k.nv * 4; i += 4) k.col[i] = Math.min(255, k.col[i] * 1.5);
}

export function slates(b) {
  floor(b);
  drape(b, () => {
    under(b);
    // rivets are for the first few metres, where people look at their feet
    const near = [[0, 66, 6], [-7, 50, 4.5], [8.5, 51.5, 4]]; // prettier-ignore
    hullField(b, [-HALF, -HALF, HALF, HALF], 0, { solid: false, holes: HOLES, numbers: NUMBERS, near, seed: 'watch four', loose: 0.02, seg: 2.2 });
    const big = { solid: false, plate: [8, 6.4], seg: 3.2, loose: 0, gone: 0 };
    hullField(b, [-FAR, -FAR, FAR, -HALF], 0, { ...big, seed: 'n' });
    hullField(b, [-FAR, HALF, FAR, FAR], 0, { ...big, seed: 's' });
    hullField(b, [-FAR, -HALF, -HALF, HALF], 0, { ...big, seed: 'w' });
    hullField(b, [HALF, -HALF, FAR, HALF], 0, { ...big, seed: 'e' });
  });
  matt(b);
}

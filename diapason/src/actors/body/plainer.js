// The same body in fewer triangles, for when it is a long way off. Points close together become one point; triangles with nothing
// left in them go. No new points are made, so paint, bones and cloth stay exactly as they were.
//   thin(geometry, cell)        a copy that shares the points. cell: how close is close, in metres
//   steps(fine, plain)          what to wear by distance: [[picture points to a metre, geometry], …], the largest first
//   worn(steps, now, scale)     which of them to wear. now: the one worn at present; scale: picture points to a metre, there
import * as THREE from 'three';

const done = new WeakMap(); // geometry -> { cell: copy }

export function thin(geo, cell) {
  if (!geo.index) return geo;
  const had = done.get(geo) || done.set(geo, {}).get(geo);
  if (had[cell]) return had[cell];
  const P = geo.attributes.position.array;
  const idx = geo.index.array;
  const n = P.length / 3;
  const first = new Map();
  const to = new Uint32Array(n);
  for (let i = 0; i < n; i++) {
    const [x, y, z] = [0, 1, 2].map((k) => Math.round(P[i * 3 + k] / cell) + 512);
    const key = (x * 1024 + y) * 1024 + z;
    if (!first.has(key)) first.set(key, i);
    to[i] = first.get(key);
  }
  const out = [];
  const seen = new Set();
  for (let i = 0; i < idx.length; i += 3) {
    const [a, b, c] = [to[idx[i]], to[idx[i + 1]], to[idx[i + 2]]];
    if (a === b || b === c || a === c) continue;
    const [lo, mid, hi] = [a, b, c].sort((p, q) => p - q);
    const key = (lo * n + mid) * n + hi;
    if (seen.has(key)) continue; // a fold that has closed
    seen.add(key);
    out.push(a, b, c);
  }
  const g = (had[cell] = new THREE.BufferGeometry());
  for (const [k, v] of Object.entries(geo.attributes)) g.setAttribute(k, v);
  g.setIndex(new THREE.BufferAttribute(n > 65535 ? new Uint32Array(out) : new Uint16Array(out), 1));
  g.boundingSphere = geo.boundingSphere;
  g.boundingBox = geo.boundingBox;
  return g;
}

// A metre is 48 points high at 15 m on an ordinary screen and at 8 m on a phone held sideways. Each copy takes over where what
// it leaves out is about one point large.
export const steps = (fine, plain) => [
  [Infinity, fine],
  ...(plain === fine ? [] : [[48, plain]]),
  [28, thin(plain, 0.04)],
  [16, thin(plain, 0.07)],
  [9, thin(plain, 0.12)],
];
export function worn(list, now, scale) {
  let g = list[0][1];
  // it takes a little more to put the better one back on, so that nobody flickers on the line
  for (const [s, geo] of list) if (scale < (geo === now ? s * 1.1 : s)) g = geo;
  return g;
}

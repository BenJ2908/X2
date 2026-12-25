// The same thing in fewer triangles, for when it is a long way down the hall. Points close together become one point; triangles
// with nothing left in them go. No new points are made, so light, paint and bones stay exactly as they were.
import * as THREE from 'three';

const done = new WeakMap();

/** A copy of an indexed geometry that shares its points and has fewer triangles. cell: how close is close, in metres. */
export function thin(geo, cell) {
  if (done.has(geo)) return done.get(geo);
  const P = geo.attributes.position;
  const idx = geo.index;
  if (!idx) return geo;
  const out = [];
  const rep = new Map();
  const to = new Uint32Array(P.count);
  for (let i = 0; i < P.count; i++) {
    const k = `${Math.round(P.getX(i) / cell)},${Math.round(P.getY(i) / cell)},${Math.round(P.getZ(i) / cell)}`;
    if (!rep.has(k)) rep.set(k, i);
    to[i] = rep.get(k);
  }
  const seen = new Set();
  for (let i = 0; i < idx.count; i += 3) {
    const a = to[idx.getX(i)];
    const b = to[idx.getX(i + 1)];
    const c = to[idx.getX(i + 2)];
    if (a === b || b === c || a === c) continue;
    const k = [a, b, c].sort((p, q) => p - q).join();
    if (seen.has(k)) continue;
    seen.add(k);
    out.push(a, b, c);
  }
  const g = new THREE.BufferGeometry();
  for (const [k, v] of Object.entries(geo.attributes)) g.setAttribute(k, v);
  g.setIndex(P.count > 65535 ? new THREE.Uint32BufferAttribute(out, 1) : new THREE.Uint16BufferAttribute(out, 1));
  g.boundingSphere = geo.boundingSphere;
  g.boundingBox = geo.boundingBox;
  done.set(geo, g);
  return g;
}

/** People further off than the body's own cut-over (15 m) wear a plainer one: about a quarter of the triangles. */
export function lookThinner(body) {
  if (!body?.look?.geometry?.index) return;
  const from = body.look.far || body.look.geometry;
  body.look = { ...body.look, far: thin(from, body.look.far ? 0.035 : 0.05) };
}

// Where crew may stand, and who can see them there.
import { MACHINES } from '../machines.js';

/** Somewhere, however it was written: a mark's name, an actor, { x, y, z, yaw } or [x, y, z, yaw]. */
export function placeOf(G, m) {
  if (typeof m === 'string') {
    const k = G.level.marks.get(m);
    if (!k) throw new Error(`NPC: no mark "${m}"`);
    return { x: k.x, y: k.y, z: k.z, yaw: k.yaw, name: m };
  }
  if (Array.isArray(m)) return { x: m[0], y: m[1] || 0, z: m[2], yaw: m[3] };
  const p = m.pos || m;
  return { x: p.x, y: p.y ?? 0, z: p.z, yaw: m.yaw };
}

/** Is this spot in or just in front of a doorway narrow enough to block? */
export function inDoorway(L, x, y, z) {
  for (const p of L.portals || []) {
    const b = p.box;
    if (!b || y < b.min.y - 1 || y > b.max.y) continue;
    const w = b.max.x - b.min.x;
    const d = b.max.z - b.min.z;
    if (Math.max(w, d) > 3.6) continue;
    const gx = w < d ? 0.95 : 0.1;
    const gz = w < d ? 0.1 : 0.95;
    if (x > b.min.x - gx && x < b.max.x + gx && z > b.min.z - gz && z < b.max.z + gz) return true;
  }
  return false;
}

/** The nearest place to `p` that is walkable and not in anybody's way. Falls back to p itself. */
export function clearOf(L, p) {
  if (!L.nav || !inDoorway(L, p.x, p.y, p.z)) return p;
  for (let r = 0.75; r < 4; r += 0.5)
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 + r;
      const n = L.nav.node(p.x + Math.cos(a) * r, p.y, p.z + Math.sin(a) * r, 0.6);
      if (n && Math.abs(n.y - p.y) < 0.6 && !inDoorway(L, n.x, n.y, n.z)) return { ...p, x: n.x, y: n.y, z: n.z };
    }
  return p;
}

/** Nobody is looking at a point this high above p: it is behind the camera, or behind something. */
export function unseen(G, p, h = 1) {
  const cam = G.engine.camera;
  const c = cam.position;
  const e = cam.matrixWorld.elements;
  const x = p.x - c.x;
  const y = p.y + h - c.y;
  const z = p.z - c.z;
  const d = Math.hypot(x, y, z) || 1;
  if ((x * -e[8] + y * -e[9] + z * -e[10]) / d < 0.3) return d > 1.2;
  return !G.level.phys.sees(c.x, c.y, c.z, p.x, p.y + h, p.z);
}

/** Somewhere near the player, on the floor they are on, where a person could walk into view from. */
export function wings(G, min = 4, max = 10) {
  const { player: P, level: L } = G;
  if (!L.nav) return null;
  const me = L.nav.node(P.pos.x, P.pos.y, P.pos.z, 2);
  if (!me) return null;
  for (let i = 0; i < 18; i++) {
    const a = P.yaw + Math.PI + (Math.random() - 0.5) * (1.4 + i * 0.22);
    const r = min + (max - min) * Math.random();
    const n = L.nav.node(P.pos.x - Math.sin(a) * r, P.pos.y, P.pos.z - Math.cos(a) * r, 1);
    if (n && n.c === me.c && Math.abs(n.y - P.pos.y) < 1.6 && !inDoorway(L, n.x, n.y, n.z) && unseen(G, n)) return n;
  }
  return null;
}

/** How much room a look takes up. */
export const sizeOf = (look) => MACHINES[look]?.size || null;

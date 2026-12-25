// Where everything in Watch Four is, and the shape of the ground. One list of numbers for the building, the beats and the wave.
// x runs west to east, z runs from the fins and the mast (north, where the wave comes from) to the lock (south, +72), y is up.
import * as THREE from 'three';

// ---- the ground ------------------------------------------------------------------------------------------------------
// The hull is round. Nearly flat where you work, and then it goes away from you on every side.
const R = 1700;
const ROLL = 80;
const SPAN = [62, 74];
const AS = 65;
/** How far out you are: 1 where the hull starts to roll away, 1.3 the handrail, past 1.46 there is nothing holding you. */
export const out = (x, z) => ((Math.abs(x) / SPAN[0]) ** 4 + (Math.abs(z) / SPAN[1]) ** 4) ** 0.25;
export const RAIL = 1.27;
export const EDGE = 1.45;
/** Height of the plating. */
export function ground(x, z) {
  const d = Math.max(0, out(x, z) - 1) * AS;
  return -(x * x + z * z) / (2 * R) - (d * d) / (2 * ROLL);
}
const E = 0.05;
/** Which way it falls: [per metre east, per metre south]. */
export const slope = (x, z) => [(ground(x + E, z) - ground(x - E, z)) / (2 * E), (ground(x, z + E) - ground(x, z - E)) / (2 * E)];

const up = new THREE.Vector3(0, 1, 0);
const n = new THREE.Vector3();
const q = new THREE.Quaternion();
const w = new THREE.Quaternion();
const e = new THREE.Euler();
/** The turn that stands something upright on the plating at x, z. */
export function lean(x, z, to = new THREE.Quaternion()) {
  const [a, b] = slope(x, z);
  return to.setFromUnitVectors(up, n.set(-a, 1, -b).normalize());
}
/** A frame for b.at(): on the plating, square to it, turned by ry. */
export function stand(x, z, ry = 0, y = 0) {
  lean(x, z, q).multiply(w.setFromAxisAngle(up, ry));
  e.setFromQuaternion(q, 'YXZ');
  n.set(0, y, 0).applyQuaternion(q);
  return { x: x + n.x, y: ground(x, z) + n.y, z: z + n.z, rx: e.x, ry: e.y, rz: e.z };
}
/** A point in such a frame, in the world. */
export function point(x, z, ry, p) {
  lean(x, z, q).multiply(w.setFromAxisAngle(up, ry));
  const v = new THREE.Vector3(...p).applyQuaternion(q);
  return [x + v.x, ground(x, z) + v.y, z + v.z];
}

// ---- places ------------------------------------------------------------------------------------------------------------
/** The front of the lock house. F is the height of its floors. */
export const LOCK = { z: 72, F: ground(0, 72) + 0.05 };
export const CHAMBER = { x: [-1.7, 1.7], z: [72.55, 77.2] };
export const SUITS = { x: [-3.4, 3.4], z: [77.6, 84.4] };

/** x, z, ry, number. Open to the south, all of them, more or less: the wave comes from the north. */
export const LEES = [
  [-7, 50, 0.12, 1],
  [-31, 33, -0.16, 2],
  [-36, -3, 0.2, 3],
  [15, 16, -0.1, 4],
  [-3, -33, 0.08, 5],
  [27, -14, -0.2, 6],
  [47, -36, 0.14, 7],
];
/** x, z, ry, length, height, width */
export const RIDGES = [
  [7, 58, 0.12, 11],
  [-15, 41, -0.3, 9],
  [-25, 26, 0.2, 12],
  [-46, 24, 1.15, 10],
  [-22, 5, -0.15, 12],
  [-42, -14, 0.35, 12],
  [-21, -21, -0.45, 9],
  [12, -3, 0.2, 12],
  [27, 38, 1.35, 12],
  [36, 8, -0.25, 10],
  [-56, 2, 1.48, 18, 2.3, 3],
  [17, -34, 0.9, 8],
];
/** [x0, z0, x1, z1] and what trench() wants to know. */
export const TRENCHES = [
  { r: [-50, 12.4, -17, 15.8], planks: [9, 25], steps: 'both' },
  { r: [-2, -25, 32, -21.6], planks: [10, 27], steps: 'both' },
];
/** The limpet mines. */
export const MINES = [
  [8.5, 51.5, 0.4],
  [-37, 24.5, 1.1],
  [-31, -14.5, 2],
  [38, -36, 0.3],
  [58, -41, 1.7],
  [45, -62, 2.6],
];
export const HUT = { x: 6, z: 27, ry: 0.55 };
export const MAST_AT = { x: -10, z: -46 };
const FOOT = ground(MAST_AT.x, MAST_AT.z);
export const DECK = FOOT + 22;
const [FLIGHTS, LANDING, RISE] = [8, 1.9, 2.75];
/** The top of each flight of the mast's stairs, 0 to 7. The last one is the deck. */
export function landing(k) {
  const [c, s] = [Math.cos((-k * Math.PI) / 2), Math.sin((-k * Math.PI) / 2)];
  const at = [-LANDING * c - LANDING * s, LANDING * s - LANDING * c];
  return { x: MAST_AT.x + at[0], y: FOOT + (k + 1) * RISE, z: MAST_AT.z + at[1] };
}
/** Which landing somebody on the stairs should make for, given the one they were making for. */
export function climb(p, k) {
  while (k > 0 && p.y < FOOT + k * RISE - 1.2) k--;
  while (k < FLIGHTS - 1 && p.y > FOOT + (k + 1) * RISE + 0.8) k++;
  const q = landing(k);
  const there = Math.hypot(p.x - q.x, p.z - q.z) < 0.45 && Math.abs(p.y - q.y) < 0.6;
  return there && k < FLIGHTS - 1 ? k + 1 : k;
}
/** x, z, ry, w, h, d */
export const FINS = [
  [30, -29, 0.45, 12, 7],
  [48, -23, 0.35, 14, 9],
  [64, -33, 0.6, 12, 8],
  [33, -47, 0.4, 13, 9],
  [53, -49, 0.5, 16, 11, 4],
  [35, -66, 0.3, 12, 8],
  [60, -60, 0.65, 12, 9],
];
/** One plate that was never nailed down properly: x, z, ry. */
export const PLATE = [-30.6, 6.2, 0.35];
/** Two aerials north of the mast. From the top of it, the moon stands between them. */
export const AERIALS = [
  [-12.6, -71],
  [-5.2, -71],
];
/** x, z, ry */
export const AIR = [
  [3.8, 66, Math.PI],
  [-19, 34, 0.4],
  [-29, -5, 0.6],
  [11.5, 31, 0.9],
  [-4.6, -41, 0.4],
  [25, -19, 0.3],
  [44.5, -42, 0.5],
  [17, 48, 0.2],
];
/** One more on the platform of the mast, where the stairs come out, with hose enough for all of it. In the mast's own frame: x, z, ry */
export const DECK_AIR = [-2.72, 2.72, Math.PI * 0.75];
/** Lamp posts in three lines down the hull. */
export const LAMPS = [];
for (const [x0, bend, from, to] of [
  [-24, 5, -70, 62],
  [1, -4, -66, 63],
  [24, 6, -72, 58],
])
  for (let z = from, i = 0; z <= to; z += 13.2, i++) LAMPS.push([x0 + bend * Math.sin(z * 0.045 + x0), z + (i % 2)]);
LAMPS.push([52, -70], [50, -8], [70, -48], [48, 14], [-52, 44], [-50, -34], [-48, -58]);

const hyp = (x, z, p) => Math.hypot(x - p[0], z - p[1]);
/** 0 where the plates are bolted down (under shelters and houses), 1 where nothing stops them lifting. */
export function loose(x, z) {
  let k = Math.min(1, Math.max(0, (hyp(x, z, [0, 76]) - 8) / 5));
  const near = (p, a, b) => (k = Math.min(k, Math.max(0, (hyp(x, z, p) - a) / b)));
  for (const p of LEES) near(p, 2.6, 2);
  near([HUT.x, HUT.z], 3.4, 2);
  near([MAST_AT.x, MAST_AT.z], 4.4, 2);
  return k;
}
/** Under something the wave goes over? p is the player or anybody else: { x, y, z }, feet. */
export function sheltered(p) {
  if (p.y > ground(p.x, p.z) + 0.75) return true; // in the air, or up on something
  if (p.y < ground(p.x, p.z) - 0.9) return true; // down a trench
  if (p.z > LOCK.z - 0.2 && Math.abs(p.x) < 4) return true;
  if (hyp(p.x, p.z, [HUT.x, HUT.z]) < 2.1) return true;
  return !!leeAt(p);
}
export function leeAt(p, room = 0) {
  for (const l of LEES) {
    const dx = p.x - l[0];
    const dz = p.z - l[1];
    const c = Math.cos(l[2]);
    const s = Math.sin(l[2]);
    const x = dx * c - dz * s;
    const z = dx * s + dz * c;
    if (Math.abs(x) < 1.55 + room && z > -0.95 - room && z < 0.95 + room) return l;
  }
  return null;
}

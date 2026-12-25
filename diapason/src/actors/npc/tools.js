// Things crew work with that are bigger than a hand: a broom, a crate. Made once, carried by whoever needs one.
// The clips that go with them are added to the people's own list, unless that has learnt them by itself.
import * as THREE from 'three';
import { ModelBuilder } from '../../gfx/builder.js';
import { CLIPS, grip } from '../body/clips.js';

const SWISH = 2.1; // strokes: radians per second

/** Where the broom is, in the body's frame: top and foot of the stick. Metres for somebody 1.76 m tall. */
function stroke(t, out) {
  const s = Math.sin(t * SWISH);
  const c = Math.cos(t * SWISH);
  out.fx = 0.05 + 0.42 * s;
  out.fy = 0.02 + 0.05 * Math.max(0, -c); // lifts a little on the way back
  out.fz = 0.74 - 0.1 * c;
  out.tx = 0.04 - 0.1 * s;
  out.ty = 1.36;
  out.tz = 0.2;
  return out;
}
const Q = {};
CLIPS.sweep ||= {
  dur: 0,
  in: 0.45,
  fn(P, b, t) {
    const q = stroke(t, Q);
    b.sweepT = t;
    const at = (k) => [q.tx + (q.fx - q.tx) * k, q.ty + (q.fy - q.ty) * k, q.tz + (q.fz - q.tz) * k];
    const [x, y, z] = at(0.14);
    const [u, v, w] = at(0.44);
    b.hand(P, 1, x, y, z, { twist: 0.5, bend: 0.1, swing: 0.5, force: true });
    b.hand(P, -1, u, v, w, { twist: 1.1, bend: 0.1, swing: 0.35, force: true });
    grip(P, 1, 'fist');
    grip(P, -1, 'fist');
  },
};

const shapes = new Map();
const MAKE = {
  broom(b) {
    b.cyl('walnut', { at: [0, 0.1, 0], r: 0.013, h: 1.32, seg: 7, bevel: 0.004 });
    b.cyl('brass', { at: [0, 0.1, 0], r: 0.018, h: 0.05, seg: 8, bevel: 0.003 });
    b.box('walnut', { at: [0, 0.066, 0], size: [0.36, 0.036, 0.055], bevel: 0.008 });
    b.box('cloth', { at: [0, 0, 0], size: [0.35, 0.068, 0.05], bevel: 0.004, tint: 0xb89a5a });
    b.box('cloth', { at: [0, 0.056, 0], size: [0.352, 0.008, 0.053], bevel: 0.002, tint: 0x8a3226 });
  },
  crate(b) {
    b.box('walnut', { at: [0, -0.13, 0], size: [0.42, 0.28, 0.32], bevel: 0.008 });
    for (const y of [-0.12, 0.1]) b.box('brass', { at: [0, y, 0], size: [0.426, 0.02, 0.326], bevel: 0.003 });
    b.box('enamel', { at: [0, -0.05, -0.162], size: [0.2, 0.09, 0.004], bevel: 0, tint: 'cream' });
    b.box('enamel', { at: [0, -0.02, -0.165], size: [0.14, 0.014, 0.004], bevel: 0, tint: 'oxide' });
  },
};

/** One of the above, lit like the body that carries it. */
export function toolMesh(G, kind, u) {
  let g = shapes.get(kind);
  if (!g) {
    const b = new ModelBuilder();
    MAKE[kind](b);
    shapes.set(kind, (g = b.geometry()));
  }
  const m = new THREE.Mesh(g, G.engine.mats.actor(u, {}));
  m.name = kind;
  return m;
}

const _y = new THREE.Vector3();
const UP = new THREE.Vector3(0, 1, 0);
const _q = new THREE.Quaternion();
/** Put the tool where the hands are. k: size of the body, 1 for 1.76 m. */
export function poseTool(mesh, kind, body, speed = 0) {
  const k = body.t || 1;
  if (kind === 'broom') {
    const q = stroke(body.sweepT || 0, Q);
    mesh.position.set(q.fx * k, q.fy, -q.fz * k);
    _y.set((q.tx - q.fx) * k, q.ty * k - q.fy, -(q.tz - q.fz) * k).normalize();
    mesh.quaternion.setFromUnitVectors(UP, _y);
    mesh.quaternion.multiply(_q.setFromAxisAngle(UP, 0.35 * Math.cos((body.sweepT || 0) * SWISH)));
  } else {
    const w = body.gait ? body.gait.walk * 0.012 * Math.sin(body.gait.phase * Math.PI * 4) : 0;
    mesh.position.set(0, (1.0 + w) * k, -0.43 * k);
    mesh.rotation.set(0.04 + speed * 0.012, 0, w * 2);
  }
}

// Where the work is done. A rig has the strobe, whatever moves, and knows where to look from:
//   strobe, grip            the instrument and the hands (see strobe.js, grip.js)
//   how, lift               'tee' or 'tap', and whether up and down turn it too
//   stand(), yaw            where the person stands, and which way they face
//   shot(tall), up(h)       where the camera goes for the work, and to look up; tall: the screen is upright
//   move(dt, s)             once a frame. s: { k (how loud, 0..1), cents, angle, push, away, lamp, tap }
//   song(top)               it is true: let it sing. top: something stops the wave at this height
//   level                   how high the wave has got        spot   where its sounds come from
import * as THREE from 'three';
import { Cable } from './cable.js';
import { Grip } from './grip.js';
import { EYE, Strobe } from './strobe.js';

const v = new THREE.Vector3();
const near = (a, b, d) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) < d;

/** One pair of hands to a level; whoever is working has them. */
export function handsOf(L) {
  if (!L.grip) {
    const g = (L.grip = new Grip(L));
    L.add({
      dispose() {
        g.dispose();
        if (L.grip === g) L.grip = null;
      },
    });
  }
  return L.grip;
}
/** Start compiling what will be needed, so that nothing stutters when it is first seen. */
export function ready(L, ...objects) {
  const E = L.G.engine;
  if (!E.post?.hdr) return;
  const was = E.renderer.getRenderTarget();
  E.renderer.setRenderTarget(E.post.hdr);
  for (const o of objects) E.renderer.compile(o, E.camera, L.scene);
  E.renderer.setRenderTarget(was);
}

/** What is there to stand on, and is there a desk in the way? Heights above the mark. */
function footing(L, m) {
  const c = Math.cos(m.yaw);
  const s = Math.sin(m.yaw);
  const drop = (x, z) => {
    const h = L.phys?.ray?.(m.x + x * c + z * s, m.y + 1.8, m.z - x * s + z * c, 0, -1, 0, 3);
    return h ? m.y + 1.8 - h.t - m.y : 0;
  };
  const h = drop(0.2, -0.42);
  return h > 0.5 ? { z: -0.06, step: Math.max(0, Math.min(0.4, drop(0.2, -0.06))) } : { z: -0.42, step: Math.max(0, h) };
}

/** A strobe on its column. o: { at, ry, plate, number, scale, … }. Lives in the level until it is reset. */
export function standStrobe(L, o) {
  const m = { x: o.at[0], y: o.at[1], z: o.at[2], yaw: o.ry || 0 };
  const s = new Strobe(L, { ...footing(L, m), ...o });
  (L.strobes ||= []).push(s);
  L.add(s);
  return s;
}

export class StringRig {
  /** m: { x, y, z, yaw } the mark. o: the mode's options. */
  constructor(L, m, o) {
    this.L = L;
    this.how = 'tee';
    this.lift = false;
    this.strobe = o.strobe || (L.strobes || []).find((s) => near(s.root.position, m, 0.7)) || standStrobe(L, { at: [m.x, m.y, m.z], ry: m.yaw, plate: o.plate, number: o.number });
    const root = this.strobe.root;
    this.mat = root.matrixWorld;
    this.reach = o.reach || 1.9;
    const p = this.at(0, 0, -this.reach);
    this.cable = o.cable || (L.cables || []).find((c) => Math.hypot(c.root.position.x - p.x, c.root.position.z - p.z) < 0.5);
    if (!this.cable) {
      // one of the building's strings: put a sheath over it that can move
      const roof = L.phys?.ray?.(m.x, m.y + 2.2, m.z, 0, 1, 0, 60);
      this.cable = L.add(new Cable(L, { at: [p.x, m.y, p.z], ry: m.yaw, r: (o.r || 0.34) * 1.035, up: o.up || (roof ? 2.2 + roof.t : 18), sheath: true }));
      ready(L, this.cable.root);
    }
    this.grip = handsOf(L);
    this.spot = this.at(0, 1.6, -this.reach + 0.4, new THREE.Vector3());
  }
  /** A point in the frame of the stand: x right, y up from the mark, z back toward the person. */
  at(x, y, z, out = new THREE.Vector3()) {
    return out.set(x, y, z).applyMatrix4(this.mat);
  }
  begin() {
    this.grip.to(this.strobe.peg, 'tee');
  }
  shot(tall) {
    const { x, z } = this.strobe;
    if (tall) return { pos: this.at(x - 0.13, EYE + 0.27, z + 1.3), look: this.at(x - 0.035, EYE - 0.07, z), fov: 62 };
    return { pos: this.at(x - 0.5, EYE + 0.19, z + 1.12), look: this.at(x - 0.17, EYE - 0.115, z), fov: 47 };
  }
  /** Where the person stands. */
  stand() {
    return this.at(this.strobe.x - 0.16, 0, this.strobe.z + 0.98);
  }
  get yaw() {
    return this.strobe.root.rotation.y;
  }
  up(h, tall) {
    const { x, z } = this.strobe;
    return { pos: this.at(x - 0.3, EYE + 0.3, z + 1.25), look: this.at(0, h, -this.reach), fov: tall ? 74 : 62 };
  }
  get level() {
    return this.cable.front ?? 999;
  }
  song(top) {
    this.cable.run?.(top);
  }
  move(dt, s) {
    this.cable.sing?.(s.k, dt);
    this.grip.update(dt, s);
  }
  /** Leave everything as it should stand when nobody is there. rest: how much the string goes on humming. */
  end(rest) {
    this.grip.leave();
    this.strobe.idle();
    this.cable.sing?.(0, 0);
    if (rest !== undefined) this.cable.rest = rest;
  }
  /** How high above the floor a point in the world is. */
  height(p) {
    return v.fromArray(p).y - this.strobe.root.position.y;
  }
}

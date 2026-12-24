// Solid things that travel: lifts, crane loads, trams, blast plates. Anyone standing on one is carried along.
import * as THREE from 'three';
import { ModelBuilder } from '../gfx/builder.js';
import { clamp, smooth } from '../core/util.js';

export class Mover {
  /**
   * o: { at:[x,y,z], ry, build(b) | mesh, cols:[{ c:[x,y,z] offset, h:[half sizes], surf, see, shot }], sound }
   * build receives a ModelBuilder in the mover's own frame. Colliders are boxes in the same frame.
   */
  constructor(L, o) {
    this.L = L;
    this.root = new THREE.Group();
    this.pos = this.root.position.fromArray(o.at);
    this.ry = this.root.rotation.y = o.ry || 0;
    this.vel = [0, 0, 0];
    if (o.build) {
      const mats = L.G.engine.mats;
      const b = new ModelBuilder();
      o.build(b);
      this.u = mats.actorUniforms();
      this.mesh = new THREE.Mesh(b.geometry(), mats.actor(this.u, {}));
      this.root.add(this.mesh);
    } else if (o.mesh) this.root.add(o.mesh);
    this.cols = (o.cols || []).map((c) =>
      Object.assign(L.phys.addDynamic({ type: 'box', c: [0, 0, 0], h: c.h, surf: c.surf || 'metal', see: c.see, noShot: c.shot === false }), {
        off: c.c,
        vel: this.vel,
      }),
    );
    this.o = o;
    this._place();
    L.add(this);
  }
  /** Glide to a point (and yaw). Resolves on arrival. ease: 'smooth' | 'linear' | 'fall' */
  moveTo(p, sec = 2, o = {}) {
    this.job?.ok();
    return new Promise((ok) => {
      const to = Array.isArray(p) ? p : [p.x, p.y, p.z];
      this.job = { from: this.pos.toArray(), to, r0: this.ry, r1: o.ry ?? this.ry, t: 0, sec: Math.max(0.01, sec), ease: o.ease || 'smooth', ok };
    });
  }
  _place() {
    const c = Math.cos(this.ry);
    const s = Math.sin(this.ry);
    for (const k of this.cols) {
      k.c = [this.pos.x + k.off[0] * c + k.off[2] * s, this.pos.y + k.off[1], this.pos.z - k.off[0] * s + k.off[2] * c];
      k.ax = [
        [c, 0, -s],
        [0, 1, 0],
        [s, 0, c],
      ];
      this.L.phys.touch(k);
    }
    this.root.rotation.y = this.ry;
  }
  update(dt) {
    const j = this.job;
    const v = this.vel;
    v[0] = v[1] = v[2] = 0;
    if (j && dt > 0) {
      j.t += dt;
      const t = clamp(j.t / j.sec);
      const k = j.ease === 'linear' ? t : j.ease === 'fall' ? t * t : smooth(t);
      const old = [this.pos.x, this.pos.y, this.pos.z];
      this.pos.set(j.from[0] + (j.to[0] - j.from[0]) * k, j.from[1] + (j.to[1] - j.from[1]) * k, j.from[2] + (j.to[2] - j.from[2]) * k);
      this.ry = j.r0 + (j.r1 - j.r0) * k;
      v[0] = (this.pos.x - old[0]) / dt;
      v[1] = (this.pos.y - old[1]) / dt;
      v[2] = (this.pos.z - old[2]) / dt;
      this._place();
      if (t >= 1) {
        this.job = null;
        j.ok();
      }
    }
    if (this.u) this.L.light(this.u, this.pos.x, this.pos.y + 1, this.pos.z);
  }
  dispose() {
    for (const c of this.cols) this.L.phys.remove(c);
    this.mesh?.geometry.dispose();
    this.mesh?.material.dispose();
  }
}

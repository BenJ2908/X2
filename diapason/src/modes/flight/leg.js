// One stretch of the Gap: the walls from the exterior builder, everything solid in it, and whatever the pieces put there.
import * as THREE from 'three';
import { buildGap } from '../../gfx/backdrop/gap.js';
import { Geo, K } from '../../gfx/backdrop/geo.js';
import { cityMaterial } from '../../gfx/backdrop/citymat.js';
import { LAMP, Lamps, Wires, sag } from '../../gfx/backdrop/lights.js';
import { makeRng } from '../../core/util.js';
import { Solids, Walls } from './solids.js';
import { dress } from './dress.js';

export { K, LAMP, sag };

export class Leg {
  constructor(F, plan) {
    this.F = F;
    this.plan = plan;
    this.lane = plan.lane;
    const { G, stage } = F;
    const o = plan.o;
    const tight = o.width < 640;
    this.gap = buildGap(G, {
      length: plan.length, width: o.width, seed: o.seed || `leg${plan.n}`, sun: stage.sun, haze: o.haze, couplers: plan.couplers.map((c) => c.z), hammers: plan.hammers.map((h) => h.z),
      cranes: o.cranes ?? (tight ? 0 : 8), wires: o.wires ?? 10, wrecks: o.wrecks ?? (tight ? 3 : 6), ...(plan.intake ? {} : { intake: false }),
    }); // prettier-ignore
    this.width = o.width;
    this.solids = new Solids(plan.length);
    this.solids.walls = Walls.read(this.gap);
    // our own walls know about balconies and streets; the plain boxes do not
    const flat = (b) => (b.kind === 'wall' && (b.h[0] === 262 || b.h[0] === 60)) || b.kind === 'rib';
    for (const b of this.gap.colliders) if (!this.solids.walls || !flat(b)) this.solids.box(b);
    this._clear();
    this.rng = makeRng(`${o.seed || 'leg'}:${plan.n}`);
    this.geo = new Geo();
    this.lamps = new Lamps();
    this.wires = new Wires();
    this.group = new THREE.Group();
    this.passes = []; // { x, y, z, r }: openings the boat goes through; the air says so
    this.group.add(this.gap.group);
    this.insts = plan.pieces.map((p) => (p.inst = new p.type(F, p, this)));
    for (const p of plan.pieces) {
      p.inst.furnish?.();
      dress(this, p.clear ? { ...p, len: p.clear } : p); // clear: nothing of that kind further on than this
    }
    this._finish();
    if (o.dark) {
      for (let i = 0; i < 8; i++) this.gap.setDistrict(i, false);
      for (const t of this.gap.trams) t.v = 0;
    }
    this.group.visible = false;
    stage.scene.add(this.group);
  }
  /** Wrecks and trams that would stand in the lane by chance are somebody else's problem. */
  _clear() {
    const p = new THREE.Vector3();
    for (const w of this.gap.wrecks) {
      this.lane.at(w.pos.z, p);
      if (Math.hypot(w.pos.x - p.x, w.pos.y - p.y) < w.r + this.lane.width(w.pos.z) + 12) w.root.visible = w.col.on = false;
    }
    for (const t of this.gap.trams) {
      this.lane.at(t.z, p);
      const y = t.pts[0][1] + (t.pts.at(-1)[1] - t.pts[0][1]) * ((p.x + this.gap.width / 2) / this.gap.width);
      if (Math.abs(y - 25 - p.y) < 60) t.root.visible = t.col.on = false;
    }
  }
  box(c, h, kind = 'frame') {
    return this.solids.box({ c, h, kind, on: true });
  }
  /** Lamps in metres. */
  lamp(p, colour, power, size, o) {
    this.lamps.add(p, colour, power, size / 100, { district: 15, ...o }); // ours stay lit when the city does not
  }
  _finish() {
    const { u } = this.gap;
    const g = this.geo;
    this.own = [];
    if (g.nv) {
      for (let i = 0; i < g.uv.length; i++) g.uv[i] *= 0.01; // modelled in metres
      const m = new THREE.Mesh(g.build(), cityMaterial(u, { paint: true }));
      m.name = 'near things';
      m.frustumCulled = false;
      this.group.add(m);
      this.own.push(m);
    }
    if (this.wired) {
      const m = this.wires.build(u);
      m.scale.setScalar(100);
      this.group.add(m);
      this.own.push(m);
    }
    this.lamp([0, 900, 300], LAMP.AMBER, 0, 1);
    const l = this.lamps.build(u);
    this.group.add(l);
    this.own.push(l);
  }
  wire(pts, w = 0.0016) {
    this.wired = true;
    this.wires.add(
      pts.map((p) => [p[0] / 100, p[1] / 100, p[2] / 100]),
      w,
    );
  }
  show(on) {
    this.group.visible = on;
  }
  update(dt) {
    this.gap.update(dt);
  }
  dispose() {
    this.F.herds.drop(this);
    for (const i of this.insts) i.dispose?.();
    this.group.removeFromParent();
    for (const m of this.own) {
      m.geometry.dispose();
      m.material.dispose();
    }
    this.gap.dispose();
  }
}

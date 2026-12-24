// The station's doors are swell shutters: stacks of louvres that roll open and fold up into the lintel.
import * as THREE from 'three';
import { ModelBuilder } from '../gfx/builder.js';
import { damp, clamp } from '../core/util.js';

export class Door {
  /** spec: { id, x,y,z, ry, w, h, cells:[a,b], type:'louvre'|'heavy', locked, auto (default true), tint, stay (stays open once opened) } */
  constructor(L, s) {
    Object.assign(this, {
      L,
      id: s.id,
      spec: s,
      w: s.w,
      h: s.h,
      locked: !!s.locked,
      auto: s.auto ?? true,
      stay: !!s.stay,
      open: 0,
      want: 0,
      shut: true,
      type: s.type || 'louvre',
      pos: new THREE.Vector3(s.x, s.y, s.z),
      hold: 0,
      forced: null,
    });
    this.root = new THREE.Group();
    this.root.position.copy(this.pos);
    this.root.rotation.y = s.ry;
    const mats = L.G.engine.mats;
    this.u = mats.actorUniforms();
    this.mat = mats.actor(this.u, { weave: false });
    const heavy = this.type === 'heavy',
      n = (this.n = Math.max(3, Math.round(s.h / (heavy ? 0.52 : 0.3)))),
      sh = (this.sh = s.h / n),
      b = new ModelBuilder(),
      t = s.tint || (heavy ? 'oxide' : 'bottle'),
      th = heavy ? 0.2 : 0.09;
    b.extrude('enamel', {
      tint: t,
      at: [-s.w / 2 + 0.02, 0, 0],
      rot: [0, Math.PI / 2, 0],
      d: s.w - 0.04,
      bevel: 0.008,
      shape: [
        [-th / 2, -sh * 0.46],
        [th / 2, -sh * 0.52],
        [th / 2, sh * 0.4],
        [th * 0.16, sh * 0.52],
        [-th / 2, sh * 0.48],
      ],
    });
    b.box('brass', { at: [0, -sh * 0.5, th / 2 + 0.004], size: [s.w - 0.12, 0.022, 0.012], bevel: 0.003 }).box('brass', {
      at: [0, -sh * 0.5, -th / 2 - 0.004],
      size: [s.w - 0.12, 0.022, 0.012],
      bevel: 0.003,
    });
    for (const q of [-1, 1])
      b.box('iron', { tint: 'ink', at: [q * (s.w / 2 - 0.05), -sh * 0.42, 0], size: [0.08, sh * 0.84, th + 0.03], bevel: 0.008 });
    if (heavy)
      for (const q of [-0.5, 0, 0.5])
        b.box('enamel', { tint: 'ochre', at: [q * s.w * 0.6, -sh * 0.2, th / 2], size: [0.34, sh * 0.4, 0.03], bevel: 0.01 });
    this.mesh = new THREE.InstancedMesh(b.geometry(), this.mat, n);
    this.mesh.frustumCulled = false;
    this.root.add(this.mesh);
    const k = new ModelBuilder();
    for (const q of [-1, 1]) k.box('iron', { tint: 'ink', at: [q * (s.w / 2 + 0.08), 1.38, 0], size: [0.1, 0.16, 0.5], bevel: 0.01 });
    this.lampU = mats.actorUniforms();
    const lb = new ModelBuilder();
    for (const q of [-1, 1])
      for (const e of [-1, 1])
        lb.box('glowing', { tint: 'white', power: 2.4, at: [q * (s.w / 2 + 0.08), 1.42, e * 0.256], size: [0.05, 0.08, 0.012], bevel: 0.004 });
    this.lamp = new THREE.Mesh(lb.geometry(), mats.actor(this.lampU, { weave: false }));
    this.root.add(this.lamp);
    if (s.w > 3 || s.lamp === false) this.lamp.visible = false;
    this.col = L.phys.addDynamic({
      type: 'box',
      c: [s.x, s.y + s.h / 2, s.z],
      h: [s.w / 2, s.h / 2, Math.max(th / 2, 0.12)],
      ax: [
        [Math.cos(s.ry), 0, -Math.sin(s.ry)],
        [0, 1, 0],
        [Math.sin(s.ry), 0, Math.cos(s.ry)],
      ],
      surf: 'metal',
    });
    this._o = new THREE.Object3D();
    this._pose();
    L.doors.set(this.id, this);
    this._block();
  }
  _block() {
    const s = this.spec,
      a = Math.abs(Math.sin(s.ry)) > 0.5,
      hx = a ? 0.5 : s.w / 2,
      hz = a ? s.w / 2 : 0.5;
    this.L.nav?.block('door:' + this.id, [s.x - hx, s.y - 0.5, s.z - hz, s.x + hx, s.y + s.h, s.z + hz], this.locked && this.open < 0.5);
  }
  lock(on = true) {
    this.locked = on;
    if (on) {
      this.forced = null;
      this.want = 0;
    }
    this._block();
    this.L.G.events.emit('door', { id: this.id, locked: on });
    return this;
  }
  unlock() {
    return this.lock(false);
  }
  /** Force open (true), force shut (false) or hand back to automatic (null). */
  force(v) {
    this.forced = v;
    if (v) {
      this.locked = false;
      this._block();
    }
    return this;
  }
  _pose() {
    const e = this.open,
      o = this._o;
    for (let i = 0; i < this.n; i++) {
      const t = clamp(e * 1.6 - (i / this.n) * 0.0, 0, 1),
        rot = clamp(e * 3) * Math.PI * 0.5,
        y0 = this.sh * (i + 0.5),
        top = this.h - 0.02 + (i / this.n) * 0.16,
        y = y0 + (top - y0) * (t < 0.2 ? 0 : (t - 0.2) / 0.8);
      o.position.set(0, y, 0);
      o.rotation.set(rot, 0, 0);
      o.scale.setScalar(1);
      o.updateMatrix();
      this.mesh.setMatrixAt(i, o.matrix);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
  }
  update(dt) {
    const G = this.L.G,
      p = this.pos;
    let near = false;
    if (this.auto && !this.locked) {
      const R = this.spec.reach || 2.6;
      const c = (q) => Math.hypot(q.x - p.x, q.z - p.z) < R + this.w * 0.25 && Math.abs(q.y - p.y) < 2.2;
      if (G.player?.active !== false && G.player && c(G.player.pos)) near = true;
      if (!near && this.L.actors)
        for (const a of this.L.actors)
          if (!a.dead && a.opensDoors !== false && c(a.pos)) {
            near = true;
            break;
          }
    }
    if (near) this.hold = 1.1;
    else this.hold -= dt;
    let want = this.forced !== null ? (this.forced ? 1 : 0) : !this.locked && this.auto && this.hold > 0 ? 1 : 0;
    if (this.stay && this.open > 0.9 && !this.locked) want = 1;
    if (want !== this.want) {
      this.want = want;
      G.audio?.at?.(this.type === 'heavy' ? 'door_heavy' : 'door', p, { rate: want ? 1 : 0.92 });
    }
    const old = this.open;
    const sp = this.type === 'heavy' ? 1.1 : 2.6;
    this.open += clamp(want - this.open, -dt * sp, dt * sp);
    if (this.open !== old) {
      this._pose();
      this.shut = this.open < 0.02;
      const was = this.col.on;
      this.col.on = this.open < 0.55;
      if (was !== this.col.on) this._block();
    }
    this.L.light(this.u, p.x, p.y + 1.4, p.z);
    const g = this.lampU.uFlash.value;
    if (this.locked) g.set(1.0, 0.12, 0.04, 1.2);
    else g.set(0.25, 1.0, 0.55, 0.9);
  }
}
/** Build every door that the plan (or a level) asked for. */
export function hangDoors(L) {
  for (const s of L.doorSpecs || []) L.add(new Door(L, s));
}

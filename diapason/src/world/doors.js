// The station's doors are swell shutters: stacks of louvres that roll open and fold up into the lintel.
import * as THREE from 'three';
import { ModelBuilder } from '../gfx/builder.js';
import { damp, clamp } from '../core/util.js';

/** Swell shade: bellied like an aerofoil, a brass bead along the lip, dark where it tucks under the next one. */
function louvreSlat(b, w, sh, th, tint, foot) {
  const half = (t) => (th / 2) * (0.28 + 0.72 * Math.sin(Math.PI * Math.pow(t, 0.72)));
  const front = [];
  for (let i = 0; i <= 7; i++) front.push([half(i / 7), sh * (-0.47 + 0.9 * (i / 7))]);
  const back = front.map(([x, y]) => [-x, y]).reverse();
  b.sweep('enamel', { path: [[-w / 2 + 0.05, 0, 0], [w / 2 - 0.05, 0, 0]], profile: [...front, ...back], closed: true, crease: 1, tint }); // prettier-ignore
  b.box('rubber', { at: [0, sh * 0.42, 0], size: [w - 0.1, sh * 0.1, th * 0.36], bevel: 0 });
  for (const e of [-1, 1]) b.box('brass', { at: [0, -sh * 0.47, e * th * 0.17], size: [w - 0.1, 0.014, 0.012], bevel: 0.004 });
  guides(b, w, sh, th);
  if (!foot) return;
  for (const e of [-1, 1]) {
    b.box('brass', { at: [0, -sh * 0.4, e * th * 0.4], size: [w - 0.3, sh * 0.42, 0.016], bevel: 0.005 });
    for (const x of [-w * 0.24, w * 0.24])
      b.tube('brass', { r: 0.011, radial: 8, bend: 0.03, path: [[x - 0.1, sh * 0.16, e * th * 0.42], [x - 0.1, sh * 0.16, e * (th * 0.42 + 0.06)], [x + 0.1, sh * 0.16, e * (th * 0.42 + 0.06)], [x + 0.1, sh * 0.16, e * th * 0.42]] }); // prettier-ignore
  }
  b.box('rubber', { at: [0, -sh * 0.5, 0], size: [w - 0.1, 0.02, th * 0.6], bevel: 0.004 });
}
/** Blast plate: thick steel, ribbed and riveted, with a painted warning band along the bottom. */
function plateSlat(b, w, sh, th, tint, foot) {
  const W = w - 0.1;
  b.box('enamel', { at: [0, -sh * 0.5, 0], size: [W, sh * 0.985, th * 0.6], tint, bevel: 0.01 });
  const bays = Math.max(2, Math.round(W / 0.62));
  for (const e of [-1, 1]) {
    const z = e * th * 0.36;
    for (const y of [-sh * 0.48, sh * 0.34]) b.box('enamel', { at: [0, y, z], size: [W, sh * 0.13, th * 0.28], tint, bevel: 0.012 });
    for (let i = 0; i <= bays; i++) {
      const x = -W / 2 + 0.04 + ((W - 0.08) * i) / bays;
      if (!foot) b.box('enamel', { at: [x, -sh * 0.36, z], size: [0.07, sh * 0.72, th * 0.24], tint, bevel: 0.01 });
      for (const y of [-sh * 0.415, sh * 0.405])
        b.at({ x, y, z: e * th * 0.5, rx: (e * Math.PI) / 2 }, () => b.sphere('steel', { at: [0, -0.012, 0], r: 0.018, from: 0, seg: 8, rings: 3 }));
    }
    if (foot) {
      const h = sh * 0.62;
      const step = 0.19;
      const zb = e * (th * 0.3 + 0.004);
      b.box('enamel', { at: [0, -sh * 0.33, zb], size: [W - 0.06, h, 0.006], tint: 'ink', bevel: 0 });
      for (let x = -W / 2 + 0.05; x + step * 0.5 + h * 0.8 < W / 2 - 0.03; x += step)
        b.at({ x: e * x, y: -sh * 0.33, z: zb + e * 0.0035, ry: e > 0 ? 0 : Math.PI }, () =>
          b.extrude('enamel', { shape: [[0, 0], [step * 0.5, 0], [step * 0.5 + h * 0.8, h], [h * 0.8, h]], d: 0.002, bevel: 0, tint: 'ochre' }), // prettier-ignore
        );
    }
  }
  guides(b, w, sh, th);
  if (foot) b.box('rubber', { at: [0, -sh * 0.51, 0], size: [W, 0.02, th * 0.5], bevel: 0.004 });
}
/** Runners at each end that ride in the frame. */
function guides(b, w, sh, th) {
  for (const q of [-1, 1]) b.box('iron', { tint: 'ink', at: [q * (w / 2 - 0.045), -sh * 0.42, 0], size: [0.075, sh * 0.84, th + 0.02], bevel: 0.008 });
}

export class Door {
  /** spec: { id, x,y,z, ry, w, h, cells:[a,b], type:'louvre'|'heavy', locked, auto (default true), tint, stay (stays open once opened), open (starts held open), speed } */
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
    const heavy = this.type === 'heavy';
    const n = (this.n = Math.max(3, Math.round(s.h / (heavy ? 0.52 : 0.3))));
    const sh = (this.sh = s.h / n);
    const th = heavy ? 0.2 : 0.1;
    const tint = s.tint || (heavy ? 'oxide' : 'bottle');
    const slat = (foot) => {
      const b = new ModelBuilder();
      (heavy ? plateSlat : louvreSlat)(b, s.w, sh, th, tint, foot);
      return b.geometry();
    };
    this.foot = new THREE.Mesh(slat(true), this.mat); // the bottom slat carries the handles and the seal
    this.foot.matrixAutoUpdate = false;
    this.mesh = new THREE.InstancedMesh(slat(false), this.mat, n - 1);
    this.mesh.frustumCulled = false;
    this.root.add(this.mesh, this.foot);
    // red or green jewel on both posts, both sides
    this.lampU = mats.actorUniforms();
    const lb = new ModelBuilder();
    const out = (s.dep ?? 0.4) / 2 + 0.112;
    for (const q of [-1, 1])
      for (const e of [-1, 1])
        lb.at({ x: q * (s.w / 2 + 0.08), y: 1.5, z: e * out, rx: (e * Math.PI) / 2 }, () =>
          lb.sphere('glass', { tint: 'ink', at: [0, -0.012, 0], r: 0.03, from: 0, seg: 14, rings: 5 }),
        );
    this.lamp = new THREE.Mesh(lb.geometry(), mats.actor(this.lampU, { weave: false }));
    this.lamp.visible = s.lamp !== false;
    this.root.add(this.lamp);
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
    if (s.open) this.set(1);
    this._block();
  }
  /** Put it where it belongs at once: 1 held open, 0 held shut. */
  set(v) {
    this.open = this.want = v;
    this.forced = !!v;
    this.shut = !v;
    this.col.on = !v;
    this._pose();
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
      if (i) this.mesh.setMatrixAt(i - 1, o.matrix);
      else this.foot.matrix.copy(o.matrix);
    }
    this.foot.matrixWorldNeedsUpdate = true;
    this.mesh.instanceMatrix.needsUpdate = true;
  }
  /** Every new start hangs its own. The materials are left to the collector: throwing them away would throw away their shader too. */
  dispose() {
    for (const m of [this.mesh, this.foot, this.lamp]) m.geometry.dispose();
    this.mesh.dispose();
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
    const sp = this.spec.speed ?? (this.type === 'heavy' ? 1.1 : 2.6);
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
    if (this.locked) g.set(1.0, 0.045, 0.02, 1.1);
    else g.set(0.05, 0.55, 0.24, 1);
  }
}
/** Build every door that the plan (or a level) asked for. */
export function hangDoors(L) {
  for (const s of L.doorSpecs || []) L.add(new Door(L, s));
}

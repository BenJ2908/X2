// The moving parts of the strike desk, hung on the desk that the bridge builds with live: true.
// They stand there before the mode begins and stay as they were left when it ends. Everything about where they are is in
// `s`, numbers from 0 to 1; the mode changes the numbers and this file moves the brass.
import * as THREE from 'three';
import { gunMaterial, RigBuilder } from '../../gfx/guns/rig.js';
import { clamp, damp } from '../../core/util.js';
import * as M from './models.js';
import { Moon } from './outside.js';
import { Tea } from './room.js';

const AMBER = [0x7a4a1c, 11];
const MINT = [0x3f7862, 9];
const V = () => new THREE.Vector3();
const _v = V();
const _a = V();
const _q = new THREE.Quaternion();
const _e = new THREE.Euler();
const UP = new THREE.Vector3(0, 1, 0);

/** An empty at one of the frames strikeDesk() gives back. */
export function hang(root, f) {
  const o = new THREE.Object3D();
  o.position.set(f.x, f.y, f.z);
  o.quaternion.fromArray(f.q);
  root.add(o);
  return o;
}

export class Desk {
  /** F: the frames from strikeDesk(b, { live: true }). o: { tea: a cup and two pencils on the leather } */
  constructor(G, L, F, o = {}) {
    this.G = G;
    this.L = L;
    this.F = F;
    const mats = G.engine.mats;
    this.root = new THREE.Group();
    this.root.name = 'strike desk';
    this.u = mats.actorUniforms();
    this.mat = gunMaterial(mats, this.u);
    this.ink = M.printMaterial(mats, this.u);
    const env = L.cellAt?.(F.lever.x, F.lever.y, F.lever.z)?.env;
    if (env) this.mat.envMap = this.ink.envMap = env;
    // the desk's own axes: x along it, y up from the top of the steps, z toward the operator
    const s = F.stand;
    this.ry = s.ry || 0;
    this.frame = new THREE.Matrix4().makeRotationY(this.ry).setPosition(s.x - Math.sin(this.ry), s.y, s.z - Math.cos(this.ry));
    this.center = this.point(0, 1.1, 0);
    this.s = { keys: [0, 0], locks: [0, 0], cover: 0, knob: 0, lever: 0, turn: 0, door: 0, cards: [0, 0, 0, 0, 0, 0], lamps: [0, 0, 0, 0, 0, 0], jam: 0 };
    this.shake = 0; // how hard the station is ringing, 0..1
    this.t = 0;
    this.relight = 0;
    this._keys();
    this._board();
    this._under();
    this._jewels();
    if (o.tea) this.tea = new Tea(this);
    this.apply();
    this._light();
    this._warm();
  }
  /** A point in the desk's own axes, in the world. */
  point(x, y, z, out = V()) {
    return out.set(x, y, z).applyMatrix4(this.frame);
  }
  mesh(geometry, parent, material = this.mat) {
    const m = new THREE.Mesh(geometry, material);
    parent.add(m);
    return m;
  }

  // ---- parts ------------------------------------------------------------------------------------------------------
  _keys() {
    this.keys = this.F.keys.map((f, i) => {
      const tint = i ? 'bottle' : 'oxblood';
      const base = hang(this.root, f);
      return { base, part: this.mesh(M.key(tint), base), fob: this.mesh(M.fob(tint), this.root), a: 0, b: 0, va: 0, vb: 0, last: V(), v: V(), ready: false };
    });
  }
  _board() {
    const { F, root } = this;
    this.cover = hang(root, F.cover);
    this.lid = this.mesh(M.cover(), this.cover);
    this.glassMat = new THREE.MeshStandardMaterial({ color: 0x000000, roughness: 0.04, metalness: 0, envMap: this.mat.envMap, envMapIntensity: 1.6, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
    this.glass = this.mesh((this.glassGeo = M.panes()), this.lid, this.glassMat);
    this.glass.renderOrder = 5;
    this.knobBase = hang(root, F.knob);
    this.knob = this.mesh(M.knob(), this.knobBase);
    this.own = [];
    const print = (list, parent) => {
      const g = M.faces(list);
      this.own.push(g);
      return this.mesh(g, parent, this.ink);
    };
    print([{ id: 'stop', disc: 0.0315, at: [0, 0, 0.0792] }], this.knob);
    this.leverBase = hang(root, F.lever);
    this.lever = this.mesh(M.lever(), this.leverBase);
    print(
      [
        { id: 'play', w: 0.09, h: 0.0325, r: 0.0239, at: [0, 0.5146, 0] },
        { id: 'listen', w: 0.09, h: 0.0325, r: 0.0239, at: [0, 0.5146, 0], ry: Math.PI },
      ],
      this.lever,
    );
    this.doorBase = hang(root, F.door);
    this.door = this.mesh(M.door(), this.doorBase);
    print([{ id: 'unuse', w: 0.13, h: 0.03, at: [0.13, 0.012, 0.0066] }], this.door);
  }
  _under() {
    const { F, root } = this;
    const lie = new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 0, -1), new THREE.Vector3(-1, 0, 0), new THREE.Vector3(0, 1, 0));
    this.cards = F.rack.slots.map((f, i) => {
      const base = hang(root, f);
      const m = this.mesh(M.card(i), base);
      m.quaternion.setFromRotationMatrix(lie);
      m.visible = false;
      return m;
    });
    this.yoke = hang(root, F.yoke);
  }
  /** What is put in the yoke: 'key' (the tuner's own) or 'pipe' (the B flat). */
  jamWith(what) {
    this.jam?.removeFromParent();
    this.jam = this.mesh(what === 'pipe' ? M.pipe() : M.pitchKey(), this.yoke);
    this.jam.userData.what = what;
    this.jam.visible = false;
    return this.jam;
  }
  /** All the little lamps in one piece of geometry; lighting one rewrites its few vertices. */
  _jewels() {
    const { F } = this;
    const b = new RigBuilder({ detail: 1 });
    b.skin = null;
    this.jewels = [];
    const put = (f, x, y, z, r, [tint, power], up) => {
      _q.fromArray(f.q);
      _e.setFromQuaternion(_q, 'YXZ');
      b.at({ x: f.x, y: f.y, z: f.z, rx: _e.x, ry: _e.y, rz: _e.z }, () => {
        b.at({ x, y, z, rx: up ? 0 : Math.PI / 2 }, () => {
          b.torus('brass', { at: [0, 0.0006, 0], R: r * 1.18, r: r * 0.28, seg: 14, tubeSeg: 6, gloss: 0.8 });
          const from = b.bucket().nv;
          b.sphere('glowing', { at: [0, -r * 0.55, 0], r, sy: 0.85, seg: 12, rings: 7, tint });
          this.jewels.push({ from, to: b.bucket().nv, power, v: -1 });
        });
      });
    };
    for (const f of F.keys) put(f, 0, 0.11, -0.0195, 0.0085, AMBER);
    for (const f of F.lamps) put(f, 0, -0.0005, 0, 0.0058, MINT, true);
    for (const f of F.rack.lamps) put(f, 0, 0, 0, 0.0058, MINT);
    this.lampGeo = b.geometry();
    this.mesh(this.lampGeo, this.root);
  }
  _lamp(i, v) {
    const j = this.jewels[i];
    if (Math.abs(j.v - v) < 0.012) return;
    j.v = v;
    const a = this.lampGeo.attributes.aMat;
    for (let k = j.from; k < j.to; k++) a.array[k * 4 + 2] = j.power * v;
    a.needsUpdate = true;
  }

  // ---- where everything is --------------------------------------------------------------------------------------------
  apply() {
    const { s } = this;
    for (let i = 0; i < 2; i++) {
      this.keys[i].part.rotation.z = -Math.PI / 2 - Math.PI * s.keys[i];
      this._lamp(i, s.locks[i]);
    }
    this.lid.rotation.x = (this.F.cover.open ?? -1.72) * s.cover;
    this.knob.position.z = (this.F.knob.travel ?? 0.06) * s.knob;
    const { rest = -0.12, pull = 0.75 } = this.F.lever;
    this.lever.rotation.set(rest + (pull - rest) * s.lever, -Math.PI * s.turn, 0);
    this.door.rotation.y = (this.F.door.open ?? -1.9) * s.door;
    for (let i = 0; i < 6; i++) {
      this.cards[i].position.z = 0.099 - 0.185 * s.cards[i];
      this._lamp(2 + i, s.lamps[i]);
      this._lamp(8 + i, s.lamps[i]);
    }
    if (this.jam) this.jam.position.y = 0.21 * (1 - s.jam);
  }
  /** Put everything straight at once. 'shut': glass down, nothing turned. 'ready': their key turned, glass up, stop drawn. */
  put(how) {
    const { s } = this;
    this.going = null;
    const on = how === 'ready' ? 1 : 0;
    Object.assign(s, { cover: on, knob: on, lever: 0, turn: 0, door: 0, jam: 0 });
    s.keys[0] = s.locks[0] = 0;
    s.keys[1] = s.locks[1] = on;
    s.cards.fill(0);
    s.lamps.fill(0);
    for (const c of this.cards) c.visible = false;
    if (this.jam) this.jam.visible = false;
    this.apply();
    return this;
  }
  /** Two frames of a proving nobody can see, while the loading card is up: whatever the endings need is compiled by then. */
  _warm() {
    const bd = this.L.backdrop;
    if (!bd?.strike || !bd.tacet) return;
    this.moon = new Moon(this.G, this.L);
    this.fresh = 3;
    bd.strike(0.1, 0.02);
    bd.listen?.(0.01);
  }
  _cool() {
    const bd = this.L.backdrop;
    bd.strike(0);
    bd.listen?.(0);
    bd.setHammer?.(0);
    this.moon.set({});
  }
  _light() {
    const p = this.center;
    this.L.light(this.u, p.x, p.y + 0.15, p.z);
  }
  update(dt) {
    this.t += dt;
    if (this.fresh && !--this.fresh) this._cool();
    this.relight -= dt;
    if (this.relight <= 0) {
      this.relight = 0.1;
      this._light();
    }
    if (this.going) {
      const [n, speed] = this.going;
      this.s[n] = Math.min(1, this.s[n] + Math.max(0.12, (1 - this.s[n]) * speed) * dt);
      if (this.s[n] === 1) this.going = null;
    }
    this.apply();
    if (this.shake > 0.001) {
      // the smallest parts are the first to feel it
      const n = this.shake * (this.G.settings.reduce ? 0.3 : 1);
      this.knob.position.x = Math.sin(this.t * 71) * 0.0004 * n;
      this.lid.rotation.x += Math.sin(this.t * 63) * 0.0018 * n;
    }
    for (const k of this.keys) this._swing(k, dt);
    this.tea?.update(dt, this.shake);
  }
  /** A tag on a chain: it is left behind when the key turns, and it hears the station before you do. */
  _swing(k, dt) {
    if (dt <= 0) return;
    k.part.updateWorldMatrix(true, false);
    _v.set(-0.0405, 0, 0.0685).applyMatrix4(k.part.matrixWorld);
    if (!k.ready) k.last.copy(_v);
    k.ready = true;
    _a.subVectors(_v, k.last).divideScalar(dt); // how fast it is being dragged along
    const ax = clamp((_a.x - k.v.x) / dt, -30, 30);
    const az = clamp((_a.z - k.v.z) / dt, -30, 30);
    k.v.copy(_a);
    k.last.copy(_v);
    const n = Math.max(1, Math.ceil(dt / 0.012));
    const h = dt / n;
    const w = this.shake * 9;
    for (let i = 0; i < n; i++) {
      k.va += (-105 * k.a + az * 11 + Math.sin(this.t * 9.7 + i) * w - 1.9 * k.va) * h;
      k.vb += (-105 * k.b - ax * 11 + Math.sin(this.t * 10.9 + 2 + i) * w - 1.9 * k.vb) * h;
      k.a += k.va * h;
      k.b += k.vb * h;
    }
    k.a = clamp(k.a, -1.1, 1.1);
    k.b = clamp(k.b, -1.1, 1.1);
    k.fob.position.copy(_v);
    k.fob.quaternion.setFromAxisAngle(UP, this.ry).multiply(_q.setFromEuler(_e.set(k.a, 0, k.b, 'XYZ')));
  }
  /** Something has gone over its detent and goes the rest of the way by itself: [name in s, how fast]. */
  carry(what) {
    this.going = what;
  }
  /** Fade one of the numbers in s.locks or s.lamps. */
  glow(list, i, to, dt, speed = 6) {
    list[i] = damp(list[i], to, speed, dt);
  }
  dispose() {
    this.root.removeFromParent();
    this.last?.hands?.dispose();
    this.last = null;
    this.tea?.dispose();
    this.moon?.dispose();
    for (const g of [...this.own, this.glassGeo, this.lampGeo]) g.dispose();
    for (const m of [this.mat, this.ink, this.glassMat]) m.dispose();
    M.release();
    if (this.L.strikeDesk === this) this.L.strikeDesk = null;
  }
}

/**
 * Put the moving parts on a desk that was built with live: true, and leave them there. Call it in a level's setup.
 * F: the frames from strikeDesk() or buildBridge().strike. o: { as: 'shut' | 'ready', tea }. The mode and strikeShow find it by themselves.
 */
export function placeDesk(G, L, F, o = {}) {
  if (L.strikeDesk) return L.strikeDesk.put(o.as || 'shut');
  const d = new Desk(G, L, F, o);
  d.put(o.as || 'shut');
  L.strikeDesk = L.add(d);
  return d;
}

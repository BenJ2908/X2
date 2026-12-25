// What every machine body has in common: one skinned mesh, its own light, hit shapes that move with the joints,
// clips on a clock, and the small springs that make a hit look like a hit. Same interface as Body (docs/ARCHITECTURE.md).
import * as THREE from 'three';
import { Spring, angleDelta, clamp } from '../../core/util.js';
import { modelOf, machineMaterial } from './rig.js';

const _a = new THREE.Vector3();
const _b = new THREE.Vector3();
const _o = new THREE.Vector3();
const _d = new THREE.Vector3();
const _m = new THREE.Matrix4();

export class Machine {
  /**
   * kind: name of the shared model, build(rb): authors it the first time.
   * o: { shadow: radius of the contact shadow, height, reach: how far poses stray beyond the rest pose (culling) }
   */
  constructor(G, kind, build, o = {}) {
    this.G = G;
    this.kind = kind;
    this.height = o.height || 1;
    this.root = new THREE.Group();
    this.root.name = kind;
    this.u = G.engine.mats.actorUniforms();
    this.mat = machineMaterial(G.engine.mats, this.u);
    const r = modelOf(kind, build).make(this.mat, o.reach);
    this.mesh = r.mesh;
    this.j = r.j;
    this.skeleton = r.skeleton;
    this.near = r.near;
    this.far = r.far;
    this.farAt = o.farAt ?? 5 + this.height * 6; // metres from the eye at which the plainer copy takes over
    this.root.add(this.mesh);
    this.shadow = o.shadow ? contactShadow(o.shadow) : null;
    if (this.shadow) this.root.add(this.shadow);
    /** { part, joint, a:[x,y,z], b?:[x,y,z], r } round shapes, or { part, joint, box:[hx,hy,hz], a } square ones. */
    this.shapes = [];
    this.broad = o.height || 1; // radius of the ball around the middle that a ray must touch first
    this.clips = {};
    this.act = null;
    this.t = (kind.length * 7.31 + ++count * 2.17) % 50; // so that two of a kind never move together
    this.flash = 0;
    this.lean = { x: new Spring(90, 9), z: new Spring(90, 9) }; // tilt from being hit, radians
    this.sink = new Spring(160, 13); // bob from being hit, metres
    this.look = { yaw: 0, pitch: 0 };
    this.ruined = 0;
    this._stale = true;
  }

  // ---- what the brains call ----------------------------------------------------------------
  /** Machines carry their weapons built in. */
  setHeld() {}
  /** Point the business end: yaw as the world sees it (0 is -z), pitch up positive. */
  aim(yaw, pitch = 0) {
    this.look.yaw = yaw;
    this.look.pitch = pitch;
    this.aimed = 0.4; // seconds before it forgets
  }
  /** Start a clip; returns how long it lasts in seconds, or 0 if this machine does not know it. */
  play(clip, o = {}) {
    const c = this.clips[clip];
    if (!c) return 0;
    const dur = c.dur / (o.speed || 1);
    this.act = { name: c.is || clip, t: 0, k: 0, dur, loop: o.loop ?? !!c.loop, hold: o.hold ?? !!c.hold };
    this.onPlay?.(this.act);
    return dur;
  }
  stopClip(name) {
    if (this.act && (!name || this.act.name === name)) this.act = null;
  }
  /** Progress 0..1 of a clip that is running, otherwise -1. */
  in(name) {
    return this.act?.name === name ? this.act.k : -1;
  }
  flinch(hit, dmg = 10) {
    const k = clamp(dmg / 40, 0.15, 1.2) * (this.flinchK ?? 1);
    this.flash = Math.min(1, this.flash + 0.35 + k * 0.4);
    const d = hit?.dir;
    if (!d) return;
    const c = Math.cos(this.root.rotation.y);
    const s = Math.sin(this.root.rotation.y);
    this.lean.x.kick(-(d.x * s + d.z * c) * -3.2 * k);
    this.lean.z.kick(-(d.x * c - d.z * s) * 3.2 * k);
    this.sink.kick(-0.5 * k);
  }
  fall(hit, actor) {
    this.act = null;
    this.ruined = 0;
    this.wreck?.(hit, actor);
  }

  // ---- every frame -------------------------------------------------------------------------
  update(dt, a) {
    this.t += dt;
    this.aimed = Math.max(0, (this.aimed || 0) - dt);
    const c = this.act;
    if (c) {
      c.t += dt;
      if (c.t >= c.dur) {
        if (c.loop) c.t %= c.dur;
        else if (c.hold) c.t = c.dur;
        else this.act = null;
      }
      c.k = clamp(c.t / c.dur);
    }
    this.lean.x.step(dt);
    this.lean.z.step(dt);
    this.sink.step(dt);
    this.flash = Math.max(0, this.flash - dt * 7);
    this.u.uFlash.value.w = this.flash * this.flash * 0.7;
    if (a.down) {
      this.ruined += dt;
      this.ruin(dt, a);
    } else this.animate(dt, a);
    if (this.shadow && !a.down) this._ground(a);
    this._detail();
    this._stale = true;
  }
  /** Same skeleton, same paint, a third of the triangles. */
  _detail() {
    const e = this.G.engine.camera?.position;
    if (!e || !this.far) return;
    const p = this.root.position;
    const d = Math.hypot(e.x - p.x, e.y - p.y, e.z - p.z);
    const plain = this.mesh.geometry === this.far;
    if (plain ? d < this.farAt * 0.92 : d > this.farAt) this.mesh.geometry = plain ? this.near : this.far;
  }
  /** The shadow stays on the floor when the machine leaves it. */
  _ground(a) {
    const off = a.air || a.grounded === false;
    const y = off ? a.L?.phys?.floor(a.pos.x, a.pos.z, a.pos.y + 0.5, 6) : null;
    this.shadow.visible = !off || (y !== null && y !== undefined);
    this.shadow.position.y = 0.012 + (off && this.shadow.visible ? y - a.pos.y : 0);
  }
  /** Each machine moves its joints here… */
  animate() {}
  /** …and here once it is down; this.ruined counts the seconds. */
  ruin(dt, a) {
    this.animate(dt, a);
  }
  /** Where aim() points, relative to the way the actor faces. Straight ahead when nobody has aimed lately. */
  aimYaw(a, max = Math.PI) {
    return this.aimed > 0 ? clamp(angleDelta(a.yaw, this.look.yaw), -max, max) : 0;
  }

  // ---- where things are --------------------------------------------------------------------
  _fresh() {
    if (!this._stale) return;
    this.root.updateMatrixWorld(true);
    this._stale = false;
  }
  /** A point in a joint's frame, in the world. */
  spot(out, joint, x = 0, y = 0, z = 0) {
    this._fresh();
    return out.set(x, y, z).applyMatrix4(this.j[joint].matrixWorld);
  }
  muzzle(out = new THREE.Vector3()) {
    return this.head(out);
  }
  head(out = new THREE.Vector3()) {
    return out.copy(this.root.position).setY(this.root.position.y + this.height * 0.8);
  }

  /** Nearest hit shape along a ray: { t, part, x,y,z, nx,ny,nz } or null. */
  rayHit(actor, o, d, max) {
    const p = this.root.position;
    const mx = p.x - o.x;
    const my = p.y + this.height * 0.5 - o.y;
    const mz = p.z - o.z;
    const along = mx * d.x + my * d.y + mz * d.z;
    const off = mx * mx + my * my + mz * mz - along * along;
    if (off > this.broad * this.broad || along < -this.broad || along > max + this.broad) return null;
    this._fresh();
    let best = null;
    let bt = max;
    for (const s of this.shapes) {
      if (s.off) continue;
      const M = this.j[s.joint].matrixWorld;
      const h = s.box ? rayBox(M, s, o, d, bt) : rayPill(_a.fromArray(s.a).applyMatrix4(M), s.b && _b.fromArray(s.b).applyMatrix4(M), s.r, o, d, bt);
      if (h && h.t <= bt) {
        bt = h.t;
        best = h;
        best.part = s.part;
      }
    }
    if (best) {
      best.x = o.x + d.x * bt;
      best.y = o.y + d.y * bt;
      best.z = o.z + d.z * bt;
    }
    return best;
  }

  dispose() {
    this.skeleton.dispose();
    this.mat.dispose();
    this.extra?.dispose?.();
  }
}
let count = 0;

/** Ray against a capsule from a to b (or a ball at a). */
function rayPill(a, b, r, o, d, max) {
  const ox = o.x - a.x;
  const oy = o.y - a.y;
  const oz = o.z - a.z;
  if (b) {
    const bx = b.x - a.x;
    const by = b.y - a.y;
    const bz = b.z - a.z;
    const bb = bx * bx + by * by + bz * bz;
    const bd = bx * d.x + by * d.y + bz * d.z;
    const bo = bx * ox + by * oy + bz * oz;
    const od = ox * d.x + oy * d.y + oz * d.z;
    const oo = ox * ox + oy * oy + oz * oz;
    const A = bb - bd * bd;
    const B = bb * od - bo * bd;
    const C = bb * oo - bo * bo - r * r * bb;
    const h = B * B - A * C;
    if (A > 1e-9 && h >= 0) {
      const t = (-B - Math.sqrt(h)) / A;
      const y = bo + t * bd;
      if (y > 0 && y < bb && t >= 0 && t <= max) {
        const k = y / bb;
        return { t, nx: (ox + d.x * t - bx * k) / r, ny: (oy + d.y * t - by * k) / r, nz: (oz + d.z * t - bz * k) / r };
      }
    }
    const p = rayBall(ox, oy, oz, r, d, max);
    const q = rayBall(o.x - b.x, o.y - b.y, o.z - b.z, r, d, max);
    return p && q ? (p.t < q.t ? p : q) : p || q;
  }
  return rayBall(ox, oy, oz, r, d, max);
}
function rayBall(x, y, z, r, d, max) {
  const b = x * d.x + y * d.y + z * d.z;
  const c = x * x + y * y + z * z - r * r;
  const h = b * b - c;
  if (h < 0) return null;
  let t = -b - Math.sqrt(h);
  if (t < 0) t = c < 0 ? 0 : -1;
  if (t < 0 || t > max) return null;
  return { t, nx: (x + d.x * t) / r, ny: (y + d.y * t) / r, nz: (z + d.z * t) / r };
}
/** Ray against a box fixed to a joint. */
function rayBox(M, s, o, d, max) {
  _m.copy(M).invert();
  _o.set(o.x, o.y, o.z).applyMatrix4(_m);
  _d.set(o.x + d.x, o.y + d.y, o.z + d.z)
    .applyMatrix4(_m)
    .sub(_o); // not normalised, so t stays in metres when a joint is squashed
  const O = [_o.x - s.a[0], _o.y - s.a[1], _o.z - s.a[2]];
  const D = [_d.x, _d.y, _d.z];
  let t0 = 0;
  let t1 = max;
  let ax = -1;
  for (let i = 0; i < 3; i++) {
    if (Math.abs(D[i]) < 1e-8) {
      if (Math.abs(O[i]) > s.box[i]) return null;
      continue;
    }
    const p = (-Math.sign(D[i]) * s.box[i] - O[i]) / D[i];
    const q = (Math.sign(D[i]) * s.box[i] - O[i]) / D[i];
    if (p > t0) {
      t0 = p;
      ax = i;
    }
    t1 = Math.min(t1, q);
    if (t0 > t1) return null;
  }
  _a.set(0, ax < 0 ? 1 : 0, 0);
  if (ax >= 0) _a.setComponent(ax, -Math.sign(D[ax]));
  _a.transformDirection(M);
  return { t: t0, nx: _a.x, ny: _a.y, nz: _a.z };
}

// ---- contact shadow ---------------------------------------------------------------------------
const disc = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2);
let inkMat = null;
/** Soft dark patch that sits a machine on the floor. The lamps are baked, so nothing else would. */
export function contactShadow(r, depth = r) {
  inkMat ||= new THREE.ShaderMaterial({
    name: 'contact',
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -3,
    polygonOffsetUnits: -3,
    vertexShader: 'varying vec2 q; void main(){ q = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }',
    fragmentShader:
      'varying vec2 q; void main(){ float d = 1.0 - clamp( dot( q, q ), 0.0, 1.0 ); gl_FragColor = vec4( 0.0, 0.0, 0.0, d * d * .62 ); }',
  });
  const m = new THREE.Mesh(disc, inkMat);
  m.scale.set(r, 1, depth);
  m.position.y = 0.012;
  m.renderOrder = 2;
  return m;
}

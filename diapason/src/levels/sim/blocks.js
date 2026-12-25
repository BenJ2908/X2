// THE ROOM THAT BECOMES ANOTHER ROOM. Padded blocks come up through the floor and down out of the ceiling; when they have stopped,
// the people in the hall know their way about it, because the way about each of the rooms was worked out while the hall was loading.
//
//   const B = new Blocks(S, L);        in setup(), after L.sim = prepare(L)
//   await B.become('ring');            clatter, about four seconds. B.now is the name of the room, B.busy while it moves
//   B.set('ring' | null);              at once; null for the bare floor
import * as THREE from 'three';
import { Nav } from '../../world/nav.js';
import { clamp, makeRng } from '../../core/util.js';
import { cushionOf } from './cushion.js';
import { HALL, KIT, ROOMS } from './map.js';

const RISE = 0.85; // seconds for one block to come up, or down
const SINK = 0.6;
const SPREAD = 2.3; // seconds between the first block to move and the last

const _m = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _p = new THREE.Vector3();
const _s = new THREE.Vector3(1, 1, 1);
const _c = new THREE.Color();
const Y = new THREE.Vector3(0, 1, 0);

/** The solid parts of one block, as boxes in its own frame: [centre, half sizes, tilt]. */
function solids(kind) {
  const { w, d, h, round } = KIT[kind];
  if (round) return [{ cyl: true, c: [0, h / 2, 0], r: w / 2, hh: h / 2 }];
  if (kind !== 'ramp') return [{ c: [0, h / 2, 0], h: [w / 2, h / 2, d / 2] }];
  const a = Math.atan2(h, d);
  const T = 0.14;
  const out = [{ c: [0, h / 2 - T * Math.cos(a), -T * Math.sin(a)], h: [w / 2, T, Math.hypot(h, d) / 2], tilt: a }];
  for (let i = 1; i < 6; i++) {
    const top = (h * i) / 6 - 0.12; // filled in underneath, in steps that stay below the slope
    out.push({ c: [0, top / 2, d / 2 - (d * (i + 0.5)) / 6], h: [w / 2, top / 2, d / 12] });
  }
  return out;
}

function colliderOf(p, x, y, z, a) {
  const c = Math.cos(a);
  const s = Math.sin(a);
  const at = [x + p.c[0] * c + p.c[2] * s, y + p.c[1], z - p.c[0] * s + p.c[2] * c];
  const base = { c: at, y: at[1], surf: 'foam', vel: [0, 0, 0] };
  if (p.cyl) return { ...base, type: 'cyl', r: p.r, hh: p.hh };
  const n = [0, Math.cos(p.tilt || 0), Math.sin(p.tilt || 0)];
  const turn = (v) => [v[0] * c + v[2] * s, v[1], -v[0] * s + v[2] * c];
  return { ...base, type: 'box', h: p.h, ax: [turn([1, 0, 0]), turn(n), turn([0, -n[2], n[1]])] };
}

/** Once, when the hall is loaded: every block of every room as something solid that can be switched on, and the way about each room. */
export function prepare(L) {
  const rng = makeRng('blocks');
  const rooms = {};
  for (const [id, R] of Object.entries(ROOMS))
    rooms[id] = R.blocks.map(([kind, x, z, a]) => {
      const K = KIT[kind];
      const y = K.y || 0;
      const cols = solids(kind).map((p) => L.phys.add(colliderOf(p, x, y, z, a)));
      for (const c of cols) c.on = false;
      // where it waits: under the floor with its lid just below it, or over the ceiling with its foot flush
      const away = K.drop ? HALL.h - y + 0.02 : -(K.h + 0.14);
      return { kind, K, room: id, x, y, z, a, cols, away, k: 0, to: 0, t: 0, off: away, tint: 0.94 + rng() * 0.12, sway: 0, swing: 0 };
    });
  const boxes = [...L.cells.values()].filter((c) => c.nav && c.box).map((c) => c.box);
  for (const p of L.portals) if (L.cells.get(p.a).nav && L.cells.get(p.b).nav) boxes.push([...p.box.min, ...p.box.max]);
  const navs = { none: L.nav };
  for (const id in rooms) {
    for (const b of rooms[id]) for (const c of b.cols) c.on = true;
    navs[id] = new Nav(L.phys, boxes);
    for (const b of rooms[id]) for (const c of b.cols) c.on = false;
  }
  return { rooms, navs };
}

export class Blocks {
  constructor(S, L) {
    this.S = S;
    this.L = L;
    this.G = L.G;
    this.now = null;
    this.busy = false;
    this.time = 0;
    this.root = new THREE.Group();
    this.root.name = 'blocks';
    const mats = this.G.engine.mats;
    this.u = mats.actorUniforms();
    this.mat = mats.actor(this.u, {});
    this.moving = [];
    this.shown = [];
    this.meshes = {};
    const most = {};
    for (const id in L.sim.rooms) for (const b of L.sim.rooms[id]) most[b.kind] = (most[b.kind] || 0) + 1;
    for (const kind in most) {
      const m = new THREE.InstancedMesh(cushionOf(kind), this.mat, most[kind]);
      m.setColorAt(0, _c.set(0xffffff));
      m.count = 0;
      m.frustumCulled = false;
      this.meshes[kind] = m;
      this.root.add(m);
    }
    // what they hang from
    this.rods = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.022, 0.022, 1, 7, 1, true).translate(0, 0.5, 0), this._iron(), 64);
    this.rods.count = 0;
    this.rods.frustumCulled = false;
    this.root.add(this.rods);
    // where they are about to be: a lit frame on the floor
    this.frames = new THREE.InstancedMesh(frame(), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, toneMapped: true }), 60);
    this.frames.count = 0;
    this.frames.frustumCulled = false;
    this.frames.renderOrder = 2;
    this.root.add(this.frames);
    // and what they take away from the floor
    this.shade = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), shadow(), 60);
    this.shade.count = 0;
    this.shade.frustumCulled = false;
    this.shade.renderOrder = 1;
    this.root.add(this.shade);
    this._light();
    this._tones();
    L.add(this);
    this.set(null);
  }
  _iron() {
    const m = new THREE.MeshBasicMaterial({ color: 0x2b2a27 });
    return m;
  }
  _light() {
    this.L.light(this.u, 0, 2.2, 0);
    const q = this.u.uSH.value[0]; // padding does not shine along its edges as people do
    this.u.uRim.value.setRGB(-0.27 * q.x, -0.27 * q.y, -0.27 * q.z);
  }
  /** Each block is as bright as the spot it stands on: the whole set shares one light, so the difference goes into its colour. */
  _tones() {
    const u = this.G.engine.mats.actorUniforms();
    const lum = (q) => 0.3 * q.x + 0.55 * q.y + 0.15 * q.z;
    const base = lum(this.u.uSH.value[0]) || 1;
    for (const id in this.L.sim.rooms)
      for (const b of this.L.sim.rooms[id]) {
        this.L.light(u, b.x, b.y + Math.min(1.6, b.K.h / 2), b.z);
        const k = clamp(lum(u.uSH.value[0]) / base, 0.45, 1.6) * b.tint;
        b.color = new THREE.Color(ROOMS[id].tint).multiplyScalar(k);
        if (b.kind === 'bag') b.color.set(0x9a6a43).multiplyScalar(k);
        if (b.kind === 'slab' || b.kind === 'pad') b.color.lerp(new THREE.Color(0xe8dcc0).multiplyScalar(k), 0.55);
      }
  }

  // ---- being another room --------------------------------------------------------------------------------------------
  /** Will something be standing here in that room? */
  covers(id, x, z) {
    for (const b of this.L.sim.rooms[id] || []) {
      if (b.K.drop && b.kind !== 'bag') continue;
      const turned = Math.abs(Math.sin(b.a)) > 0.5;
      if (Math.abs(x - b.x) < (turned ? b.K.d : b.K.w) / 2 + 0.3 && Math.abs(z - b.z) < (turned ? b.K.w : b.K.d) / 2 + 0.3) return true;
    }
    return false;
  }
  /** At once, without moving. */
  set(id) {
    for (const k in this.L.sim.rooms)
      for (const b of this.L.sim.rooms[k]) {
        b.k = b.to = k === id ? 1 : 0;
        b.wait = 0;
        this._place(b, 0);
      }
    this.moving.length = 0;
    this.busy = false;
    this._settled(id);
    this._pose(true);
  }
  /** The clatter. Resolves when everything stands still. */
  become(id) {
    const { rooms } = this.L.sim;
    const from = this.now;
    this.moving.length = 0;
    const P = this.G.player.pos;
    // the old room goes first, from the far end; the new one comes up in a wave that runs away from whoever is watching
    const order = (b) => Math.hypot(b.x - P.x, b.z - P.z);
    const start = (list, to, first, spread) => {
      const by = [...list].sort((p, q) => (to ? order(p) - order(q) : order(q) - order(p)));
      by.forEach((b, i) => {
        b.to = to;
        b.wait = first + (i / Math.max(1, by.length - 1)) * spread;
        b.t = 0;
        b.loud = i % Math.ceil(by.length / 9) === 0;
        this.moving.push(b);
      });
    };
    if (from) start(rooms[from], 0, 0, from === id ? 0.9 : 1.1);
    if (id) start(rooms[id], 1, from ? 1.35 : 0.5, SPREAD);
    this.next = id;
    this.busy = true;
    this.time = 0;
    this.G.fx.reset?.();
    this.L.nav = this.L.sim.navs.none;
    this.rumble?.stop(0.1);
    this.rumble = this.G.audio?.loop?.('sim:move', 'crank_run', { x: 0, y: 0.5, z: 0 }, { vol: 0.7, rate: 0.7, range: 70, ref: 12 });
    this.G.audio?.at?.('lever', { x: 0, y: 5, z: -12 }, { vol: 0.9, range: 60, ref: 10 });
    return this.S.until(() => !this.busy);
  }
  _settled(id) {
    this.now = id;
    const nav = this.L.sim.navs[id || 'none'];
    nav.blocks.clear();
    for (const c of nav.cover) c.by = null;
    this.L.nav = nav;
    for (const d of this.L.doors.values()) d._block();
    for (const a of this.L.actors) a.stop?.();
  }

  update(dt) {
    this._light();
    if (this.busy && dt > 0) this._move(dt);
    this._swing(dt);
  }
  _move(dt) {
    this.time += dt;
    let left = 0;
    for (const b of this.moving) {
      if (b.k === b.to && b.wait <= 0) {
        for (const c of b.cols) c.vel[1] = 0;
        continue;
      }
      left++;
      if (b.wait > 0) {
        b.wait -= dt;
        if (b.wait > 0) continue;
        if (b.loud) this._sound(b, b.to ? 'steam_burst' : 'crank', 0.4);
      }
      const old = b.off;
      b.k = clamp(b.k + (b.to ? dt / RISE : -dt / SINK));
      this._place(b, dt, old);
      if (b.to) this._mind(b, dt);
      if (b.k === b.to) this._arrived(b);
    }
    this._pose();
    if (left) return;
    this.busy = false;
    this.rumble?.stop(0.35);
    this.rumble = null;
    this._settled(this.next);
    this._pose();
  }
  /** How far a block is from its place at k: up with a shove and a nod, down like a dropped mattress. */
  _way(b) {
    const { k, away, K } = b;
    if (!b.to) return away * (1 - k * k * (3 - 2 * k));
    if (K.drop) return k < 0.62 ? away * (1 - (k / 0.62) ** 2) : 0.16 * Math.sin(((k - 0.62) / 0.38) * Math.PI) * (1 - k) * 2;
    const q = 1 - k;
    return away * (q * q * q) + Math.sin(k * Math.PI) * 0.05 * k;
  }
  _place(b, dt, old = b.off) {
    b.off = b.k === 0 && !b.to ? b.away : this._way(b);
    const on = b.k > 0.02;
    for (const c of b.cols) {
      c.on = on;
      c.c[1] = c.y + b.off;
      c.vel[1] = dt > 0 ? (b.off - old) / dt : 0;
      this.L.phys.touch(c);
    }
  }
  /**
   * Nobody is flattened. Whoever stands where something is coming down is shouldered out of the way by the padding, and whoever
   * stands where something is coming up goes up with it.
   */
  _mind(b, dt) {
    if (this._shift(b, dt, this.G.player) && !this.nudged) {
      this.nudged = true;
      this.G.audio?.play?.('shove_hit', { vol: 0.5 });
    }
    for (const a of this.L.actors) if (!a.dead) this._shift(b, dt, a);
  }
  _shift(b, dt, who) {
    const { pos } = who;
    const dx = pos.x - b.x;
    const dz = pos.z - b.z;
    const turned = Math.abs(Math.sin(b.a)) > 0.5;
    const hx = (turned ? b.K.d : b.K.w) / 2;
    const hz = (turned ? b.K.w : b.K.d) / 2;
    const foot = b.y + b.off;
    if (!b.K.drop) {
      if (Math.abs(dx) > hx || Math.abs(dz) > hz) return false;
      let top = foot + b.K.h;
      if (b.kind === 'ramp') top = foot + b.K.h * clamp(0.5 - (dx * Math.sin(b.a) + dz * Math.cos(b.a)) / b.K.d);
      if (pos.y > top || pos.y < top - 1.2 - b.K.h) return false;
      pos.y = top;
      if (who.vel) who.vel.y = Math.max(who.vel.y, 0);
      return false;
    }
    if (b.kind === 'slab' || foot < pos.y - 0.2 || foot > pos.y + 3.4) return false; // a slab stops above their heads
    const ex = hx + 0.42 - Math.abs(dx);
    const ez = hz + 0.42 - Math.abs(dz);
    if (ex < 0 || ez < 0) return false;
    const step = Math.min(7 * dt, ex, ez);
    if (ex < ez) pos.x += (dx < 0 ? -1 : 1) * step;
    else pos.z += (dz < 0 ? -1 : 1) * step;
    return true;
  }
  _arrived(b) {
    if (!b.to) return;
    this.nudged = false;
    const P = this.G.player.pos;
    const d = Math.hypot(P.x - b.x, P.z - b.z);
    if (b.loud) this._sound(b, b.K.drop ? 'stomp' : 'crane_drop', 0.5);
    if (b.loud || d < 6) this.G.fx.burst('dust', { x: b.x, y: b.y + 0.05, z: b.z }, { r: 1 });
    if (d < 7) this.G.player.shake(0.05);
    if (b.kind === 'bag') b.swing = 0.5;
  }
  _sound(b, name, vol) {
    this.G.audio?.at?.(name, { x: b.x, y: 1, z: b.z }, { vol, rate: 0.8 + 0.45 * ((b.x * 7 + b.z * 3) % 1 + 1) * 0.5, range: 45, ref: 5 });
  }
  /** A punch bag that has been hit swings, a little, and settles. */
  _swing(dt) {
    let any = false;
    const P = this.G.player;
    for (const b of this.L.sim.rooms[this.now] || []) {
      if (b.kind === 'bag' && b.swing < 0.3 && P.vel && P.vel.x * P.vel.x + P.vel.z * P.vel.z > 6 && Math.hypot(P.pos.x - b.x, P.pos.z - b.z) < 1.05 && P.pos.y < 2) {
        b.swing = 0.8;
        b.sway = 0;
        this.G.audio?.at?.('impact_leather', { x: b.x, y: 1.4, z: b.z }, { vol: 0.8, rate: 0.7 });
      }
      if (!b.swing) continue;
      any = true;
      b.sway += dt * 4.4;
      b.swing = Math.max(0, b.swing - dt * 0.22);
    }
    if (any && !this.busy) this._pose();
  }
  _pose(all) {
    const n = {};
    for (const k in this.meshes) n[k] = 0;
    let rods = 0;
    let frames = 0;
    let shades = 0;
    const rod = (x, y, z) => {
      if (rods >= 64 || y > HALL.h) return;
      _s.set(1, HALL.h - y, 1);
      this.rods.setMatrixAt(rods++, _m.compose(_p.set(x, y, z), _q.identity(), _s));
    };
    for (const id in this.L.sim.rooms)
      for (const b of this.L.sim.rooms[id]) {
        if (b.to && b.k === 0 && this.busy && b.wait < 0.9 && !b.y) {
          _s.set(b.K.w + 0.16, 1, b.K.d + 0.16);
          this.frames.setMatrixAt(frames++, _m.compose(_p.set(b.x, 0.022, b.z), _q.setFromAxisAngle(Y, b.a), _s));
        }
        if (b.k <= 0) continue;
        const m = this.meshes[b.kind];
        _q.setFromAxisAngle(Y, b.a);
        if (b.kind !== 'pad' && shades < 60) {
          // darker the nearer its foot is to the floor
          const near = b.K.drop ? Math.max(0, 1 - (b.y + b.off) / 5) * (b.y > 1 ? 0.6 : 0.85) : clamp(b.k * 2);
          _s.set(b.K.w + 2 * SOFT, near || 0.001, b.K.d + 2 * SOFT);
          this.shade.setMatrixAt(shades++, _m.compose(_p.set(b.x, 0.012, b.z), _q, _s));
        }
        _s.set(1, 1, 1);
        _p.set(b.x, b.y + b.off, b.z);
        _m.compose(_p, _q, _s);
        if (b.swing) {
          // hung from the ceiling: it leans about a point up there
          const lean = Math.sin(b.sway) * b.swing * 0.11;
          _q.setFromAxisAngle(_s.set(Math.cos(b.x), 0, Math.sin(b.z)), lean);
          const arm = HALL.h - b.y;
          _p.set(b.x, b.y + b.off, b.z).add(_c3.set(0, -arm, 0).applyQuaternion(_q)).setY(b.y + b.off + arm * (1 - Math.cos(lean)));
          _s.set(1, 1, 1);
          _m.compose(_p, _q, _s);
        }
        m.setMatrixAt(n[b.kind], _m);
        m.setColorAt(n[b.kind]++, b.color);
        if (b.kind === 'bag') rod(b.x, b.y + b.off + b.K.h + 0.62, b.z);
        else if (b.kind === 'pad') rod(b.x, b.y + b.off + b.K.h, b.z);
        else if (b.kind === 'slab') for (const q of CORNERS) rod(b.x + q[0] * 1.8, b.y + b.off + b.K.h, b.z + q[1] * 1.8);
      }
    for (const k in this.meshes) {
      const m = this.meshes[k];
      m.count = n[k];
      m.visible = n[k] > 0;
      m.instanceMatrix.needsUpdate = true;
      m.instanceColor.needsUpdate = true;
    }
    this.rods.count = rods;
    this.rods.visible = rods > 0;
    this.rods.instanceMatrix.needsUpdate = true;
    this.shade.count = shades;
    this.shade.visible = shades > 0;
    this.shade.instanceMatrix.needsUpdate = true;
    this.frames.count = frames;
    this.frames.visible = frames > 0;
    this.frames.instanceMatrix.needsUpdate = true;
    if (frames) this.frames.material.color.setRGB(2.4, 1.3, 0.35);
    return all;
  }
  dispose() {
    this.rumble?.stop(0.1);
    for (const id in this.L.sim.rooms) for (const b of this.L.sim.rooms[id]) for (const c of b.cols) c.on = false;
    for (const m of [...Object.values(this.meshes), this.rods, this.frames, this.shade]) {
      m.geometry.dispose();
      m.dispose();
    }
    this.mat.dispose();
    this.rods.material.dispose();
    this.frames.material.dispose();
    this.shade.material.dispose();
  }
}
const _c3 = new THREE.Vector3();
const CORNERS = [[1, 1], [1, -1], [-1, 1], [-1, -1]]; // prettier-ignore

const SOFT = 0.55; // metres a shadow reaches beyond the block
/** The soft dark round the foot of a block. The size of each comes out of its matrix, so one square does for all of them. */
function shadow() {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
    vertexShader: `varying vec2 vP; varying vec2 vH; varying float vK;
void main() {
  vec2 s = vec2( length( instanceMatrix[0].xyz ), length( instanceMatrix[2].xyz ) );
  vP = position.xz * s; vH = s * .5 - ${SOFT}; vK = length( instanceMatrix[1].xyz );
  gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4( position, 1. );
}`,
    fragmentShader: `varying vec2 vP; varying vec2 vH; varying float vK;
void main() {
  float d = length( max( abs( vP ) - vH, 0. ) );
  float a = 1. - smoothstep( 0., ${SOFT}, d );
  gl_FragColor = vec4( 0., 0., 0., .62 * a * a * vK );
}`,
  });
}

/** A flat frame, one by one, lying on the floor. */
function frame() {
  const g = new THREE.BufferGeometry();
  const o = 0.5;
  const i = 0.46;
  const p = [];
  const idx = [];
  for (const r of [o, i]) for (const [x, z] of CORNERS) p.push(x * r, 0, z * r); // prettier-ignore
  const ring = [0, 1, 3, 2];
  for (let k = 0; k < 4; k++) {
    const a = ring[k];
    const b = ring[(k + 1) % 4];
    idx.push(a, b, b + 4, a, b + 4, a + 4);
  }
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setIndex(idx);
  return g;
}

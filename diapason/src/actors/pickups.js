// Things lying about that are worth having: cylinders of wind, shells, bells, reeds, clappers and tea.
// Each one turns in the air over a bright ring, glints now and then, and comes to you if you walk near and have room for it.
// Everything on a deck is one BatchedMesh, so it is one draw call however much is on the floor.
import * as THREE from 'three';
import { ModelBuilder } from '../gfx/builder.js';
import { GUNS } from '../gfx/guns.js';
import { GOODS, glint, halo } from '../gfx/guns/goods.js';
import { addUse } from '../world/script.js';
import { clamp, damp, lerp } from '../core/util.js';

const MOST = 48; // on one deck at once
const REACH = 2.5; // how near you have to be for it to come to you
const HOVER = 0.44;
const BRASS = [1, 0.62, 0.2];
/** scale: of the model. tip: how far it leans over, radians. drop: what one off the floor holds, if not def.pick. */
const KINDS = {
  carbine: { name: 'Wind cylinder', scale: 2.1, tip: 0.42, color: BRASS, icon: 'gun' },
  shutter: { name: 'Shells', scale: 2.2, tip: 0.25, color: BRASS, icon: 'gun' },
  bell: { name: 'Bells', scale: 1.75, tip: 0.6, color: BRASS, icon: 'gun' },
  reed: { name: 'Reeds', scale: 2.4, tip: 0.2, color: BRASS, icon: 'gun' },
  clapper: { name: 'Clapper', scale: 1.9, tip: 0.3, color: [1, 0.3, 0.12], icon: 'clapper' },
  tea: { name: 'Tea', scale: 2, tip: 0.1, color: [0.34, 1, 0.66], icon: null },
};
const ALIAS = {
  wind: 'carbine',
  cylinder: 'carbine',
  shells: 'shutter',
  shell: 'shutter',
  bells: 'bell',
  drum: 'bell',
  reeds: 'reed',
  clappers: 'clapper',
  grenade: 'clapper',
  health: 'tea',
};
const TEA = 35; // points a mug is worth
const LIT = 0.55; // how bright the material thinks every room is; the difference goes into each one's own colour

const _m = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _spin = new THREE.Quaternion();
const _p = new THREE.Vector3();
const _s = new THREE.Vector3();
const _v = new THREE.Vector3();
const _c = new THREE.Color();
const UP = new THREE.Vector3(0, 1, 0);
const LEAN = new THREE.Vector3(0, 0, 1);

export class Pickups {
  constructor(G) {
    this.G = G;
    this.all = [];
    this.L = null;
    G.dropPickup = dropPickup;
    G.spawnPickup = spawnPickup;
    G.pickups = this;
  }
  /** Build the models once; after that they only move house. */
  _make() {
    const { mats } = this.G.engine;
    this.u = mats.actorUniforms();
    const sh = [[1, 1, 1], [0.16, 0.16, 0.16], [0.46, 0.46, 0.46], [0.1, 0.1, 0.1]]; // prettier-ignore
    this.u.uSH = { value: sh.map((v) => new THREE.Vector3(...v).multiplyScalar(LIT)) };
    const made = {};
    const model = (fn, scale = 1) => {
      const b = new ModelBuilder({ detail: 1 });
      fn(b);
      const g = b.geometry();
      const c = g.boundingBox.getCenter(_v);
      return g.translate(-c.x, -c.y, -c.z).scale(scale, scale, scale);
    };
    for (const [k, d] of Object.entries(KINDS)) made[k] = model(GOODS[k], d.scale);
    made.halo = model(halo);
    made.glint = model(glint);
    const total = (f) => Object.values(made).reduce((n, g) => n + f(g), 0);
    this.mesh = new THREE.BatchedMesh(
      MOST * 3,
      total((g) => g.attributes.position.count),
      total((g) => g.index.count),
      mats.actor(this.u, { weave: false }),
    );
    this.mesh.name = 'pickups';
    this.mesh.sortObjects = false;
    this.shape = {};
    for (const [k, g] of Object.entries(made)) {
      this.shape[k] = this.mesh.addGeometry(g);
      g.dispose();
    }
    // colours are switched on by the first one set, and must be on before the shader is compiled
    const first = this.mesh.addInstance(this.shape.halo);
    this.mesh.setColorAt(first, _c.setRGB(1, 1, 1));
    this.mesh.deleteInstance(first);
  }
  enter(L) {
    if (!this.mesh) this._make();
    this.clear();
    this.L = L;
    L.scene.add(this.mesh);
  }
  clear() {
    for (const p of this.all) this._unmake(p);
    this.all.length = 0;
    if (this.mesh) this.mesh.visible = false;
  }
  /** What a level clears away when it starts again. */
  _tie() {
    if (this.knot && this.L.things.includes(this.knot)) return;
    this.knot = this.L.add({ update() {}, dispose: () => this.clear() });
  }

  // ---- coming and going ---------------------------------------------------------------------------------
  /** o: { n, still (placed rather than dropped), every (seconds until there is another), onTake(n) } */
  add(kind, at, o = {}) {
    kind = ALIAS[kind] || kind;
    const W = this.G.weapons;
    // nobody leaves behind what you have no use for yet: a clapper before there is a pouch, rounds before there is a gun
    if (kind === 'clapper' && !o.still && !W.has('clapper')) kind = 'ammo';
    if (kind === 'ammo' || kind === 'any') kind = W.shortOf() || W.list.find((k) => W.ammo[k]) || 'tea';
    const def = KINDS[kind];
    if (!def) {
      console.warn(`Pickups: no such thing as "${kind}"`);
      return null;
    }
    this._tie();
    if (this.all.length >= MOST) this._drop(this.all.find((p) => !p.o.still) || this.all[0]);
    const p = {
      kind,
      def,
      o,
      n: o.n,
      pos: new THREE.Vector3(at.x, at.y + (o.still ? HOVER : 0.9), at.z),
      vel: new THREE.Vector3(),
      floor: at.y,
      age: 0,
      turn: Math.random() * 6.28,
      wait: 0, // until it is back
      size: 0,
      landed: !!o.still,
      pull: 0,
      item: this.mesh.addInstance(this.shape[kind]),
      ring: this.mesh.addInstance(this.shape.halo),
      star: this.mesh.addInstance(this.shape.glint),
    };
    if (!o.still) {
      const a = Math.random() * 6.28;
      p.vel.set(Math.cos(a) * 1.3, 2.9, Math.sin(a) * 1.3);
    }
    this._ground(p);
    this._light(p);
    this.mesh.setColorAt(p.ring, _c.setRGB(...def.color.map(Math.sqrt)));
    this.mesh.setColorAt(p.star, _c.setRGB(1, 0.95, 0.85));
    this.all.push(p);
    this.mesh.visible = true;
    return p;
  }
  _ground(p) {
    const y = this.L.phys.floor(p.pos.x, p.pos.z, p.pos.y + 0.2, 12);
    if (y !== null) p.floor = y;
    if (p.o.still) p.pos.y = p.floor + HOVER;
    p.cell = this.L.cellAt?.(p.pos.x, p.pos.y, p.pos.z) || null;
  }
  /** As bright as the room it is in, but never quite lost in the dark. */
  _light(p) {
    const u = (this.probe ||= { uSH: { value: [0, 1, 2, 3].map(() => new THREE.Vector3()) } });
    this.L.light?.(u, p.pos.x, p.pos.y, p.pos.z);
    const a = u.uSH.value[0];
    const of = (v) => Math.sqrt(clamp(v / LIT, 0.2, 1.5));
    this.mesh.setColorAt(p.item, _c.setRGB(of(a.x), of(a.y), of(a.z)));
  }
  _unmake(p) {
    for (const k of ['item', 'ring', 'star']) this.mesh.deleteInstance(p[k]);
  }
  _drop(p) {
    this._unmake(p);
    this.all.splice(this.all.indexOf(p), 1);
  }

  // ---- each frame --------------------------------------------------------------------------------------------
  update(dt) {
    if (!this.all.length) {
      if (this.mesh) this.mesh.visible = false;
      return;
    }
    const { camera } = this.G.engine;
    const P = this.G.player;
    const ready = P.active && !P.dead;
    for (let i = this.all.length - 1; i >= 0; i--) {
      const p = this.all[i];
      p.age += dt;
      if (p.wait > 0) {
        if ((p.wait -= dt) <= 0) this._back(p);
        else continue;
      }
      if (!p.landed) this._fly(p, dt);
      if (ready && this._come(p, dt, P)) continue;
      this._draw(p, dt, camera);
    }
  }
  /** Out of somebody's pocket, up, over and down. */
  _fly(p, dt) {
    p.vel.y -= 11 * dt;
    _p.copy(p.pos).addScaledVector(p.vel, dt);
    const len = Math.hypot(p.vel.x, p.vel.z) * dt;
    if (len > 1e-4) {
      const k = dt / len;
      const h = this.L.phys.ray(p.pos.x, p.pos.y, p.pos.z, p.vel.x * k, 0, p.vel.z * k, len + 0.25, 1);
      if (h) {
        p.vel.x = p.vel.z = 0;
        _p.x = p.pos.x;
        _p.z = p.pos.z;
      }
    }
    p.pos.copy(_p);
    if (p.vel.y > 0 || p.pos.y > p.floor + HOVER) return this._floor(p);
    p.pos.y = p.floor + HOVER;
    p.landed = true;
    this._ground(p);
    this._light(p);
  }
  _floor(p) {
    const y = this.L.phys.floor(p.pos.x, p.pos.z, p.pos.y + 0.1, 12);
    if (y !== null) p.floor = y;
  }
  /** Is it wanted, and is it near? Returns true once it has been taken. */
  _come(p, dt, P) {
    _v.set(P.pos.x - p.pos.x, P.pos.y + P.height * 0.55 - p.pos.y, P.pos.z - p.pos.z);
    const flat = Math.hypot(_v.x, _v.z);
    if (p.age < 0.45 || flat > REACH || Math.abs(_v.y) > 1.9 || !this.room(p.kind)) {
      if (p.pull > 0) {
        p.pull = 0;
        p.landed = false;
        p.vel.set(0, 0, 0);
      }
      return false;
    }
    if (!p.pull && !this.L.phys.sees(P.eye.x, P.eye.y, P.eye.z, p.pos.x, p.pos.y, p.pos.z)) return false;
    p.pull = Math.min(15, p.pull + dt * 34);
    const d = _v.length();
    if (d > 0.5 && d > p.pull * dt) {
      p.pos.addScaledVector(_v, (p.pull * dt) / d);
      return false;
    }
    return this._take(p);
  }
  /** Would there be any point? */
  room(kind) {
    const { player: P, weapons: W } = this.G;
    if (kind === 'tea') return P.hp < P.maxHp - 0.5;
    if (kind === 'clapper') return W.grenades < W.def('clapper').most;
    return !!W.ammo[kind] && W.ammo[kind].spare < W.def(kind).most;
  }
  _take(p) {
    const { G } = this;
    const got = p.kind === 'tea' ? G.player.heal(p.n ?? TEA) : G.weapons.give(p.kind, p.n);
    G.audio?.play?.(p.kind === 'tea' ? 'heal' : 'pickup', { rate: p.kind === 'clapper' ? 0.84 : 1 });
    G.events.emit('pickup', { kind: p.kind, n: got });
    p.o.onTake?.(got);
    if (!p.o.every) {
      this._drop(p);
      return true;
    }
    p.wait = p.o.every;
    for (const k of ['item', 'ring', 'star']) this.mesh.setVisibleAt(p[k], false);
    return true;
  }
  _back(p) {
    p.pos.set(p.home.x, p.home.y, p.home.z);
    p.size = p.pull = p.age = 0;
    p.landed = true;
  }
  _draw(p, dt, camera) {
    const { mesh } = this;
    p.home ||= p.pos.clone();
    const far = p.pos.distanceToSquared(camera.position);
    const seen = far < 3600 && p.cell?.visible !== false;
    for (const k of ['item', 'ring', 'star']) mesh.setVisibleAt(p[k], seen);
    if (!seen) return;
    p.size = damp(p.size, 1, 9, dt);
    const calm = this.G.settings.reduce ? 0.3 : 1;
    p.turn += dt * (1.1 + p.pull * 0.8);
    const y = p.pos.y + Math.sin(p.age * 2.1 + p.turn * 0) * 0.026 * calm * (p.pull ? 0 : 1);
    // the thing itself
    const k = p.size * lerp(1, 0.55, clamp(p.pull / 15));
    _spin.setFromAxisAngle(UP, p.turn);
    _q.setFromAxisAngle(LEAN, p.def.tip).premultiply(_spin);
    mesh.setMatrixAt(p.item, _m.compose(_p.set(p.pos.x, y, p.pos.z), _q, _s.setScalar(k)));
    // the ring on the floor under it, opening as it settles
    const up = clamp(1 - (p.pos.y - p.floor - HOVER) / 0.5) * (p.pull ? Math.max(0, 1 - p.pull / 4) : 1);
    const r = p.size * up * (0.4 + 0.02 * Math.sin(p.age * 2.1) * calm) + 1e-4;
    _spin.setFromAxisAngle(UP, -p.age * 0.55);
    mesh.setMatrixAt(p.ring, _m.compose(_p.set(p.pos.x, p.floor + 0.03, p.pos.z), _spin, _s.set(r, r, r)));
    // a glint every couple of seconds, on the shoulder that faces you
    const g = (p.age * 0.47 + p.turn * 0.013) % 1;
    const flash = g < 0.16 && !p.pull ? Math.sin((g / 0.16) * Math.PI) : 0;
    _p.set(p.pos.x, y + 0.1, p.pos.z);
    _v.subVectors(camera.position, _p).normalize();
    _p.addScaledVector(_v, 0.14);
    _q.copy(camera.quaternion).multiply(_spin.setFromAxisAngle(LEAN, g * 4));
    mesh.setMatrixAt(p.star, _m.compose(_p, _q, _s.setScalar(flash * 0.26 + 1e-4)));
  }
}

const place = (G, at) => (typeof at === 'string' ? G.level.marks.get(at) : Array.isArray(at) ? { x: at[0], y: at[1], z: at[2] } : at);

/**
 * Something falls out of a pocket at `pos`. kind: 'ammo' (whatever you are short of), 'carbine', 'shutter', 'bell', 'reed',
 * 'clapper' or 'tea'; 'wind', 'shells', 'bells', 'reeds' and 'health' are understood too. o: { n }
 */
export function dropPickup(G, pos, kind, o = {}) {
  return G.pickups.add(kind, place(G, pos), o);
}
/** The same, put there on purpose: it waits where it is. `at` may be the name of a mark. o: { n, every (seconds), onTake(n) } */
export function spawnPickup(G, at, kind, o = {}) {
  const m = place(G, at);
  if (!m) throw new Error(`Pickups: no mark "${at}"`);
  return G.pickups.add(kind, m, { ...o, still: true });
}

/**
 * A real gun, lying or hanging somewhere, to be taken with Use. m: { x, y, z, yaw, pitch, roll } for the middle of its grip,
 * barrel along -z before turning. o: { label, n (spare rounds), onTake, scale, give: false (onTake decides) }
 * Returns { root, use, remove() }.
 */
export function layGun(G, kind, m, o = {}) {
  const L = G.level;
  const { mats } = G.engine;
  m = place(G, m);
  const b = new ModelBuilder({ detail: 0 });
  GUNS[kind].build(b);
  const u = mats.actorUniforms();
  const root = new THREE.Mesh(b.geometry(), mats.actor(u, {}));
  root.position.set(m.x, m.y, m.z);
  root.rotation.set(m.pitch || 0, m.yaw || 0, m.roll || 0, 'YXZ');
  root.scale.setScalar(o.scale || 1);
  const thing = L.add({
    root,
    use: null,
    update: () => L.light(u, m.x, m.y + 0.1, m.z),
    remove() {
      this.use.remove();
      L.remove(thing);
      root.geometry.dispose();
    },
    dispose() {
      root.geometry.dispose();
    },
  });
  const label = o.label || `Take the ${G.weapons.def(kind)?.label.toLowerCase() || kind}`;
  thing.use = addUse(L, {
    pos: { x: m.x, y: m.y + 0.05, z: m.z },
    label,
    reach: 2.4,
    once: true,
    fn: () => {
      thing.remove();
      G.audio?.play?.('pickup', { rate: 0.8 });
      if (o.give !== false) G.weapons.give(kind, o.n);
      o.onTake?.();
    },
  });
  return thing;
}

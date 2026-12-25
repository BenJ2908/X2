// Effects: everything you see because something made a noise. The rest of the game asks for them by name.
// The parts live in ./fx/. This file owns them, feeds them the room's light and keeps their clock.
import * as THREE from 'three';
import { Particles } from './fx/particles.js';
import { Strokes } from './fx/strokes.js';
import { Rings, RING } from './fx/rings.js';
import { Shells } from './fx/shells.js';
import { Marks, MARKS } from './fx/marks.js';
import { Debris, SHED } from './fx/debris.js';
import { Heads } from './fx/heads.js';
import { Surface } from './fx/surface.js';
import { Screen } from './fx/screen.js';
import { Ambient } from './fx/ambient.js';
import { makeAtlas } from './fx/atlas.js';
import { P, C, glow } from './fx/looks.js';
import { impact } from './fx/impacts.js';
import { BURSTS, BURST_AS, BURST_R } from './fx/bursts.js';
import { beam, drawShots, muzzle, tracer } from './fx/shots.js';

const WIND_BACK = 400; // seconds after which the shader clock starts again, so it never loses its fine grain
const SECTORS = 12;
const NOWHERE = -1e4;
const col = new THREE.Color();
/** Any way of writing a colour, as linear [r, g, b]. */
function rgb(c) {
  if (c === undefined || c === null) return null;
  if (Array.isArray(c)) return c;
  if (C[c]) return C[c];
  if (c.isColor) return [c.r, c.g, c.b];
  col.set(c);
  return [col.r, col.g, col.b];
}
const unit = (v) => {
  if (!v) return null;
  const l = Math.hypot(v.x, v.y, v.z);
  return l > 1e-5 ? { x: v.x / l, y: v.y / l, z: v.z / l } : null;
};
const UP = { x: 0, y: 1, z: 0 };
const NONE = {};

export class FX {
  constructor(G) {
    this.G = G;
    this.L = null;
    this.now = 1;
    this.warm = 0;
    this.beams = [];
    this.hit = { x: 0, y: 0, z: 0, nx: 0, ny: 1, nz: 0, wait: 0, still: false };
    this.touched = -1;
    this.tealHot = glow(C.teal, 3.4);
    // the room's light where the current effect is: from above, from below, from all round
    this.hi = new THREE.Color(1, 1, 1);
    this.lo = new THREE.Color(0.4, 0.4, 0.4);
    this.mid = new THREE.Color(0.7, 0.7, 0.7);
    this.floor = NOWHERE;
    this.air = 1; // how pale dust should be here, see sample()
    this.probe = { uSH: { value: Array.from({ length: 4 }, () => new THREE.Vector3()) } };
    this.seen = new THREE.Vector3(1e9, 0, 0);
    this.seenAt = -1;
    this.far = new Float32Array(SECTORS);
    this.said = new Map();
    this.screen = new Screen(G);
    this.surface = new Surface();
    this.tier = null;
  }
  get camera() {
    return this.G.engine.camera;
  }

  // ---- life ---------------------------------------------------------------------------------------------------
  _build(tier) {
    this._drop();
    const n = tier.particles;
    const k = n / 1100;
    this.shared = {
      uTime: { value: 1 },
      uPx: { value: 0.003 },
      uFog: { value: new THREE.Vector4() },
      uAtlas: { value: makeAtlas() },
      uNoise: this.G.engine.mats.noise,
    };
    const u = this.shared;
    this.motes = Math.round(120 + n * 0.25);
    this.p = new Particles(u, n, this.motes);
    this.s = new Strokes(u, Math.round(90 + 60 * k), 56);
    this.r = new Rings(u, Math.round(110 + 90 * k), 14);
    this.w = new Shells(u, 18);
    this.m = new Marks(u, Math.round(50 + 60 * k));
    this.d = new Debris(u, Math.round(70 + 90 * k));
    this.h = new Heads(u, 44);
    this.ambient = new Ambient(this, this.motes);
    this.parts = [this.p.paint, this.p.light, this.s.mesh, this.r.mesh, this.w.mesh, this.m.mesh, this.d.mesh, this.h.mesh];
    this.tier = tier;
    this._pace();
  }
  _drop() {
    for (const o of this.parts || []) {
      o.removeFromParent();
      o.geometry.dispose();
      o.material.dispose();
    }
    this.shared?.uAtlas.value.dispose();
    this.parts = null;
  }
  /** How generous to be: fewer of everything on slow machines, and when the player has asked for calm. */
  _pace() {
    const n = this.tier.particles;
    this.calm = !!this.G.settings?.reduce;
    const calm = this.calm ? 0.55 : 1;
    this.p.k = (n <= 600 ? 0.62 : n <= 1300 ? 0.85 : 1.15) * calm;
    this.d.k = (n <= 600 ? 0.6 : n <= 1300 ? 0.9 : 1.15) * calm;
  }
  enter(L) {
    this.L = L;
    if (this.tier !== this.G.engine.tier) this._build(this.G.engine.tier);
    for (const o of this.parts) L.scene.add(o);
    this.ambient.motes.enter(L);
    this.reset();
  }
  leave() {
    this.reset();
    for (const o of this.parts || []) o.removeFromParent();
    this.L = null;
  }
  /** Clear the air. Called whenever a level starts again. */
  reset() {
    this.screen.clear();
    this.surface.clear();
    this.beams.length = 0;
    this.said.clear();
    if (!this.parts) return;
    this._pace();
    for (const q of [this.p, this.s.pool, this.r.pool, this.w.pool, this.m.pool, this.d.pool, this.h.pool]) q.clear();
    this.ambient.clear();
    this.seenAt = -1;
    this.warm = 3; // draw every part for a few frames, so that its shader is ready when it is wanted
  }
  update(dt) {
    const L = this.L;
    if (!L) return;
    this.now += dt;
    if (this.now > WIND_BACK) this._windBack();
    if (this.calm !== !!this.G.settings?.reduce) this._pace(); // changed in the pause menu
    const now = this.now;
    const u = this.shared;
    const cam = this.camera;
    cam.updateMatrixWorld();
    u.uTime.value = now;
    u.uPx.value = (2 * Math.tan((cam.fov * Math.PI) / 360)) / Math.max(200, this.G.engine.canvas.height);
    const fog = L.scene.fog;
    if (fog) u.uFog.value.set(fog.color.r, fog.color.g, fog.color.b, fog.density || 0);
    else u.uFog.value.w = 0;
    this.p.now = now;
    this.ambient.update(dt);
    drawShots(this, dt);
    const warm = this.warm > 0;
    if (warm) this.warm--;
    this.p.update(now, this.ambient.motes.on, warm);
    for (const q of [this.s, this.r, this.w, this.m, this.d]) q.update(now, warm);
    this.h.update(warm);
    this.surface.update(dt);
    this.screen.update(dt);
  }
  _windBack() {
    const s = WIND_BACK - 1;
    this.now -= s;
    for (const q of [this.p, this.s.pool, this.r.pool, this.w.pool, this.m.pool, this.d.pool]) q.rewind(s);
    for (const b of this.beams) b.until -= s;
    this.seenAt = this.touched = -1;
    for (const k of this.said.keys()) this.said.set(k, -9);
  }

  // ---- what the parts ask for --------------------------------------------------------------------------------------
  /** Measure the light at a point into hi, lo and mid. */
  sample(x, y, z) {
    this.L.light(this.probe, x, y, z);
    const [a, , b] = this.probe.uSH.value;
    const set = (c, k) => c.setRGB(Math.max(0.004, a.x + b.x * k), Math.max(0.004, a.y + b.y * k), Math.max(0.004, a.z + b.z * k));
    set(this.mid, 0);
    set(this.hi, 0.85);
    set(this.lo, -0.85);
    // Dust the colour of the floor cannot be seen against the floor. In a bright room it shows as a shadow, in a dark one as a haze.
    const bright = this.mid.r * 0.3 + this.mid.g * 0.59 + this.mid.b * 0.11;
    this.air = 1.7 - 1.25 * Math.min(1, Math.max(0, (bright - 0.02) / 0.5));
  }
  /** Get ready to make particles at a point: light, floor, and a clean slate. Asking again nearby in the same moment is free. */
  at(x, y, z) {
    const s = this.seen;
    const near = this.now - this.seenAt < 0.12 && Math.abs(s.x - x) + Math.abs(s.z - z) < 0.5 && Math.abs(s.y - y) < 0.5;
    if (!near) {
      s.set(x, y, z);
      this.seenAt = this.now;
      this.sample(x, y, z);
      this.floor = this.L.phys.floor(x, z, y + 0.05, 14) ?? NOWHERE;
    }
    this.p.begin(this.mid, this.floor);
    this.p.air = this.air;
  }
  /** Light for something that moves, without asking for the floor. */
  dim(x, y, z) {
    this.seenAt = -1;
    this.sample(x, y, z);
    this.p.begin(this.mid, NOWHERE);
    this.p.air = this.air;
  }
  /** How far each way until a wall, at knee height. */
  reach(x, y, z, R) {
    const f = this.far;
    for (let i = 0; i < SECTORS; i++) {
      const a = ((i + 0.5) / SECTORS) * Math.PI * 2;
      const h = this.L.phys.ray(x, y + 0.2, z, Math.cos(a), 0, Math.sin(a), R, 2);
      f[i] = h ? h.t : R;
    }
    return f;
  }
  /** Throw n pieces of something. s: an entry of SHED. always: do not thin it out on slow machines. */
  shed(s, n, x, y, z, dx, dy, dz, wide, v0, v1, delay = 0, always = false, jit = 0) {
    if (!always) n *= this.d.k;
    n = Math.floor(n) + (Math.random() < n % 1 ? 1 : 0);
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.283;
      const c = Math.random() * 2 - 1;
      const q = Math.sqrt(1 - c * c) * wide;
      const X = dx + Math.cos(a) * q;
      const Y = dy + c * wide;
      const Z = dz + Math.sin(a) * q;
      const v = (v0 + (v1 - v0) * Math.random()) / (Math.hypot(X, Y, Z) || 1);
      const j = () => (jit ? (Math.random() * 2 - 1) * jit : 0);
      this.d.put(s, x + j(), y + j(), z + j(), X * v, Y * v, Z * v, this.floor, this.hi, this.lo, this.p.scale, null, delay);
    }
  }
  /** The way from a point to the player's eye. */
  toEye(x, y, z) {
    const c = this.camera.matrixWorld.elements;
    const e = (this._eye ||= new THREE.Vector3());
    return e.set(c[12] - x, c[13] - y, c[14] - z).normalize();
  }
  /** Leave a mark where something was hit. h: { x, y, z, nx, ny, nz, wait } */
  mark(kind, h, scale, hot, cool, life) {
    const s = this.probe.uSH.value;
    const lit = (this._lit ||= { r: 0, g: 0, b: 0 });
    const on = (k) => Math.max(0.01, s[0][k] + s[1][k] * h.nx + s[2][k] * h.ny + s[3][k] * h.nz);
    lit.r = on('x');
    lit.g = on('y');
    lit.b = on('z');
    this.m.put(kind, h.x, h.y, h.z, h.nx, h.ny, h.nz, lit, scale, hot, cool, life, h.wait);
  }
  /** Leave a mark on the floor below. size: half-width in metres. */
  markDown(kind, x, z, size, hot, cool) {
    if (this.floor < -1e3) return;
    const h = { x, y: this.floor, z, nx: 0, ny: 1, nz: 0, wait: 0.02 };
    this.mark(kind, h, size / MARKS[kind].size, hot, cool, 14);
  }
  light(x, y, z, color, power, range, life) {
    this.L?.flash?.(x, y, z, color, power, range, life);
  }
  figure(x, y, z, r, life, color) {
    if (this.floor < -1e3 || y - this.floor > r * 1.2 + 0.6) return;
    const k = 0.6 + 0.35 * this.air;
    this.surface.figure(x, this.floor, z, r, life, [color[0] * k, color[1] * k, color[2] * k], 1);
  }
  /** The part of a big event that everyone feels: light, and a ripple in the picture. */
  punch(x, y, z, r, strength, color, delay = 0) {
    this.light(x, y + 0.2, z, color, 3 + strength * 6, r * 2.6 + 2, 0.12 + strength * 0.1);
    if (!delay) this.screen.pulseAt(x, y, z, strength, r * 4 + 3);
  }
  /** Ask for a small sound, but not over and over. */
  say(name, x, y, z, vol, gap) {
    const last = this.said.get(name) ?? -9;
    if (this.now - last < gap) return;
    this.said.set(name, this.now);
    this.G.audio?.at?.(name, { x, y, z }, { vol });
  }

  // ---- what the game asks for --------------------------------------------------------------------------------------------
  /** The line an instant shot leaves. look: { id (use another kind's look), build (chorus, 0..1), color [r,g,b] and width (tone) } */
  tracer(from, to, kind = 'tone', look) {
    if (this.L) tracer(this, from, to, kind, look);
  }
  /** Something was hit. hit comes from combat.trace. */
  impact(hit, kind = 'tone') {
    if (this.L && hit) impact(this, hit, kind);
  }
  /** One of the named events in fx/bursts.js. */
  burst(name, pos, o = NONE) {
    if (!this.L) return;
    const id = BURSTS[name] ? name : BURST_AS[name] || 'blast';
    this.at(pos.x, pos.y, pos.z);
    this.p.scale = 1;
    const q = o.color || o.dir || o.normal ? { ...o, color: rgb(o.color), dir: unit(o.dir), normal: unit(o.normal) } : o;
    BURSTS[id](this, pos.x, pos.y, pos.z, o.r ?? BURST_R[id] ?? 1, q);
  }
  /** The first instant of a shot, at the end of the barrel, light included. */
  muzzle(pos, dir, kind = 'tone') {
    if (this.L) muzzle(this, pos, dir, kind);
  }
  /**
   * A single ring, lying flat unless it is given a normal. A big one with no normal gets a ball of pressure to go with it.
   * o: { r, color, life, normal, w (thickness), ease (1 even, 2.4 bursts), waves }. For the player's Ring use burst('ring').
   */
  ring(pos, o = NONE) {
    if (!this.L) return;
    const r = o.r ?? 1;
    if (r > 5 && !o.normal && !o.color && !o.waves) return this.burst('ring', pos, o); // the player's Ring: the whole show
    const n = unit(o.normal) || UP;
    const life = o.life ?? 0.3 + r * 0.06;
    const c = glow(rgb(o.color) || C.brass, 3);
    const w = o.w ?? 0.012 + r * 0.011;
    const x = pos.x + n.x * 0.012;
    const y = pos.y + n.y * 0.012;
    const z = pos.z + n.z * 0.012;
    this.r.put(o.waves > 1 || r > 1.5 ? RING.ripples : RING.ping, x, y, z, n.x, n.y, n.z, r * 0.06, r, w, life, c, 0.5, o.waves || 2, o.ease ?? 2.4);
    if (r > 2 && !o.normal) this.w.put(x, y, z, r * 0.08, r, life, glow(c, 0.5), 0, o.ease ?? 2.4);
  }
  /** A mark on a surface: dent chip split crack scuff felt figure burn. size: metres across. */
  decal(kind, pos, normal, size, o = NONE) {
    if (!this.L) return;
    const id = MARKS[kind] ? kind : MARK_AS[kind] || 'dent';
    const n = unit(normal) || UP;
    this.sample(pos.x + n.x * 0.1, pos.y + n.y * 0.1, pos.z + n.z * 0.1);
    this.seenAt = -1;
    const h = { x: pos.x, y: pos.y, z: pos.z, nx: n.x, ny: n.y, nz: n.z, wait: 0 };
    const hot = o.glow ? glow(rgb(o.glow), 2) : id === 'figure' ? glow(C.brass, 1.2) : null;
    this.mark(id, h, size ? size / 2 / MARKS[id].size : 1, hot, 3, o.life ?? 24);
  }
  /** A puff or two. o: { n, size or r (metres), life, color, rise, soft, dir, alpha } */
  smoke(pos, o = NONE) {
    if (!this.L) return;
    this.at(pos.x, pos.y, pos.z);
    const s = PUFF;
    const from = o.soft ? P.wisp : P.smoke;
    const size = o.size ?? o.r ?? 0.2;
    const life = o.life ?? 1.2;
    s.cell = P.steam.cell;
    s.cells = 3;
    s.life[0] = life * 0.8;
    s.life[1] = life * 1.2;
    s.size[0] = size * 0.5;
    s.size[1] = size * 2;
    s.alpha = o.alpha ?? (o.soft ? 0.32 : 0.5);
    s.grav = -(o.rise ?? 0.6);
    s.hot = s.cool = rgb(o.color) || from.hot;
    const d = o.dir || UP;
    this.p.spray(s, Math.max(1, (o.n ?? 3) / this.p.k), pos.x, pos.y, pos.z, d.x, d.y, d.z, 0.6, 0.15, 0.5 + size);
  }
  /** Struck sparks. */
  sparks(pos, dir, n = 10, color) {
    if (!this.L) return;
    this.at(pos.x, pos.y, pos.z);
    const d = unit(dir) || UP;
    if (color) this.p.tint(paler(rgb(color)));
    this.p.spray(P.spark, n, pos.x, pos.y, pos.z, d.x, d.y, d.z, 0.6, 2, 6);
    this.p.spray(P.splash, n * 0.3, pos.x, pos.y, pos.z, d.x, d.y, d.z, 0.8, 3, 8);
    this.p.tint(null);
  }
  /** A jet that goes on until stop(). o: { rate (puffs a second, 17), size (1), sec (stop by itself) } */
  steam(pos, dir, o) {
    return this.emitter('steam', pos, dir, o);
  }
  /** steam smoke drip dust sparks felt paper notes. o: { rate (a second), size, color, sec, reach }. Returns { stop(), move(pos, dir) }. */
  emitter(kind, pos, dir, o = NONE) {
    if (!this.L) return { stop() {}, move() {} };
    return this.ambient.start(kind, pos, dir, o.color ? { ...o, color: rgb(o.color) } : o);
  }
  /** Show or move a beam. o: { kind: chorus grand sight verger hush, color, w, build or settle (0..1), hold }. beam(id, null) lets it go. */
  beam(id, from, to, o = NONE) {
    if (this.L) beam(this, id, from, to, o.color && !Array.isArray(o.color) ? { ...o, color: rgb(o.color) } : o);
  }
  /** Solid bits. o: { n, mat (a name from SHED), size (metres across), speed, dir, spread, color } */
  debris(pos, o = NONE) {
    if (!this.L) return;
    this.at(pos.x, pos.y, pos.z);
    let s = SHED[o.mat] || SHED.metal;
    if (o.color) s = { ...s, tint: rgb(o.color) };
    const d = unit(o.dir) || UP;
    const v = o.speed ?? 4;
    this.p.scale = o.size ? (2 * o.size) / (s.size[0] + s.size[1]) : 1;
    this.shed(s, o.n ?? 6, pos.x, pos.y, pos.z, d.x, d.y, d.z, o.spread ?? 0.9, v * 0.4, v);
  }

  // ---- beyond the contract ---------------------------------------------------------------------------------------------------
  /** A wave crossing the building itself. o: { r, life, color, ease, w, waves, push, shade, power } */
  wave(pos, o = NONE) {
    if (!this.L) return;
    this.surface.wave(pos.x, pos.y, pos.z, { r: 8, life: 0.9, power: 1, ...o, color: glow(rgb(o.color) || C.brass, 1.5) });
  }
  /** Dust on the floor gathers into the figure of a note. r: metres. life: seconds. */
  chladni(pos, r = 2, life = 3, color = [0.76, 0.42, 0.13]) {
    if (!this.L) return;
    this.at(pos.x, pos.y, pos.z);
    this.figure(pos.x, pos.y, pos.z, r, life, color);
  }
  /** The station takes a knock, 0..1. Dust comes down round the camera. Shaking the camera is player.shake. */
  quake(strength = 0.5) {
    if (this.L) this.ambient.quake(strength);
  }
  pulse(x, y, strength, o) {
    this.screen.pulse(x, y, strength, o);
  }
  flashScreen(amount) {
    return this.screen.flashScreen(amount);
  }
  tint(color, amount, sec) {
    this.screen.tint(rgb(color), amount, sec);
  }
}
/** Spark styles are already brass coloured; this turns them into some other colour just as bright. */
const paler = (c) => [c[0] * 1.1, c[1] * 1.9 + 0.05, c[2] * 5 + 0.05];
const PUFF = { ...P.steam, life: [1, 1], size: [0.1, 0.4], hop: 0 };
const MARK_AS = {
  scorch: 'burn',
  hole: 'dent',
  bullet: 'dent',
  stone: 'chip',
  wood: 'split',
  glass: 'crack',
  tile: 'crack',
  cloth: 'scuff',
  wool: 'felt',
  ring: 'figure',
  chladni: 'figure',
};

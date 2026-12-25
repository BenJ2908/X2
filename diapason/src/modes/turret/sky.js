// The outside as the gun sees it: ships, bolts, puffs and strings, drawn in the backdrop's own scene so that they can be
// kilometres off. Everything is instanced and lives in fixed pools: forty moths and thirty bolts are a handful of calls.
//
// Places handed to this file are in the gun-house's own axes, in metres: x right, y up, z back, origin in the middle of
// the floor. `toLevel` and `fromLevel` go to the level's axes and back.
import * as THREE from 'three';
import { makeBackdrop } from '../../gfx/backdrop.js';
import * as GLSL from './shaders.js';

const V = () => new THREE.Vector3();
const UP = new THREE.Vector3(0, 1, 0);
const HIDE = new THREE.Matrix4().makeScale(0, 0, 0);
export const KEEP = 1.15; // seconds the dust stays lit behind a bolt
const BOLTS = 56;
const WIRES = 16;

const quad = (x0 = -1) => {
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([x0, -1, 0, 1, -1, 0, 1, 1, 0, x0, 1, 0], 3));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  return g;
};
const inst = (g, name, n, size) => {
  const a = new THREE.InstancedBufferAttribute(new Float32Array(n * size), size).setUsage(THREE.DynamicDrawUsage);
  g.setAttribute(name, a);
  return a;
};
const yawOf = (v) => Math.atan2(-v.x, -v.z);

/** Every copy of one model, in one call. */
class Fleet {
  constructor(sky, geometry, max, o = {}) {
    this.max = max;
    this.n = 0;
    const g = geometry;
    if (!g.attributes.aPart) g.setAttribute('aPart', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count), 1));
    this.A = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4).setUsage(THREE.DynamicDrawUsage);
    this.B = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4).setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('iA', this.A);
    g.setAttribute('iB', this.B);
    g.computeBoundingBox();
    const s = g.boundingBox.getSize(V()).multiplyScalar(0.5);
    this.mat = new THREE.ShaderMaterial({
      name: 'gun ship',
      uniforms: {
        ...sky.u,
        uHinge: { value: o.hinge ?? 0.3 },
        uSpan: { value: o.span ?? 5 },
        uSize: { value: s },
        uGrain: { value: o.grain ?? 0.06 },
      },
      vertexShader: o.vert || GLSL.SHIP_VERT,
      fragmentShader: GLSL.SHIP_FRAG,
      side: o.side ?? THREE.FrontSide,
    });
    this.mesh = new THREE.InstancedMesh(g, this.mat, max);
    this.mesh.name = o.name || 'gun ships';
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.frustumCulled = false;
    this.mesh.count = 0;
    this.scale = V();
    this.m = new THREE.Matrix4();
    sky.root.add(this.mesh);
  }
  begin() {
    this.n = 0;
  }
  /** a: [flash, fold, beat, seed]   b: [glow, sag, gone, breath] */
  put(p, q, s, a0, a1, a2, a3, b0, b1, b2, b3) {
    if (this.n >= this.max) return;
    const i = this.n++;
    this.mesh.setMatrixAt(i, this.m.compose(p, q, this.scale.setScalar(s)));
    this.A.setXYZW(i, a0, a1, a2, a3);
    this.B.setXYZW(i, b0, b1, b2, b3);
  }
  end() {
    const { mesh } = this;
    if (!this.n && !mesh.count) return;
    mesh.count = this.n;
    mesh.visible = this.n > 0;
    mesh.instanceMatrix.needsUpdate = this.A.needsUpdate = this.B.needsUpdate = true;
  }
  dispose() {
    this.mesh.removeFromParent();
    this.mesh.geometry.dispose();
    this.mesh.dispose();
    this.mat.dispose();
  }
}

export class Sky {
  /** at, yaw: where the gun-house stands in the level. */
  constructor(G, L, { at = [0, 0, 0], yaw = 0 } = {}) {
    this.G = G;
    this.L = L;
    this.now = 0;
    this.at = V().fromArray(at);
    this.yaw = yaw;
    if (!L.backdrop) {
      this.own = L.backdrop = makeBackdrop(G, L, { view: 'battery' });
      G.engine.backdrop = this.own;
    }
    const bd = (this.bd = L.backdrop);
    const u = bd.u;
    this.u = {
      tSky: u.tSky,
      uMood: u.uMood,
      uFog: u.uFog,
      uFogLod: u.uFogLod,
      uToSky: u.uToSky,
      uSun: u.uSun,
      uSunC: u.uSunC,
      uAmb: u.uAmb,
      tNoise: u.tNoise,
      uPx: u.uPx,
    };
    this.u.uNow = { value: 0 };
    this.u.uReach = { value: 30 };
    // the backdrop turns the level to face its way out of the station: undo that here, so that metres in the level's
    // axes land where they look as if they should
    this.outer = new THREE.Group();
    this.outer.name = 'gun sky';
    this.outer.position.copy(bd.origin);
    this.outer.rotation.y = yawOf(u.uSun.value) - yawOf(bd.sun);
    this.outer.scale.setScalar(bd.scale);
    this.root = new THREE.Group();
    this.root.position.copy(this.at);
    this.root.rotation.y = yaw;
    this.outer.add(this.root);
    bd.scene.add(this.outer);
    this.fleets = new Map();
    this._bolts();
    this._puffs(G.engine.tier.name === 'low' ? 320 : 640);
    this._wires();
  }
  toLevel(v, out = v) {
    return out.copy(v).applyAxisAngle(UP, this.yaw).add(this.at);
  }
  fromLevel(v, out = v) {
    return out.copy(v).sub(this.at).applyAxisAngle(UP, -this.yaw);
  }
  fleet(name, geometry, max, o) {
    const f = new Fleet(this, geometry, max, { name: `gun ${name}`, ...o });
    this.fleets.set(name, f);
    return f;
  }
  _mesh(g, o, order) {
    const m = new THREE.Mesh(
      g,
      new THREE.ShaderMaterial({
        uniforms: this.u,
        transparent: true,
        depthWrite: false,
        blending: THREE.CustomBlending,
        blendEquation: THREE.AddEquation,
        blendSrc: THREE.OneFactor,
        blendDst: THREE.OneMinusSrcAlphaFactor,
        side: THREE.DoubleSide,
        ...o,
      }),
    );
    m.frustumCulled = false;
    m.renderOrder = order;
    m.name = o.name;
    this.root.add(m);
    return m;
  }

  // ---- bolts ------------------------------------------------------------------------------------------------
  _bolts() {
    const g = quad(0);
    this.bFrom = inst(g, 'iFrom', BOLTS, 3);
    this.bDir = inst(g, 'iDir', BOLTS, 3);
    this.bT = inst(g, 'iT', BOLTS, 4);
    this.bT.array.fill(-1e3);
    g.instanceCount = BOLTS;
    this.boltMesh = this._mesh(
      g,
      { name: 'gun bolts', uniforms: { ...this.u, uKeep: { value: KEEP } }, vertexShader: GLSL.BOLT_VERT, fragmentShader: GLSL.BOLT_FRAG },
      32,
    );
    this.bolts = Array.from({ length: BOLTS }, (_, i) => ({
      i,
      on: false,
      from: V(),
      dir: V(),
      at: V(),
      was: V(),
      born: 0,
      speed: 0,
      burst: 0,
      side: 0,
      run: 0,
      hoop: 0,
    }));
    this.next = 0;
  }
  /** Fire one. Returns its record; `Turret` moves it on and asks what it has hit. */
  bolt(from, dir, speed) {
    let b = null;
    for (let k = 0; k < BOLTS && !b; k++) {
      const c = this.bolts[(this.next + k) % BOLTS];
      if (!c.on) b = c;
    }
    b ||= this.bolts[this.next];
    this.next = (b.i + 1) % BOLTS;
    b.on = true;
    b.from.copy(from);
    b.dir.copy(dir).normalize();
    b.at.copy(from);
    b.was.copy(from);
    b.born = this.now;
    b.speed = speed;
    b.run = 0;
    b.hoop = 0;
    this.bFrom.setXYZ(b.i, from.x, from.y, from.z);
    this.bDir.setXYZ(b.i, b.dir.x, b.dir.y, b.dir.z);
    this.bT.setXYZW(b.i, this.now, 1e9, speed, Math.random());
    this.bFrom.needsUpdate = this.bDir.needsUpdate = this.bT.needsUpdate = true;
    return b;
  }
  /** It has hit something, or gone out of sight. */
  spend(b, at) {
    b.on = false;
    const run = at ? at.distanceTo(b.from) : b.run;
    this.bT.setY(b.i, b.born + run / b.speed);
    this.bT.needsUpdate = true;
  }

  // ---- puffs ----------------------------------------------------------------------------------------------------
  _puffs(n) {
    const g = quad();
    this.pA = inst(g, 'iA', n, 4);
    this.pB = inst(g, 'iB', n, 4);
    this.pC = inst(g, 'iC', n, 4);
    this.pD = inst(g, 'iD', n, 4);
    for (let i = 0; i < n; i++) {
      this.pA.setW(i, -1e3);
      this.pB.setW(i, 0.01);
    }
    g.instanceCount = n;
    this.pN = n;
    this.pI = 0;
    this.puffMesh = this._mesh(g, { name: 'gun puffs', vertexShader: GLSL.PUFF_VERT, fragmentShader: GLSL.PUFF_FRAG }, 31);
  }
  /** kind: 0 lint, 1 hoop, 2 star, 3 streak, 4 scrap, 5 glint. Sizes in metres. */
  puff(kind, p, vx, vy, vz, life, s0, s1, r, g, b, power = 1, late = 0) {
    const i = this.pI;
    this.pI = (i + 1) % this.pN;
    this.pA.setXYZW(i, p.x, p.y, p.z, this.now + late);
    this.pB.setXYZW(i, vx, vy, vz, life);
    this.pC.setXYZW(i, r, g, b, power);
    this.pD.setXYZW(i, kind, s0, s1, Math.random());
    this.puffed = true;
  }

  // ---- strings ------------------------------------------------------------------------------------------------------
  _wires() {
    const g = quad(0);
    this.wA = inst(g, 'iFrom', WIRES, 3);
    this.wB = inst(g, 'iTo', WIRES, 3);
    this.wC = inst(g, 'iC', WIRES, 4);
    g.instanceCount = 0;
    this.wN = 0;
    this.wireMesh = this._mesh(g, { name: 'gun strings', vertexShader: GLSL.WIRE_VERT, fragmentShader: GLSL.WIRE_FRAG }, 30);
  }
  /** One string for this frame only. */
  wire(a, b, thick, r, g, bl) {
    if (this.wN >= WIRES) return;
    const i = this.wN++;
    this.wA.setXYZ(i, a.x, a.y, a.z);
    this.wB.setXYZ(i, b.x, b.y, b.z);
    this.wC.setXYZW(i, r, g, bl, thick);
  }

  /** Before anything is put in the sky this frame. */
  begin(dt) {
    this.now += dt;
    this.u.uNow.value = this.now;
    this.wN = 0;
    for (const f of this.fleets.values()) f.begin();
  }
  end() {
    for (const f of this.fleets.values()) f.end();
    if (this.puffed) this.pA.needsUpdate = this.pB.needsUpdate = this.pC.needsUpdate = this.pD.needsUpdate = true;
    this.puffed = false;
    const g = this.wireMesh.geometry;
    if (this.wN) this.wA.needsUpdate = this.wB.needsUpdate = this.wC.needsUpdate = true;
    g.instanceCount = this.wN;
    this.wireMesh.visible = this.wN > 0;
  }
  /** Everything in the air stops being in the air. */
  clear() {
    for (const b of this.bolts) if (b.on) this.spend(b);
  }
  /** Compile while the loading card is up: one of everything, drawn too small to see. */
  warm(on) {
    for (const f of this.fleets.values()) {
      f.mesh.visible = true;
      f.mesh.count = on ? 1 : 0;
      if (on) f.mesh.setMatrixAt(0, HIDE);
    }
    this.wireMesh.visible = on;
  }
  dispose() {
    for (const f of this.fleets.values()) f.dispose();
    for (const m of [this.boltMesh, this.puffMesh, this.wireMesh]) {
      m.geometry.dispose();
      m.material.dispose();
    }
    this.outer.removeFromParent();
    if (this.own) {
      this.own.dispose();
      if (this.L.backdrop === this.own) this.L.backdrop = null;
      if (this.G.engine.backdrop === this.own) this.G.engine.backdrop = null;
    }
  }
}

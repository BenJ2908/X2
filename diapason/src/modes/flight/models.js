// The things that hang in the air along a course: hoops, bollards, clamps, caps, swell vanes, parachutes. Each kind is one
// draw call however many there are.
import * as THREE from 'three';
import { C, ShipBuilder, around, ball, block, both, ring, rod, shipMaterial, turn } from '../../gfx/ships/kit.js';
import { mute } from '../../gfx/ships/quiet.js';
import { openAir } from '../../gfx/ships.js';
import { bakeSky, skyEnv } from '../../gfx/backdrop/sky.js';

export const HOOP_R = 15;

const MAKE = {
  /** A brass hoop with bulbs round it. */
  hoop(b) {
    ring(b, 'brass', [0, 0, 0], HOOP_R + 1.2, 0.85, { tint: C.brass, seg: 40, tubeSeg: 7 });
    ring(b, 'enamel', [0, 0, 0], HOOP_R + 3.1, 0.45, { tint: C.cream, seg: 40, tubeSeg: 5 });
    around(16, HOOP_R + 2.1, (a, x, y) => {
      ball(b, 'glowing', [x, y, 0.9], 0.62, { tint: 0xffc070, power: 9, seg: 7, rings: 5 });
      if (Math.round((a / Math.PI) * 8) % 4 === 0) block(b, 'brass', [x, y, 0], [2.4, 2.4, 2.4], { tint: C.bronze });
    });
  },
  /** Channel marker: a painted float with a lamp on it. Port and starboard are the same float in two colours. */
  bollardL: (b) => bollard(b, C.red, 0xff5a3a),
  bollardR: (b) => bollard(b, C.green, 0x6affa0),
  /** One of four that hold a cover shut. The bolt is what glows. */
  clamp(b) {
    block(b, 'brass', [0, 0, 1.5], [15, 5, 5], { tint: C.bronze, wear: 0.5, unit: 20 });
    both((s) => {
      block(b, 'iron', [s * 7.4, 0, 0.4], [3.4, 8, 7.6], { tint: 0x3c332e, unit: 20 });
      turn(
        b,
        'brass',
        [s * 7.4, 0, -3],
        [
          [2.2, 0],
          [2.2, 1.6],
          [1.4, 2.4],
          [0, 2.6],
        ],
        { tint: C.brass, seg: 8 },
      );
    });
    turn(
      b,
      'brass',
      [0, 0, 5],
      [
        [4.4, 0],
        [4.4, 1.2],
        [3.4, 1.7],
      ],
      { tint: C.gilt, seg: 14 },
    );
    b.at({ rx: Math.PI }, () =>
      turn(
        b,
        'glowing',
        [0, 0, -5.2],
        [
          [3.4, 0],
          [2.6, 1.6],
          [0, 2.4],
        ],
        { tint: 0xff4a24, power: 7, seg: 14 },
      ),
    );
  },
  /** The round plate on the front of a coupler's drum, with the works on it. */
  collar(b) {
    b.at({ rx: Math.PI }, () => {
      turn(
        b,
        'plate',
        [0, 0, -30],
        [
          [33, 0],
          [33, 22],
          [29, 27],
          [29, 30],
          [0, 30],
        ],
        { tint: 0x4a4238, wear: 0.7, seg: 28 },
      );
      turn(
        b,
        'brass',
        [0, 0, -8],
        [
          [34.4, 0],
          [36, 3],
          [33, 6],
          [29, 7],
        ],
        { tint: C.brass, wear: 0.5, seg: 28 },
      );
    });
    around(12, 32.4, (a, x, y) => ball(b, 'glowing', [x, y, 1.4], 1.1, { tint: 0xffc070, power: 8, seg: 7, rings: 5 }));
    around(8, 20, (a, x, y) => ball(b, 'brass', [x, y, 0], 1.6, { tint: C.bronze, seg: 7, rings: 5 }), 0.4);
  },
  /** The box the swell shutters hang in. */
  louvres(b) {
    for (const s of [-1, 1]) {
      block(b, 'walnut', [s * 27.5, 0, -8], [7, 62, 26], { tint: 0x5e3822, unit: 30 });
      block(b, 'walnut', [0, s * 28.5, -8], [48, 7, 26], { tint: 0x5e3822, unit: 30 });
      block(b, 'brass', [s * 27.5, 0, 5.6], [8, 64, 1.4], { tint: C.brass, unit: 30 });
      block(b, 'brass', [0, s * 28.5, 5.6], [48, 8, 1.4], { tint: C.brass, unit: 30 });
    }
    for (const x of [-1, 1])
      for (const y of [-1, 1]) ball(b, 'glowing', [x * 27.5, y * 28.5, 6.4], 1.8, { tint: 0xffc070, power: 8, seg: 8, rings: 5 });
  },
  /** Pieces of station. */
  beam(b) {
    block(b, 'iron', [0, 0, 0], [3, 3.4, 22], { tint: 0x5a4636, unit: 20 });
    for (const y of [-1, 1]) block(b, 'plate', [0, y * 2, 0], [5, 0.8, 22], { tint: 0x7a5236, unit: 20 });
  },
  sheet(b) {
    block(b, 'plate', [0, 0, 0], [12, 0.7, 15], { tint: 0x8a5a38, wear: 0.8, unit: 20 });
    rod(b, 'brass', [-6, 0.6, -5], [7, 0.8, 6], 0.7, { tint: C.brass, seg: 6 });
  },
  /** What the four clamps hold on. */
  lid(b) {
    b.at({ rx: Math.PI }, () => {
      turn(
        b,
        'plate',
        [0, 0, 3],
        [
          [22, 0],
          [22, 3],
          [19, 6],
          [8, 8.5],
          [0, 9],
        ],
        { tint: 0x54584a, wear: 0.7, seg: 26 },
      );
      turn(
        b,
        'brass',
        [0, 0, 3],
        [
          [23.4, 0],
          [23.4, 2.2],
          [22, 2.6],
        ],
        { tint: C.brass, seg: 26 },
      );
      turn(
        b,
        'enamel',
        [0, 0, 9.6],
        [
          [6.4, 0],
          [6.4, 1.8],
          [5.4, 2.6],
          [0, 2.6],
        ],
        { tint: C.cream, seg: 18 },
      );
    });
    for (let i = 0; i < 4; i++) b.at({ rz: (i * Math.PI) / 2 }, () => block(b, 'iron', [0, 14, -9], [2.6, 14, 2.4], { rx: 0.18, tint: 0x3c332e }));
  },
  /** The red cap. About the size of a piano, if you own a large piano. */
  cap(b) {
    b.at({ rx: Math.PI }, () => {
      turn(
        b,
        'brass',
        [0, 0, 1.2],
        [
          [11.4, 0],
          [11.4, 2.4],
          [9.8, 3.4],
          [8.6, 3.6],
        ],
        { tint: C.brass, seg: 26 },
      );
      turn(
        b,
        'glowing',
        [0, 0, 0.4],
        [
          [8.8, 3.5],
          [8.8, 4.3],
          [7.9, 4.6],
        ],
        { tint: 0xffb45a, power: 5, seg: 26 },
      );
      turn(
        b,
        'enamel',
        [0, 0, 0.2],
        [
          [7.9, 3],
          [7.9, 6.4],
          [6.9, 8.6],
          [4.4, 10.2],
          [0, 10.9],
        ],
        { tint: 0xc42a18, wear: 0.15, seg: 26 },
      );
      turn(
        b,
        'glowing',
        [0, 0, 10.6],
        [
          [2.4, 0],
          [1.9, 0.9],
          [0, 1.3],
        ],
        { tint: 0xff3a1c, power: 8, seg: 12 },
      );
      around(8, 10.4, (a, x, y) => ball(b, 'brass', [x, y, 4.8 - 0], 0.7, { tint: C.gilt, seg: 6, rings: 4 }), 0.2);
    });
  },
  /** A swell shutter, hinged along its middle. */
  vane(b) {
    block(b, 'walnut', [0, 0, 0], [46, 9.4, 1.6], { tint: 0x7a4a2c, unit: 30 });
    for (const y of [-3.4, 3.4]) block(b, 'brass', [0, y, 0.9], [46, 0.7, 0.4], { tint: C.brass });
    rod(b, 'brass', [-24.5, 0, 0], [24.5, 0, 0], 1.1, { tint: C.brass, seg: 8, caps: true });
  },
  /** A felt hammer on an arm: the arm reaches out along +x from the axle at the origin. */
  sweep(b) {
    rod(b, 'walnut', [0, 0, 0], [92, 0, 0], 3.4, { r2: 2.6, tint: 0x8a5a36, seg: 9 });
    rod(b, 'brass', [6, 0, 0], [15, 0, 0], 5, { tint: C.brass, seg: 12, caps: true });
    b.at({ x: 88 }, () => {
      b.lathe('walnut', {
        at: [0, -17, 0],
        rot: [0, 0, 0],
        profile: [
          [0, 0],
          [10, 0],
          [11.5, 4],
          [11.5, 12],
          [0, 14],
        ],
        seg: 18,
        tint: 0x6a3f24,
      });
      b.lathe('felt', {
        at: [0, -6, 0],
        rot: [0, 0, 0],
        profile: [
          [0, 0],
          [13, 0],
          [15.5, 5],
          [15.6, 14],
          [12, 21],
          [6, 24.5],
          [0, 25.4],
        ],
        seg: 20,
        tint: 0xe6dac0,
      });
      b.lathe('felt', {
        at: [0, -7.4, 0],
        rot: [0, 0, 0],
        profile: [
          [0, 0],
          [13.6, 0],
          [15.9, 3.2],
          [15.7, 5.6],
          [0, 6],
        ],
        seg: 20,
        tint: 0x9c2a22,
      });
    });
  },
  /** Three broad blades and a boss. The gaps are what you are looking for. */
  fan(b) {
    for (let i = 0; i < 3; i++)
      b.at({ rz: (i / 3) * Math.PI * 2 }, () => {
        b.extrude('brass', {
          at: [0, 0, -0.8],
          shape: [
            [4, -3],
            [15, -9.5],
            [25, -9],
            [25.6, 0],
            [25, 6],
            [15, 5],
            [4, 2],
          ],
          d: 1.4,
          bevel: 0,
          tint: C.bronze,
        });
        rod(b, 'iron', [2, -0.5, 1], [24, -1.5, 1], 0.9, { tint: 0x453a34, seg: 6 });
      });
    b.at({ rx: Math.PI }, () =>
      turn(
        b,
        'brass',
        [0, 0, -2.4],
        [
          [5.4, 0],
          [5.4, 3.2],
          [3.2, 5.6],
          [0, 6.4],
        ],
        { tint: C.brass, seg: 16 },
      ),
    );
  },
  mute(b) {
    b.at({ s: 3.2 }, () => mute(b));
  },
  /** Everybody gets out. */
  chute(b) {
    b.lathe('cloth', {
      at: [0, 0, 0],
      profile: [
        [6.2, 0],
        [5.9, 1.6],
        [4.6, 3.6],
        [2.6, 4.9],
        [0, 5.3],
      ],
      seg: 12,
      tint: 0xefe2c4,
    });
    around(6, 6.1, (a, x, y) => rod(b, 'cloth', [x, 0, y], [0, -7, 0], 0.07, { tint: C.rope, seg: 3 }));
    ball(b, 'leather', [0, -7.6, 0], 0.7, { sy: 1.5, tint: 0x3a2a24, seg: 7, rings: 5 });
  },
  /** What somebody left in the old number nine. */
  card(b) {
    block(b, 'walnut', [0, 0, 0], [7, 4.6, 0.5], { tint: C.walnut });
    block(b, 'glowing', [0, 0, 0.3], [6.2, 3.8, 0.2], { tint: 0xffe6b0, power: 3.2 });
    for (let i = 0; i < 5; i++) block(b, 'enamel', [-2.4 + i * 1.2, ((i * 7) % 5) * 0.5 - 1, 0.45], [0.7, 0.35, 0.1], { tint: C.black });
  },
};
function bollard(b, paint, lamp) {
  b.lathe('enamel', {
    at: [0, -3.4, 0],
    profile: [
      [0, 0],
      [1.1, 0.4],
      [1.5, 1.6],
      [1.35, 3.0],
      [1.35, 3.01],
    ],
    seg: 10,
    tint: C.cream,
    wear: 0.6,
  });
  b.lathe('enamel', {
    at: [0, -0.4, 0],
    profile: [
      [1.35, 0],
      [1.1, 2.4],
      [0.8, 3.2],
      [0, 3.3],
    ],
    seg: 10,
    tint: paint,
    wear: 0.5,
  });
  b.torus('cloth', { at: [0, -0.4, 0], R: 1.5, r: 0.24, seg: 12, tubeSeg: 4, tint: C.rope });
  rod(b, 'brass', [0, 2.8, 0], [0, 4.6, 0], 0.16, { seg: 5 });
  ball(b, 'glowing', [0, 5, 0], 0.75, { tint: lamp, power: 10, seg: 8, rings: 5 });
}

const cache = new Map();
const geometry = (name) => {
  if (!cache.has(name)) {
    const b = new ShipBuilder({ fine: true });
    MAKE[name](b);
    cache.set(name, b.geometry());
  }
  return cache.get(name);
};

const [M, Q, P, S, E] = [new THREE.Matrix4(), new THREE.Quaternion(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Euler(0, 0, 0, 'YXZ')];
const MAX = 44;

const T = new THREE.Vector3();
/** Bits: thrown about when something large comes apart. */
export class Debris {
  constructor(F) {
    this.F = F;
    this.bits = Array.from({ length: 22 }, (_, i) => ({
      it: F.herds.add(i % 2 ? 'beam' : 'sheet', { on: false, far: 3000 }),
      v: new THREE.Vector3(),
      w: new THREE.Vector3(),
      t: 0,
    }));
    this.i = 0;
  }
  /** n pieces from p, thrown about at `speed`, all of them also going at v. */
  burst(p, n, speed, size = 1, v = null) {
    for (let k = 0; k < n; k++) {
      const b = this.bits[(this.i = (this.i + 1) % this.bits.length)];
      T.set(Math.random() - 0.5, Math.random() - 0.4, Math.random() - 0.3).normalize();
      b.v.copy(T).multiplyScalar(speed * (0.4 + Math.random()));
      if (v) b.v.add(v);
      b.w.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(5);
      b.t = 6;
      Object.assign(b.it, {
        on: true,
        x: p.x + T.x * 20 * size,
        y: p.y + T.y * 20 * size,
        z: p.z + T.z * 20 * size,
        s: size * (0.5 + Math.random() * 0.8),
        flash: 0,
      });
    }
  }
  update(dt) {
    for (const b of this.bits) {
      if (!b.it.on) continue;
      b.t -= dt;
      b.v.y -= 24 * dt;
      b.it.x += b.v.x * dt;
      b.it.y += b.v.y * dt;
      b.it.z += b.v.z * dt;
      b.it.yaw += b.w.x * dt;
      b.it.pitch += b.w.y * dt;
      b.it.roll += b.w.z * dt;
      if (b.t < 0) b.it.on = false;
    }
  }
  clear() {
    for (const b of this.bits) b.it.on = false;
  }
}

/** Every loose thing on the course. Pieces keep the items they add and move them by writing to them. */
export class Herds {
  constructor(F) {
    this.F = F;
    const { G, stage } = F;
    this.u = G.engine.mats.actorUniforms();
    openAir(this.u, stage.sun);
    this.air = { uHaze: { value: 1 / 5200 }, uToSky: { value: stage.bd.toSky }, tSky: { value: bakeSky(G.engine.renderer, G.engine.tier).texture } };
    this.mat = shipMaterial(G, this.u, { env: skyEnv(G), air: this.air, plate: [3, 1.6], scale: 0.35 });
    this.kinds = new Map();
    this.group = new THREE.Group();
    stage.scene.add(this.group);
  }
  _kind(name) {
    let k = this.kinds.get(name);
    if (!k) {
      const m = new THREE.InstancedMesh(geometry(name), this.mat, MAX);
      m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 3).fill(1), 3);
      m.instanceColor.setUsage(THREE.DynamicDrawUsage);
      m.frustumCulled = false;
      m.count = 0;
      this.group.add(m);
      this.kinds.set(name, (k = { m, items: [] }));
    }
    return k;
  }
  /** o: { x, y, z, yaw, pitch, roll, s, leg, on, glow } → the item itself */
  add(name, o) {
    const it = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, roll: 0, s: 1, on: true, flash: 0, leg: null, far: 1700, ...o };
    this._kind(name).items.push(it);
    return it;
  }
  drop(leg) {
    for (const k of this.kinds.values()) k.items = k.items.filter((i) => i.leg !== leg);
  }
  draw() {
    const { boat, leg } = this.F;
    for (const { m, items } of this.kinds.values()) {
      let n = 0;
      let lit = false;
      for (const i of items) {
        if (!i.on || (i.leg && i.leg !== leg) || n >= MAX) continue;
        const dz = boat.pos.z - i.z;
        if (dz > i.far || dz < -500) continue;
        m.setMatrixAt(n, M.compose(P.set(i.x, i.y, i.z), Q.setFromEuler(E.set(i.pitch, i.yaw, i.roll)), S.setScalar(i.s)));
        const f = 1 + i.flash * 2.4;
        m.instanceColor.setXYZ(n, f, f, f);
        lit ||= f !== 1 || m.userData.lit;
        n++;
      }
      m.count = n;
      m.visible = n > 0;
      m.instanceMatrix.needsUpdate = n > 0;
      m.instanceColor.needsUpdate = n > 0;
    }
  }
  /** One of each, so that the first real one does not have to be compiled. */
  warm(names) {
    for (const n of names) this._kind(n);
  }
  dispose() {
    this.group.removeFromParent();
    for (const { m } of this.kinds.values()) m.dispose();
    this.mat.dispose();
  }
}

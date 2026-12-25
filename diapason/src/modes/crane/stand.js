// The controls in the booth: a walnut desk edge with two brass levers on it, your own gloves on them, and between them a small
// working model of the crane, which somebody made and which is always right.
//
// It is built as it is seen: the eye at the origin, -z ahead, for a lens of LENS degrees. The view narrows as the load goes
// further off; place() squeezes the stand by the same amount, so that on the screen it stays exactly the size it was built.
import * as THREE from 'three';
import { ModelBuilder } from '../../gfx/builder.js';
import { makeArms, POSES, lerpPose } from '../../gfx/hands.js';
import { gunMaterial } from '../../gfx/guns/rig.js';
import { clamp, damp, Spring } from '../../core/util.js';
import { Sheet, namePlate } from '../valves/print.js';

const LENS = Math.tan((52 * Math.PI) / 360);
const Q = Math.PI / 2;
const SHAFT = 0.17;
const DESK = -0.5; // height of the desk top
const KNOB = 0.031;
const ELBOW = [0.5, -0.74, -0.06];

const _v = new THREE.Vector3();
const _x = new THREE.Vector3();
const _y = new THREE.Vector3();
const _z = new THREE.Vector3();
const _m = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _e = new THREE.Euler();

export class Stand {
  /** slot: which way the travelling lever moves, 0 left and right, PI/2 away and back (as the rail lies, seen from here). */
  constructor(G, L, slot, kind = 'cutter') {
    this.G = G;
    this.L = L;
    const { mats } = G.engine;
    this.u = mats.actorUniforms();
    this.mat = mats.actor(this.u, { weave: false });
    this.armMat = gunMaterial(mats, this.u);
    this.root = new THREE.Group(); // the eye
    this.body = new THREE.Group(); // the desk, which stays where it is when you look round
    this.root.add(this.body);
    this.pull = new Spring(190, 13, 0);
    this.throw_ = new Spring(260, 19, 0);
    this.rattle = new Spring(340, 9, 0);
    this.look = new THREE.Vector2();
    this._desk(slot);
    this._levers(slot);
    this._model(kind);
    this.arms = makeArms(this.armMat);
    this.body.add(this.arms.mesh);
    this.grip = lerpPose(new Float32Array(20), POSES.cup, POSES.fist, 0.42);
    this.open = lerpPose(new Float32Array(20), POSES.cup, POSES.open, 0.45);
    this.pose = new Float32Array(20);
    L.scene.add(this.root);
    try {
      G.engine.renderer.compile(this.root, G.engine.camera, L.scene);
    } catch {
      // later, then
    }
  }
  _mesh(b, mat = this.mat, parent = this.body) {
    const m = new THREE.Mesh(b.geometry(), mat);
    m.frustumCulled = false;
    parent.add(m);
    return m;
  }
  _desk(slot) {
    const b = new ModelBuilder();
    b.box('walnut', { at: [0, DESK - 0.05, -0.93], size: [2.6, 0.05, 0.62], tint: 0x5f3a24, bevel: 0.014 });
    b.box('brass', { at: [0, DESK - 0.034, -0.618], size: [2.6, 0.018, 0.012], bevel: 0.004 });
    b.box('enamel', { at: [0, DESK - 0.002, -1.12], size: [2.6, 0.05, 0.2], tint: 0x24443b, bevel: 0.012 });
    b.box('brass', { at: [0, DESK + 0.044, -1.02], size: [2.6, 0.01, 0.014], bevel: 0.003 });
    // a quadrant for each lever: a drum with a slot, on a square foot
    for (const s of [-1, 1])
      b.at({ x: s * 0.27, y: DESK, z: -0.84, ry: s < 0 ? slot : Q }, () => {
        b.box('iron', { size: [0.2, 0.018, 0.13], tint: 'ink', bevel: 0.006 });
        for (const e of [-1, 1])
          for (const f of [-1, 1]) b.cyl('steel', { at: [e * 0.086, 0.018, f * 0.052], r: 0.007, h: 0.005, seg: 6, bevel: 0.001, caps: 'top' });
        for (const e of [-1, 1])
          b.at({ z: e * 0.032, rx: Q }, () =>
            b.lathe('brass', {
              seg: 30,
              crease: 0.5,
              tint: s < 0 ? 0xd7a856 : 0xc9903f,
              profile: [
                [0, -0.013],
                [0.078, -0.013],
                [0.083, -0.009],
                [0.083, 0.009],
                [0.078, 0.013],
                [0, 0.013],
              ],
            }),
          );
        b.at({ rx: Q }, () =>
          b.lathe('iron', {
            seg: 24,
            crease: 0.5,
            tint: 'ink',
            profile: [
              [0.068, -0.02],
              [0.068, 0.02],
            ],
          }),
        );
        // notches round the rim
        for (let i = -4; i <= 4; i++) {
          const a = i * 0.17;
          for (const e of [-1, 1])
            b.box('steel', {
              at: [Math.sin(a) * 0.084, Math.cos(a) * 0.084, e * 0.032],
              rot: [0, 0, -a],
              size: [0.004, i % 4 ? 0.005 : 0.009, 0.022],
              bevel: 0.001,
            });
        }
        if (s > 0) b.box('enamel', { at: [-0.03, 0.09, 0.032], rot: [0, 0, 0.36], size: [0.05, 0.004, 0.016], tint: 'oxide', bevel: 0.001 });
      });
    // frame of the little crane
    b.box('walnut', { at: [0, DESK + 0.046, -1.12], size: [0.3, 0.02, 0.09], tint: 0x7a4a2c, bevel: 0.005 });
    b.box('enamel', { at: [0, DESK + 0.0665, -1.12], size: [0.27, 0.003, 0.07], tint: 0x6d7a70, bevel: 0.001 });
    for (const s of [-1, 1]) b.cyl('brass', { at: [s * 0.125, DESK + 0.066, -1.12], r: 0.004, h: 0.124, seg: 8 });
    for (const z of [-0.008, 0.008])
      b.box('enamel', { at: [0, DESK + 0.186, -1.12 + z], size: [0.262, 0.007, 0.004], tint: 'mustard', bevel: 0.001 });
    this._mesh(b);
    // enamel plates that say which is which
    const S = new Sheet(512);
    S.add('along', 300, 84, namePlate('RUNS IT ALONG'));
    S.add('go', 300, 84, namePlate('LETS IT GO'));
    const p = new ModelBuilder();
    for (const [n, s] of [
      ['along', -1],
      ['go', 1],
    ])
      p.at({ x: s * 0.27, y: DESK + 0.006, z: -0.704, rx: -0.95 }, () =>
        p.quad('enamel', {
          p: [
            [-0.075, -0.021, 0],
            [0.075, -0.021, 0],
            [0.075, 0.021, 0],
            [-0.075, 0.021, 0],
          ],
          uv01: S.uv(n),
          nu: 1,
          nv: 1,
          tint: 'white',
        }),
      );
    this.paper = this.G.engine.mats.actor(this.u, { weave: false });
    this.paper.map = S.texture();
    this._mesh(p, this.paper);
  }
  _levers(slot) {
    this.levers = [-1, 1].map((s) => {
      const g = new THREE.Group();
      g.position.set(s * 0.27, DESK + 0.004, -0.84);
      g.rotation.y = s < 0 ? slot : Q;
      const arm = new THREE.Group(); // swings about its own z
      g.add(arm);
      this.body.add(g);
      const b = new ModelBuilder();
      b.at({ y: 0.05 }, () => {
        b.box('brass', { at: [0, 0, 0], size: [0.017, SHAFT - 0.03, 0.03], bevel: 0.004, tint: 0xe2b566 });
        b.lathe('brass', {
          at: [0, SHAFT - 0.034, 0],
          seg: 16,
          crease: 0.6,
          tint: 0xd7a856,
          profile: [
            [0.012, 0],
            [0.018, 0.006],
            [0.018, 0.012],
            [0.011, 0.018],
            [0.011, 0.03],
          ],
        });
        b.sphere(s < 0 ? 'walnut' : 'enamel', {
          at: [0, SHAFT - 0.012, 0],
          r: KNOB,
          tint: s < 0 ? 0x6b3b22 : 0xb4402c,
          gloss: 0.6,
          seg: 20,
          rings: 12,
        });
      });
      this._mesh(b, this.mat, arm);
      return { s, arm, knob: new THREE.Vector3() };
    });
  }
  /** The model: trolley on its rail, and a thing on a string. */
  _model(kind) {
    const t = new ModelBuilder();
    t.box('enamel', { at: [0, 0, 0], size: [0.026, 0.008, 0.03], tint: 'oxide', bevel: 0.002 });
    for (const x of [-0.008, 0.008])
      for (const z of [-0.012, 0.012]) t.at({ x, y: 0.001, z, rx: Q }, () => t.cyl('brass', { at: [0, -0.002, 0], r: 0.004, h: 0.004, seg: 10 }));
    this.mini = this._mesh(t);
    this.string = this._mesh(line());
    const c = new ModelBuilder();
    if (kind === 'cutter') this._toy(c);
    else c.box('walnut', { at: [0, -0.009, 0], size: [0.03, 0.02, 0.02], tint: 0xa27f54, bevel: 0.001 });
    this.toy = this._mesh(c);
    this.toyY = -0.075;
    this.toyV = 0;
  }
  _toy(c) {
    c.at({ rz: -Q }, () =>
      c.lathe('enamel', {
        seg: 12,
        crease: 1.2,
        tint: 'cream',
        profile: [
          [0, -0.024],
          [0.005, -0.021],
          [0.0085, -0.008],
          [0.0085, 0.008],
          [0.006, 0.02],
          [0, 0.026],
        ],
      }),
    );
    for (const z of [-1, 1])
      c.at({ z: z * 0.013, x: -0.006, rz: -Q }, () =>
        c.lathe('enamel', {
          seg: 10,
          crease: 0.9,
          tint: 'oxide',
          profile: [
            [0.003, -0.012],
            [0.0055, -0.008],
            [0.0055, 0.009],
            [0.0045, 0.012],
            [0, 0.012],
          ],
        }),
      );
    c.box('enamel', { at: [-0.003, -0.0015, 0], size: [0.01, 0.003, 0.028], tint: 'bottle', bevel: 0.0008 });
  }

  /** The eye is where the camera is; aspect decides how far away the desk has to be to fit. */
  place(cam) {
    const k = Math.tan((cam.fov * Math.PI) / 360) / LENS;
    this.root.position.copy(cam.position);
    this.root.quaternion.copy(cam.quaternion);
    this.root.scale.set(k, k, 1);
    const tall = clamp((1.15 - cam.aspect) / 0.7);
    this.body.position.set(0, -0.1 * tall, -0.85 * tall);
  }
  /**
   * now: { lever -1..1, brake 0..1, letting: is the release lever held, at 0..1 along the rail, right: 1 if the far end lies to the
   * right, swing, state, look: how far the head is turned from straight ahead [x, y] }
   */
  update(dt, now) {
    const t = this.throw_;
    t.target = now.lever;
    t.step(dt);
    this.pull.target = now.letting ? 1 : 0;
    this.pull.step(dt);
    this.rattle.step(dt);
    const [along, go] = this.levers;
    const shiver = this.rattle.x * 0.05;
    along.arm.rotation.z = -t.x * 0.62 + shiver;
    go.arm.rotation.z = 0.32 - clamp(this.pull.x, -0.1, 1.15) * 0.95 - shiver;
    this.look.x = damp(this.look.x, now.look[0], 14, dt);
    this.look.y = damp(this.look.y, now.look[1], 14, dt);
    this.body.rotation.set(this.look.y * 0.8, -this.look.x * 0.8, 0, 'YXZ');
    this.body.position.y += this.rattle.x * 0.012 - 0.008 * now.brake;
    this.body.updateMatrix();
    for (const l of this.levers) this._hold(l, dt, now);
    this._play(dt, now);
    this._light(dt);
  }
  /** A glove over a knob, and a sleeve back to where the elbow would be. */
  _hold(l, dt, now) {
    const s = l.s;
    l.arm.parent.updateMatrix();
    l.arm.updateMatrix();
    l.knob
      .set(0, 0.05 + SHAFT - 0.012, 0)
      .applyMatrix4(l.arm.matrix)
      .applyMatrix4(l.arm.parent.matrix);
    const arm = s < 0 ? this.arms.left : this.arms.right;
    // fingers over the top and down the far side
    _q.setFromEuler(_e.set(-0.2, s * 0.22, s * -0.16, 'YXZ'));
    _e.order = 'XYZ';
    _v.set(s * 0.002, -KNOB - 0.012, -0.076).applyQuaternion(_q);
    const loose = s > 0 && !now.letting ? 0.35 : 0;
    arm.hand.position.copy(l.knob).sub(_v);
    arm.hand.position.y += loose * 0.012;
    arm.hand.quaternion.copy(_q);
    arm.setFingers(lerpPose(this.pose, this.grip, this.open, loose));
    const w = arm.hand.position;
    _z.set(s * ELBOW[0] + (w.x - s * 0.27) * 0.4, ELBOW[1], ELBOW[2])
      .sub(w)
      .normalize();
    _y.set(0, 1, 0).applyQuaternion(_q);
    _y.addScaledVector(_z, -_y.dot(_z)).normalize();
    _x.crossVectors(_y, _z);
    arm.fore.position.copy(w);
    arm.fore.quaternion.setFromRotationMatrix(_m.makeBasis(_x, _y, _z));
  }
  _play(dt, now) {
    const x = (now.at - 0.5) * 0.2 * now.right;
    const y = DESK + 0.196;
    this.mini.position.set(x, y, -1.12);
    const floor = -0.117;
    const hung = now.state === 'hung' || now.state === 'fetching';
    if (hung) {
      this.toyV = 0;
      this.toyY = damp(this.toyY, -0.075, 4, dt);
    } else if (this.toyY > floor && now.state === 'falling' && now.falling) {
      this.toyV -= 0.42 * dt;
      this.toyY = Math.max(floor, this.toyY + this.toyV * dt);
    } else this.toyY = Math.max(floor, Math.min(this.toyY, floor + 0.001));
    const a = hung ? now.swing * now.right : 0;
    const l = -this.toyY;
    this.toy.position.set(x + Math.sin(a) * l + (hung ? 0 : now.slip * now.right), y - Math.cos(a) * l, -1.12);
    this.toy.rotation.set(0, now.right < 0 ? Math.PI : 0, a * (now.right < 0 ? -1 : 1));
    this.string.position.set(x, y, -1.12);
    this.string.rotation.z = a;
    this.string.scale.y = hung ? l - 0.008 : 0.03;
  }
  _light(dt) {
    if ((this.relight = (this.relight ?? 0) - dt) > 0) return;
    this.relight = 0.12;
    const p = this.G.engine.camera.position;
    this.L.light(this.u, p.x, p.y - 0.3, p.z);
    // the booth's own lamp, so that nobody works in the dark
    this.u.uSH.value[0].add(LAMP);
    this.u.uSH.value[2].addScaledVector(LAMP, 0.8);
  }
  dispose() {
    this.root.removeFromParent();
    this.root.traverse((m) => {
      if (m.isMesh && m !== this.arms.mesh) m.geometry.dispose();
    });
    this.arms.mesh.geometry.dispose();
    this.arms.mesh.skeleton.dispose();
    this.paper.map.dispose();
    for (const m of [this.mat, this.armMat, this.paper]) m.dispose();
  }
}
const LAMP = new THREE.Vector3(0.07, 0.055, 0.037);

function line() {
  const b = new ModelBuilder();
  b.cyl('steel', { at: [0, -1, 0], r: 0.0009, h: 1, seg: 4, tint: 'ink' });
  return b;
}

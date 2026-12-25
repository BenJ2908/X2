// The gun itself: a ring that turns, a cradle that tips, two barrels that kick, and everything bolted to them. It has weight:
// it is told where to point and gets there in its own time.
import * as THREE from 'three';
import { angleDelta, clamp, damp, Spring } from '../../core/util.js';
import { ModelBuilder } from '../../gfx/builder.js';
import { ShipBuilder, shipMaterial } from '../../gfx/ships/kit.js';
import { makeArms } from '../../gfx/hands.js';
import { hold } from '../../actors/view/tracks.js';
import { Glass } from './glass.js';
import { GEO, barrelModel, casting, caseModel, cradleModel, flapModel, needleModel, ringModel, sightModel, starModel } from './models.js';

const V = () => new THREE.Vector3();
const Y = new THREE.Vector3(0, 1, 0);
const X = new THREE.Vector3(1, 0, 0);
const CASES = 18;
const FLAPS = 15; // on each barrel
const [m1, m2, q1, q2, v1, v2, one] = [
  new THREE.Matrix4(),
  new THREE.Matrix4(),
  new THREE.Quaternion(),
  new THREE.Quaternion(),
  V(),
  V(),
  V(),
];
const SIDES = [-1, 1];

/** The actor material, with iron that glows along the barrel as it gets hot. */
function barrelMaterial(mats, u, heat) {
  const m = mats.actor(u, { weave: false });
  const base = m.onBeforeCompile;
  m.onBeforeCompile = (s, r) => {
    base(s, r);
    s.uniforms.uHeat = heat;
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uHeat;').replace(
      'totalEmissiveRadiance += vColor.rgb',
      `{ float z_ = -vOP.z, k_ = uHeat*( smoothstep( 2.5, 4.6, z_ ) * .85 + .30 * smoothstep( 5.0, 6.0, z_ ) + .16 * smoothstep( .6, 2.4,
        z_ ) ) * ( .86 + .28 * on2_.g );
        totalEmissiveRadiance += ( vec3( .55, .040, .016 ) * smoothstep( .16, .62, k_ ) + vec3( 1.5, .34, .20 ) * smoothstep( .55, 1.0, k_ )
          + vec3( 1.6, 1.0, .72 ) * smoothstep( .96, 1.25, k_ ) ) * 1.25; }
        totalEmissiveRadiance += vColor.rgb`,
    );
  };
  m.customProgramCacheKey = () => 'ac|barrel';
  return m;
}
function canvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return [c.getContext('2d'), t];
}

export class Mount {
  /** o: { at, yaw, dome (false if the room has its own), arms (default true) } */
  constructor(L, o = {}) {
    const G = (this.G = L.G);
    this.L = L;
    this.at = V().fromArray(o.at || [0, 0, 0]);
    this.home = o.yaw || 0;
    this.yaw = this.pitch = 0; // where the gun is, in the house's own frame
    this.want = { yaw: 0, pitch: 0 };
    this.vy = this.vp = 0;
    this.heat = 0;
    this.venting = 0; // 0 shut .. 1 wide open: the jackets
    this.strain = 0; // how hard a jammed ring is being pushed
    this.jam = null; // { yaw, left } while the ring is stuck
    this.shots = 0;
    const { mats, tier } = G.engine;
    this.shadows = tier.shadow > 0;
    this.u = mats.actorUniforms();
    this.uHeat = { value: 0 };
    this.mat = shipMaterial(G, this.u, { plate: [1.1, 0.62] }); // the castings are made with the ships' own kit
    this.hot = barrelMaterial(mats, this.u, this.uHeat);
    this.own = [this.mat, this.hot];
    this.root = new THREE.Group();
    this.root.name = 'battery six';
    this.root.position.copy(this.at);
    this.root.rotation.y = this.home;
    this.ring = new THREE.Group();
    this.cradle = new THREE.Group();
    this.cradle.position.fromArray(GEO.trunnion);
    this.root.add(this.ring);
    this.ring.add(this.cradle);
    this._parts(o);
    this._faces();
    if (o.arms !== false) this._arms();
    L.scene.add(this.root);
    this.pose();
    this.relight();
  }
  _mesh(parent, key, build, mat = this.mat, B = ShipBuilder) {
    const m = new THREE.Mesh(casting(key, build, B), mat);
    m.castShadow = m.receiveShadow = this.shadows;
    parent.add(m);
    return m;
  }
  _parts(o) {
    this._mesh(this.ring, `ring ${o.dome !== false}`, (b) => ringModel(b, o));
    this._mesh(this.cradle, 'cradle', cradleModel);
    const geo = casting('barrel', barrelModel);
    this.barrels = SIDES.map((s) => {
      const m = new THREE.Mesh(geo, this.hot);
      m.position.x = s * GEO.bore;
      m.castShadow = m.receiveShadow = this.shadows;
      this.cradle.add(m);
      return { s, m, kick: new Spring(210, 15), star: new Spring(260, 15), shot: 99 };
    });
    const star = casting('star', starModel);
    for (const b of this.barrels) {
      b.wheel = new THREE.Mesh(star, this.mat);
      b.wheel.position.set(b.s * 0.33, 0.06, -0.62);
      this.cradle.add(b.wheel);
    }
    this.sight = this._mesh(this.root, 'sight', sightModel);
    this.sight.castShadow = false;
    const inst = (key, build, n) => {
      const m = new THREE.InstancedMesh(casting(key, build), this.mat, n);
      m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      m.frustumCulled = false;
      return m;
    };
    this.flaps = inst('flap', flapModel, FLAPS * 2);
    this.cradle.add(this.flaps);
    this.shells = inst('case', caseModel, CASES);
    this.shells.instanceMatrix.array.fill(0);
    this.ring.add(this.shells);
    this.cases = Array.from({ length: CASES }, () => ({ p: V(), v: V(), q: new THREE.Quaternion(), w: V(), t: 99, down: false }));
    this.nextCase = 0;
    if (o.dome !== false) {
      const sun = V().fromArray(this.L.backdrop?.sun?.toArray?.() || [0.3, 0.4, -0.8]);
      this.sun = sun.applyAxisAngle(Y, -this.home);
      this.glass = new Glass(this.G, this.sun.clone());
      this.ring.add(this.glass.mesh);
    }
  }
  /** The two dials and the slate: printed or chalked, so they have pictures of their own. */
  _faces() {
    const [x, t] = canvas(512, 256);
    for (const [i, word] of ['HEAT', 'BATTERY'].entries()) {
      const c = 128 + i * 256;
      x.fillStyle = '#f3ead6';
      x.beginPath();
      x.arc(c, 128, 126, 0, 7);
      x.fill();
      x.lineWidth = 15;
      x.strokeStyle = '#a8322a';
      x.beginPath();
      i ? x.arc(c, 128, 92, Math.PI * 0.75, Math.PI * 1.1) : x.arc(c, 128, 92, Math.PI * 1.8, Math.PI * 2.25);
      x.stroke();
      x.strokeStyle = '#231d17';
      for (let k = 0; k <= 20; k++) {
        const a = Math.PI * (0.75 + (1.5 * k) / 20);
        x.lineWidth = k % 5 ? 3 : 7;
        x.beginPath();
        x.moveTo(c + Math.cos(a) * 112, 128 + Math.sin(a) * 112);
        x.lineTo(c + Math.cos(a) * (k % 5 ? 98 : 88), 128 + Math.sin(a) * (k % 5 ? 98 : 88));
        x.stroke();
      }
      x.fillStyle = '#231d17';
      x.textAlign = 'center';
      x.font = `${i ? 27 : 32}px Federo, serif`;
      x.fillText(word, c, 214);
    }
    this.tex = [t];
    const mk = (map) => {
      const m = this.G.engine.mats.actor(this.u, { weave: false });
      m.map = map;
      this.own.push(m);
      return m;
    };
    const plate =
      (w, h, u0 = 0, u1 = 1) =>
      (b) =>
        b.quad('enamel', {
          tint: 'white',
          p: [
            [-w / 2, -h / 2, 0],
            [w / 2, -h / 2, 0],
            [w / 2, h / 2, 0],
            [-w / 2, h / 2, 0],
          ],
          uv01: [u0, 0, u1, 1],
          nu: 1,
          nv: 1,
        });
    const box = new THREE.Group();
    box.position.set(0, 0.215, -0.02);
    box.rotation.x = -0.3;
    this.cradle.add(box);
    const faces = this._mesh(box, 'faces', plate(0.312, 0.156), mk(t), ModelBuilder);
    faces.position.z = 0.002;
    faces.castShadow = false;
    this.needles = SIDES.map((s) => {
      const n = this._mesh(box, 'needle', needleModel);
      n.position.set(s * 0.078, 0, 0.006);
      n.castShadow = false;
      return n;
    });
    const [sx, st] = canvas(384, 272);
    this.tex.push(st);
    this.chalk = sx;
    this.slate = this._mesh(this.ring, 'slate', plate(0.66, 0.47), mk(st), ModelBuilder);
    this.slate.position.set(-1.5, 3.66, -1.72);
    this.slate.rotation.set(-0.12, 0.72, 0, 'YXZ');
    this.slate.translateZ(0.002);
    this.slate.castShadow = false;
    this.write('');
  }
  /** Chalk on the slate. Lines are divided by \n; a line beginning with # is larger. Costs a texture upload: not every frame. */
  write(text) {
    if (text === this.said) return;
    this.said = text;
    const x = this.chalk;
    const { width: w, height: h } = x.canvas;
    x.fillStyle = '#26292a';
    x.fillRect(0, 0, w, h);
    // yesterday's sums, not quite wiped off
    x.fillStyle = 'rgba(210,205,190,.05)';
    for (let i = 0; i < 9; i++) x.fillRect(((i * 97) % w) - 40, ((i * 61) % h) - 6, 150, 16 + ((i * 13) % 22));
    x.fillStyle = x.strokeStyle = '#ece6d4';
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    const L = String(text).split('\n').filter(Boolean);
    const size = L.map((l) => (l[0] === '#' ? 74 : 42));
    let y = (h - size.reduce((a, b) => a + b * 1.06, 0)) / 2;
    L.forEach((l, i) => {
      const s = l.replace(/^#/, '');
      let px = size[i];
      x.font = `${px}px Federo, serif`;
      px *= Math.min(1, (w * 0.9) / x.measureText(s).width);
      x.font = `${px}px Federo, serif`;
      x.lineWidth = 1.6;
      x.save();
      x.translate(w / 2 + (((i * 7) % 5) - 2) * 3, y + size[i] * 0.54);
      x.rotate((((i * 5) % 3) - 1) * 0.012);
      x.fillText(s, 0, 0);
      x.strokeText(s, 0, 0);
      x.restore();
      y += size[i] * 1.06;
    });
    // the drag of the chalk
    x.globalCompositeOperation = 'destination-out';
    x.fillStyle = 'rgba(0,0,0,.16)';
    for (let i = 0; i < 260; i++) x.fillRect((i * 73.7) % w, (i * 41.3) % h, 2, 2);
    x.globalCompositeOperation = 'destination-over';
    x.fillStyle = '#26292a';
    x.fillRect(0, 0, w, h);
    x.globalCompositeOperation = 'source-over';
    this.tex[1].needsUpdate = true;
  }
  _arms() {
    const arms = (this.arms = makeArms(this.mat));
    arms.mesh.castShadow = arms.mesh.receiveShadow = false;
    this.cradle.add(arms.mesh);
    const pose = [2, 58, 66, 40, 0, 70, 78, 46, -2, 74, 80, 46, -4, 76, 78, 46, -8, 4, 24, 30];
    this.grips = {
      right: hold({ grip: [0.19, 0.125, 0.3, 0.021], f: [-0.34, 0.1, -0.94], p: [-0.94, 0.05, 0.34], pose }),
      left: hold({ grip: [-0.19, 0.125, 0.3, 0.021], f: [0.34, 0.1, -0.94], p: [0.94, 0.05, 0.34], pose }),
    };
    for (const side of ['right', 'left']) {
      const h = this.grips[side];
      const arm = arms[side];
      const s = side === 'right' ? 1 : -1;
      arm.hand.position.copy(h.pos);
      arm.hand.quaternion.copy(h.q);
      arm.setFingers(h.pose);
      const z = V()
        .set(s * 0.42, -0.24, 0.95)
        .sub(h.pos)
        .normalize();
      const y = V().set(0, 1, 0).applyQuaternion(h.q);
      y.addScaledVector(z, -y.dot(z)).normalize();
      arm.fore.position.copy(h.pos);
      arm.fore.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(V().crossVectors(y, z), y, z));
    }
    arms.mesh.visible = false;
  }
  /** Somebody is in the seat: their hands are on the handles. */
  set manned(on) {
    if (this.arms) this.arms.mesh.visible = on;
    this.sight.visible = true;
  }

  // ---- where things are, in the house's frame -----------------------------------------------------------------
  /** Which way the gun points. */
  dir(out) {
    const c = Math.cos(this.pitch);
    return out.set(-Math.sin(this.yaw) * c, Math.sin(this.pitch), -Math.cos(this.yaw) * c);
  }
  eye(out, yaw = this.yaw, pitch = this.pitch) {
    return out
      .fromArray(GEO.eye)
      .applyAxisAngle(X, pitch * GEO.tip)
      .add(v2.fromArray(GEO.trunnion))
      .applyAxisAngle(Y, yaw);
  }
  /** The end of barrel i, or a place z metres along it. */
  muzzle(i, out, z = GEO.muzzle) {
    return out
      .set(SIDES[i] * GEO.bore, 0, -z)
      .applyAxisAngle(X, this.pitch)
      .add(v2.fromArray(GEO.trunnion))
      .applyAxisAngle(Y, this.yaw);
  }
  toLevel(v, out = v) {
    return out.copy(v).applyAxisAngle(Y, this.home).add(this.at);
  }

  // ---- working it -----------------------------------------------------------------------------------------------
  aim(yaw, pitch) {
    this.want.yaw = yaw;
    this.want.pitch = clamp(pitch, GEO.low, GEO.high);
  }
  /** One round from barrel i. */
  fire(i, k = 1) {
    const b = this.barrels[i];
    b.kick.kick(GEO.throw * 21 * k);
    b.star.target -= Math.PI / 3;
    b.shot = 0;
    this.shots++;
    const c = this.cases[this.nextCase];
    this.nextCase = (this.nextCase + 1) % CASES;
    c.t = 0;
    c.down = false;
    c.p
      .set(b.s * 0.7, 0.2, 0.12)
      .applyAxisAngle(X, this.pitch)
      .add(v2.fromArray(GEO.trunnion));
    c.v.set(b.s * (1.5 + Math.random() * 0.8), 2.1 + Math.random() * 0.9, 1.3 + Math.random() * 0.7);
    c.w.set(9 + Math.random() * 9, Math.random() * 6 - 3, b.s * 5);
    c.q.setFromAxisAngle(X, 1.4 + Math.random() * 0.4);
    if (this.glass) this.glass.u.uShot.value.setComponent(i, 0);
  }
  /** Jam the ring where it stands. `left` runs from 1 to 0 as it is worked loose. */
  stick() {
    this.jam = { yaw: this.yaw, left: 1, side: 0 };
  }
  _turn(dt) {
    let want = this.want.yaw;
    if (this.jam) want = this.jam.yaw + clamp(angleDelta(this.jam.yaw, want) * 0.22, -0.055, 0.055);
    const n = Math.max(1, Math.ceil(dt * 120));
    const h = dt / n;
    for (let i = 0; i < n; i++) {
      this.vy += (185 * angleDelta(this.yaw, want) - 21 * this.vy) * h;
      this.vy = clamp(this.vy, -2.7, 2.7);
      this.yaw += this.vy * h;
      this.vp += (230 * (this.want.pitch - this.pitch) - 24 * this.vp) * h;
      this.vp = clamp(this.vp, -2.3, 2.3);
      this.pitch += this.vp * h;
    }
    this.strain = this.jam ? clamp(Math.abs(angleDelta(this.jam.yaw, this.want.yaw)) / 0.2) : 0;
  }
  _cases(dt) {
    let any = false;
    const lie = 0.2;
    this.cases.forEach((c, i) => {
      if (c.t > 4.2) return;
      any = true;
      c.t += dt;
      if (!c.down) {
        c.v.y -= 9.8 * dt;
        c.p.addScaledVector(c.v, dt);
        c.q.premultiply(q1.setFromAxisAngle(v1.copy(c.w).normalize(), c.w.length() * dt));
        if (c.p.y < lie && c.v.y < 0) {
          const hard = -c.v.y;
          c.p.y = lie;
          c.v.set(c.v.x * 0.5, hard * 0.32, c.v.z * 0.5);
          c.w.multiplyScalar(0.6);
          if (hard > 1.4) this.clink?.(c.p, clamp(hard / 8));
          if (hard < 1.1) {
            c.down = true;
            c.q.setFromAxisAngle(X, Math.PI / 2).premultiply(q1.setFromAxisAngle(Y, c.w.x));
          }
        }
      }
      const s = c.t > 3.6 ? clamp((4.2 - c.t) / 0.6) : 1;
      this.shells.setMatrixAt(i, m1.compose(c.p, c.q, one.setScalar(Math.max(1e-4, s) * 1.15)));
    });
    this.shells.visible = any;
    if (any) this.shells.instanceMatrix.needsUpdate = true;
  }
  _flaps() {
    const open = this.venting * 1.25;
    const L = m2;
    let n = 0;
    for (const b of this.barrels)
      for (let c = 0; c < 5; c++)
        for (let r = 0; r < 3; r++) {
          const a = (c / 5) * Math.PI * 2 + (r & 1 ? 0.6 : 0);
          L.makeRotationZ(a).setPosition(b.s * GEO.bore, 0, b.m.position.z);
          m1.compose(v1.set(0, 0.166, -0.86 - r * 0.43 - (r > 1 ? 0.02 : 0)), q1.setFromAxisAngle(X, open), one.setScalar(1));
          this.flaps.setMatrixAt(n++, L.multiply(m1));
        }
    this.flaps.instanceMatrix.needsUpdate = true;
  }
  /** Put every piece where the numbers say. */
  pose() {
    this.ring.rotation.y = this.yaw;
    this.cradle.rotation.x = this.pitch;
    for (const b of this.barrels) {
      b.m.position.z = Math.max(-0.03, b.kick.x);
      b.wheel.rotation.x = b.star.x;
    }
    this._flaps();
    const e = this.eye(v1);
    this.sight.position.copy(e).addScaledVector(this.dir(v2), 1.75);
    this.sight.quaternion.setFromAxisAngle(Y, this.yaw).multiply(q2.setFromAxisAngle(X, this.pitch));
  }
  relight() {
    const p = this.toLevel(v1.set(0, GEO.trunnion[1] + 0.5, 0.2));
    this.L.light(this.u, p.x, p.y, p.z);
  }
  step(dt) {
    this._turn(dt);
    for (const b of this.barrels) {
      b.kick.step(dt);
      b.star.step(dt);
      b.shot += dt;
    }
    this.pose();
    this._cases(dt);
    this.uHeat.value = damp(this.uHeat.value, this.heat, 6, dt);
    this.needles[0].rotation.z = damp(
      this.needles[0].rotation.z,
      2.356 - clamp(this.heat) * 4.712 + (this.heat > 0.7 ? (Math.random() - 0.5) * 0.1 : 0),
      9,
      dt,
    );
    if (this.glass) {
      const g = this.glass;
      // where each barrel goes through the air curtain
      for (let i = 0; i < 2; i++) {
        const b = g.u.uBore.value[i]
          .set(SIDES[i] * GEO.bore, 0, -4.4)
          .applyAxisAngle(X, this.pitch)
          .add(v2.fromArray(GEO.trunnion));
        const d = b.sub(v2.set(0, GEO.dome.y, 0)).normalize();
        b.copy(d).multiplyScalar(GEO.dome.r).add(v2);
      }
      if (this.sun) g.u.uSun.value.copy(this.sun).applyAxisAngle(Y, -this.yaw);
      const c = this.u.uSH.value[0];
      g.u.uLight.value = clamp((c.x + c.y + c.z) * 0.9, 0.35, 1.6);
      g.update(dt);
    }
    this.lit = (this.lit || 0) - dt;
    if (this.lit <= 0) {
      this.lit = 0.1;
      this.relight();
    }
  }
  /** How full the battery is, for the right-hand dial. */
  charge(k, dt) {
    this.needles[1].rotation.z = damp(this.needles[1].rotation.z, 2.356 - clamp(k) * 4.712, 7, dt);
  }
  /** While nobody is in the seat. */
  update(dt) {
    if (this.held) return;
    this.heat = Math.max(0, this.heat - dt * 0.12);
    this.venting = damp(this.venting, 0, 6, dt);
    this.step(dt);
  }
  dispose() {
    this.root.removeFromParent();
    this.glass?.dispose();
    if (this.arms) {
      this.arms.mesh.skeleton.dispose();
      this.arms.mesh.geometry.dispose();
    }
    for (const m of this.own) m.dispose();
    for (const t of this.tex) t.dispose();
    this.flaps.dispose();
    this.shells.dispose();
  }
}

// The ride in. The car never moves: the two cities do, and the light, and the straps, and at the end the Yoke itself comes
// up out of the dust and stops outside the door.
import * as THREE from 'three';
import { TRAM } from '../../gfx/decks/works.js';
import { clamp, damp, smooth } from '../../core/util.js';
import { F, TRAM_AT } from './map.js';

const [TX, , TZ] = TRAM_AT;
const FAR = -34; // how far up the line the Yoke waits before it comes in
const CRUISE = 0.0125; // of the whole way, each second
const IN = 13; // seconds from the last hoop to the doors

/**
 * Light of a lamp going by outside, thrown through the windows: patches that run over the floor, the seats and their backs. Laid
 * over what is there already (it makes it so many times brighter), so carpet stays carpet and leather stays leather.
 */
class Thrown {
  constructor(L) {
    const x = TRAM.w / 2 - 0.1;
    const [seat, l] = [x - 0.57, TRAM.len / 2 - 0.35];
    const p = [];
    const n = [];
    const quad = (a, b, c, d, m) => [a, b, c, a, c, d].forEach((v) => (p.push(...v), n.push(...m)));
    quad([-seat, 0.024, l], [seat, 0.024, l], [seat, 0.024, -l], [-seat, 0.024, -l], [0, 1, 0]);
    for (const e of [-1, 1])
      for (const [z0, z1] of e < 0
        ? [[-l + 0.4, l - 0.4]]
        : [
            [-l + 0.4, -0.95],
            [0.95, l - 0.4],
          ]) {
        // prettier-ignore
        quad([e * seat, 0.51, z0], [e * seat, 0.51, z1], [e * x, 0.51, z1], [e * x, 0.51, z0], [0, 1, 0]);
        quad([e * (x - 0.09), 0.5, z0], [e * (x - 0.09), 0.5, z1], [e * (x - 0.05), 0.92, z1], [e * (x - 0.05), 0.92, z0], [-e, 0, 0]);
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3));
    this.u = { uFrom: { value: new THREE.Vector3(4, 3, 0) }, uCol: { value: new THREE.Color() } };
    const m = new THREE.ShaderMaterial({
      name: 'thrown light',
      uniforms: this.u,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.CustomBlending,
      blendSrc: THREE.DstColorFactor,
      blendDst: THREE.OneFactor,
      blendSrcAlpha: THREE.ZeroFactor,
      blendDstAlpha: THREE.OneFactor,
      vertexShader: `
        varying vec3 vP; varying vec3 vN;
        void main() { vP = position; vN = normal; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `
        uniform vec3 uFrom; uniform vec3 uCol; varying vec3 vP; varying vec3 vN;
        void main() {
          vec3 d = uFrom - vP;
          float t = (sign(uFrom.x) * ${(x + 0.05).toFixed(3)} - vP.x) / d.x;
          vec3 q = vP + d * t; // where the light came through the side of the car
          float soft = 0.02 + 0.07 * length(q - vP);
          float y = smoothstep(${TRAM.sill.toFixed(2)}, ${TRAM.sill.toFixed(2)} + soft, q.y) * (1.0 - smoothstep(${TRAM.head.toFixed(2)} - soft, ${TRAM.head.toFixed(2)}, q.y));
          float w = ${((TRAM.len - 1.6) / 7).toFixed(4)};
          float k = abs(fract((q.z + ${(TRAM.len / 2 - 0.8).toFixed(2)}) / w) - 0.5) * w; // from the middle of the pane
          float z = 1.0 - smoothstep(w * 0.5 - 0.09 - soft, w * 0.5 - 0.05 + soft * 0.4, k);
          z *= 1.0 - smoothstep(${(TRAM.len / 2 - 1).toFixed(2)}, ${(TRAM.len / 2 - 0.7).toFixed(2)}, abs(q.z));
          float face = max(0.0, dot(normalize(d), vN));
          gl_FragColor = vec4(uCol * y * z * face / (1.0 + dot(d, d) * 0.035), 1.0);
        }`,
    });
    this.root = new THREE.Mesh(g, m);
    this.root.position.set(TX, F, TZ);
    this.root.frustumCulled = false;
    this.root.renderOrder = 3;
    L.add(this);
  }
  /** k: how strong. x, y, z: where the lamp is, from the middle of the car's floor. */
  put(x, y, z, k) {
    this.root.visible = k > 0.004;
    this.u.uFrom.value.set(x, y, z);
    this.u.uCol.value.setRGB(1.0 * k, 0.7 * k, 0.4 * k);
  }
  dispose() {
    this.root.geometry.dispose();
    this.root.material.dispose();
  }
}

export class Ride {
  constructor(L, W) {
    this.L = L;
    this.G = L.G;
    this.doors = W.tram.doors;
    this.straps = W.tram.straps;
    this.thrown = new Thrown(L);
    this.yoke = L.cells.get('yoke');
    this.people = []; // who is standing on the platform: they come in with it
    this.state = 'off';
    this.arrived();
    L.add(this);
  }
  /** Out over the Gap, doors shut. */
  start() {
    this.state = 'cruise';
    this.k = 0.03;
    this.v = 1;
    this.t = 0;
    this.pass = null;
    this.next = 0;
    this.lean = 0;
    this.doors.set(0);
    this._yoke(FAR, false);
    this.hum = this.G.audio?.loop?.('w1:tram', 'tram_run', { x: TX, y: F + 3, z: TZ }, { vol: 0.5, range: 40 });
  }
  /** Bring it in. Resolves when the car has stopped. */
  arrive() {
    if (this.state !== 'cruise') return Promise.resolve();
    this.state = 'in';
    this.t = 0;
    this.from = this.k;
    this.G.audio?.at?.('tram_bell', { x: TX, y: F + 2.4, z: TZ - 5 }, { vol: 0.8, range: 40 });
    return new Promise((ok) => (this.ok = ok));
  }
  /** At the platform, for good. */
  arrived() {
    this.state = 'off';
    this.k = 1;
    this.v = 0;
    this.pass = null;
    this.thrown.put(1, 3, 0, 0);
    this.straps.idle = 0.2;
    this.straps.lean = 0;
    this._yoke(0, false);
    this.L.backdrop?.travel(1);
    this.hum?.stop?.(0.4);
    this.hum = null;
  }
  _yoke(z, seen) {
    this.yoke.group.position.z = z;
    this.yoke.group.updateMatrixWorld(true);
    this.yoke.always = seen;
    for (const n of this.people) {
      const r = n.body.root;
      if (seen && r.parent !== this.yoke.group) this.yoke.group.add(r);
      r.visible = seen || z === 0;
    }
  }
  update(dt) {
    if (this.state === 'off' || dt <= 0) return;
    this.t += dt;
    const L = this.L;
    if (this.state === 'cruise') {
      // slower and slower the longer they dawdle, so that there is always some way left to come in over
      this.k += CRUISE * clamp((0.84 - this.k) / 0.2, 0.12, 1) * dt;
      this.v = 1;
    } else this._in(dt);
    L.backdrop?.travel(this.k);
    this._hoops(dt);
    this._bend(dt);
    this.hum?.set?.({ rate: 0.55 + 0.5 * this.v, vol: 0.18 + 0.4 * this.v });
  }
  /** The last of it: hold the speed, then brake, with the Yoke sliding up alongside. */
  _in() {
    const t = clamp(this.t / IN);
    const e = 1 - Math.pow(1 - t, 2.2);
    this.k = this.from + (1 - this.from) * e;
    this.v = Math.pow(1 - t, 1.2);
    const near = clamp((this.t - IN * 0.42) / (IN * 0.58));
    if (near > 0) this._yoke(FAR * Math.pow(1 - near, 2), true);
    if (near > 0.72 && !this.told) {
      this.told = true;
      this.G.audio?.at?.('tram_stop', { x: TX, y: F, z: TZ }, { vol: 0.9, range: 40 });
    }
    if (t < 1) return;
    this.told = false;
    this.straps.push(-0.7);
    if (!this.G.settings.reduce) this.G.player.punch?.x?.kick?.(-0.25);
    const ok = this.ok;
    this.arrived();
    this.yoke.always = true;
    ok?.();
  }
  /** Lit hoops go by every couple of seconds, and between them a lamp on a pylon, first one side and then the other. */
  _hoops(dt) {
    if (this.pass) this._sweep(dt);
    // the big ones out over the Gap rattle every window as they go by
    const far = this.L.backdrop?.hoops;
    if (far) for (const k of far) if (this.was < k && this.k >= k) this.G.audio?.play?.('tram_hoop', { vol: 0.7 });
    this.was = this.k;
    if (
      (this.next -= dt * (0.25 + this.v)) > 0 ||
      this.v < 0.12 ||
      (this.state === 'in' && this.yoke.group.position.z > FAR + 4 && this.t > IN * 0.7)
    )
      return;
    this.next = 2.3;
    this.side = -(this.side || 1);
    this.pass = { t: 0, x: this.side * 4.2 };
    this.straps.push(this.side * 0.35);
    this.G.audio?.play?.('tram_hoop', { vol: 0.35, pan: this.side * 0.2 });
    if (!this.G.settings.reduce) this.G.player.shake(0.07);
  }
  _sweep(dt) {
    const s = this.pass;
    s.t += dt * (0.35 + 0.65 * this.v) * 1.35;
    const z = -13 + s.t * 26;
    const k = smooth(clamp((13 - Math.abs(z)) / 7));
    if (s.t >= 1) {
      this.pass = null;
      return this.thrown.put(1, 3, 0, 0);
    }
    this.thrown.put(s.x, 3.3, z, 7 * k);
    if (!s.lamp || s.lamp.life <= 0) s.lamp = this.L.flash(TX + s.x, F + 2.1, TZ + z, 0xffcf90, 0, 11, 0.12);
    s.lamp.l.position.set(TX + s.x * 0.72, F + 1.9, TZ + z);
    s.lamp.power = 26 * k;
    s.lamp.life = s.lamp.max = 0.12;
  }
  /** A long curve to the left, then one to the right: the straps lean, and so do you. */
  _bend(dt) {
    const w = Math.sin(this.k * 21) * 0.09 * this.v;
    this.lean = damp(this.lean, w, 1.4, dt);
    this.straps.lean = this.lean * 1.5;
    this.straps.idle = 0.3 + this.v;
    if (!this.G.settings.reduce) this.G.player.roll.v += this.lean * 0.16 * 90 * dt;
  }
  dispose() {
    this.hum?.stop?.(0);
    this.yoke.group.position.z = 0;
    this.yoke.always = false;
  }
}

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

/** Light of a lamp going by outside, thrown through the windows onto the floor of the car: the glass is drawn a second time, pressed flat. */
class Thrown {
  constructor(L) {
    const [hw, hl] = [TRAM.w / 2 - 0.05, TRAM.len / 2];
    const p = [];
    const pane = (x, a, c) => p.push(x, TRAM.sill, a, x, TRAM.sill, c, x, TRAM.head, c, x, TRAM.sill, a, x, TRAM.head, c, x, TRAM.head, a);
    const post = 0.09;
    const n = 7;
    for (const x of [-hw, hw])
      for (let i = 0; i < n; i++) pane(x, -hl + 0.8 + ((hl * 2 - 1.6) * i) / n + post, -hl + 0.8 + ((hl * 2 - 1.6) * (i + 1)) / n - post);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    this.u = { uFrom: { value: new THREE.Vector3() }, uCol: { value: new THREE.Color() }, uBox: { value: new THREE.Vector2(hw - 0.09, hl - 0.12) }, uSide: { value: 1 } };
    const m = new THREE.ShaderMaterial({
      name: 'thrown light',
      uniforms: this.u,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      vertexShader: `
        uniform vec3 uFrom; uniform float uSide; varying vec2 vAt; varying float vK;
        void main() {
          // from the lamp, through this corner of the glass, to the floor
          vec3 p = position;
          float t = (uFrom.y - 0.022) / max(0.05, uFrom.y - p.y);
          vec3 q = uFrom + (p - uFrom) * t;
          vAt = q.xz;
          vK = step(0.0, p.x * uSide);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(q.x, 0.022, q.z, 1.0);
        }`,
      fragmentShader: `
        uniform vec3 uFrom; uniform vec3 uCol; uniform vec2 uBox; varying vec2 vAt; varying float vK;
        void main() {
          vec2 e = smoothstep(vec2(0.0), vec2(0.05), uBox - abs(vAt));
          float d = length(vAt - uFrom.xz);
          gl_FragColor = vec4(uCol * vK * e.x * e.y / (1.0 + d * d * 0.05), 1.0);
        }`,
    });
    this.root = new THREE.Mesh(g, m);
    this.root.position.set(TX, F, TZ);
    this.root.frustumCulled = false;
    this.root.renderOrder = 3;
    L.add(this);
  }
  /** k: how strong. x, z: where the lamp is, from the middle of the car. */
  put(x, y, z, k) {
    this.root.visible = k > 0.004;
    this.u.uFrom.value.set(x, y, z);
    this.u.uSide.value = Math.sign(x);
    this.u.uCol.value.setRGB(1.0 * k, 0.72 * k, 0.4 * k);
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
    if ((this.next -= dt * (0.25 + this.v)) > 0 || this.v < 0.12 || (this.state === 'in' && this.yoke.group.position.z > FAR + 4 && this.t > IN * 0.7)) return;
    this.next = 2.3;
    this.side = -(this.side || 1);
    this.pass = { t: 0, x: this.side * 4.2 };
    this.straps.push(this.side * 0.35);
    this.G.audio?.play?.('step_heavy', { vol: 0.16, rate: 0.7, pan: this.side * 0.2 });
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
    this.thrown.put(s.x, 3.6, z, 2.2 * k);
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

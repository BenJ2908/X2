// The strobe, put together and alive: drum, fork, column, key. It knows how to look; what is true is decided elsewhere.
//
//   const s = new Strobe(L, { at: [x, y, z], ry, plate: 'STRING 4', number: 4 });
//   s.speed[i]   how fast ring i (0 outermost … 3) runs, in slots a second; to the right is positive
//   s.lit[i], s.still[i], s.lamp   brightness of each ring, amber (0) to ivory (1), and the lamp behind all of them
//   s.shut[i]    how far shutter 0 (outer pair of rings) and 1 (inner pair) have closed, 0..1
//   s.flat, s.sharp   the two milk-glass globes, 0..1
//   s.face(p)    swivel to look at a point in the world
//   s.peg        what the key goes on (see grip.js)
import * as THREE from 'three';
import { gunMaterial } from '../../gfx/guns/rig.js';
import { clamp, damp, TAU } from '../../core/util.js';
import { EYE, LEAVES, PARK, PEG, R, bridge, column, drum, fork, globe, leaf, part, shade } from './shapes.js';
import { SLOTS, discMaterial, plate, printed, printFace } from './face.js';

const SWEEP = TAU - PARK;
const m4 = new THREE.Matrix4();
const v = new THREE.Vector3();
const GLASS_VERT = /* glsl */ `
varying vec3 vN, vV; void main() {
  vec4 mv = modelViewMatrix * vec4( position, 1.0 ); vN = normalMatrix * normal;
  vV = -mv.xyz; gl_Position = projectionMatrix * mv;
}`;
// two bent window reflections and a brighter rim: all that anyone notices about a clean glass
const GLASS_FRAG = /* glsl */ `
uniform vec3 uRoom; varying vec3 vN, vV;
void main() {
  vec3 n = normalize( vN ), v = normalize( vV ), h = reflect( -v, n );
  vec2 q = h.xy / ( 1.0 + max( h.z, 0.0 ) );
  float a = smoothstep( .16, .19, q.y ) * smoothstep( .34, .30, q.y ) * smoothstep( -.42, -.38, q.x ) * smoothstep( .06, .02, q.x );
  float b = smoothstep( .37, .385, q.y ) * smoothstep( .43, .415, q.y ) * smoothstep( -.38, -.34, q.x ) * smoothstep( .0, -.04, q.x );
  float f = pow( 1.0 - clamp( dot( n, v ), 0.0, 1.0 ), 4.0 );
  gl_FragColor = vec4( uRoom * ( ( a + b * .6 ) * .20 + f * .5 + .006 ), 1.0 );
}`;

export class Strobe {
  /** o: { at, ry, plate, number, x, z (where the drum stands from the mark: 0.2, -0.42), y, step (0.13), scale, column (true) } */
  constructor(L, o) {
    this.L = L;
    this.G = L.G;
    this.o = o;
    const { mats } = L.G.engine;
    this.speed = [0, 0, 0, 0];
    this.turn = [0.1, 0.35, 0.6, 0.85];
    this.lit = [1, 1, 1, 1];
    this.still = [0, 0, 0, 0];
    this.shut = [0, 0];
    this.shown = [-1, -1];
    this.lamp = 0.4;
    this.glow = 1;
    this.flat = this.sharp = 0;
    this.tick = 1 / 60; // how long a frame lasts here, smoothed
    this.geo = [];

    this.u = mats.actorUniforms();
    this.room = new THREE.Color(0.5, 0.5, 0.5);
    this.mat = gunMaterial(mats, this.u);
    this.mats = [this.mat];

    this.root = new THREE.Group();
    this.root.position.fromArray(o.at);
    this.root.rotation.y = o.ry || 0;
    this.root.name = 'strobe';
    this._build(mats);
    L.scene.add(this.root);
    this.root.updateMatrixWorld(true);
    this.relight(true);
    this.face(this.point(this.x - 0.42, EYE + 0.24, this.z + 1.15));
    this.idle();
    this.update(0);
  }
  _mesh(geometry, material, parent) {
    const m = new THREE.Mesh(geometry, material);
    parent.add(m);
    return m;
  }
  _build(mats) {
    const { o, root, mat } = this;
    const s = o.scale || 1;
    const x = (this.x = o.x ?? 0.2);
    const z = (this.z = o.z ?? -0.42);
    const step = Math.round((o.step ?? 0.13) * 100) / 100;
    // swivels on the column
    this.swing = new THREE.Group();
    this.swing.position.set(x, o.y ?? EYE, z);
    this.swing.scale.setScalar(s);
    root.add(this.swing);
    if (o.column !== false) this._mesh(part(`column ${step}`, (b) => column(b, step), 0.014), mat, root).position.set(x, 0, z - 0.034);
    this._mesh(part('fork', fork, 0.01), mat, this.swing);
    // tips back on the trunnions
    this.tip = new THREE.Group();
    this.tip.position.z = -0.034;
    this.swing.add(this.tip);
    const head = new THREE.Group();
    head.position.z = 0.034;
    this.tip.add(head);
    this.head = head;
    this._mesh(part('drum', drum, 0.007), mat, head);
    this._mesh(part('bridge', bridge, 0.003), mat, head);
    // what is printed
    this.art = printFace(o.plate || '', o.number);
    this.paper = mats.actor(this.u, { weave: false });
    this.paper.map = this.art;
    this.mats.push(this.paper);
    this._mesh(part('printed', (b) => {
      printed(b);
      b.at({ y: 0.2705, z: 0.0005 }, () => plate(b));
    }, 0), this.paper, head); // prettier-ignore
    // the disc
    this.disc = discMaterial(mats, this.room);
    this.mats.push(this.disc);
    const circle = new THREE.CircleGeometry(R.disc, 72);
    this.geo.push(circle);
    this._mesh(circle, this.disc, head);
    // two shutters
    this.leaves = LEAVES.map((l, i) => {
      const im = new THREE.InstancedMesh(part(`leaf ${i}`, (b) => leaf(b, i), 0), mat, l.n);
      im.frustumCulled = false;
      head.add(im);
      return im;
    });
    // glass over it all
    const dome = new THREE.SphereGeometry(0.62, 40, 8, 0, TAU, 0, Math.asin(0.201 / 0.62));
    dome.rotateX(Math.PI / 2);
    dome.translate(0, 0, 0.0245 - 0.62 * Math.cos(Math.asin(0.201 / 0.62)));
    this.geo.push(dome);
    this.glass = new THREE.ShaderMaterial({ name: 'strobe glass', vertexShader: GLASS_VERT, fragmentShader: GLASS_FRAG, uniforms: { uRoom: { value: this.room } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }); // prettier-ignore
    this.mats.push(this.glass);
    this._mesh(dome, this.glass, head).renderOrder = 3;
    // the lamps on the ends of the tines
    this.globes = [-1, 1].map((sd) => {
      const u = { ...this.u, uGlow: { value: 0.2 } };
      const m = mats.actor(u, { weave: false });
      this.mats.push(m);
      this._mesh(part('globe', globe, 0), m, this.swing).position.set(sd * R.fork, 0.2355, -0.034);
      return u.uGlow;
    });
    this.peg = new THREE.Group();
    this.peg.position.set(0, PEG.y, 0.028);
    this.peg.rotation.x = -PEG.pitch;
    this.swing.add(this.peg);
  }

  /** A point in the stand's own frame, in the world. */
  point(x, y, z, out = new THREE.Vector3()) {
    return out.set(x, y, z).applyMatrix4(this.root.matrixWorld);
  }
  /** Swivel and tip to look at a point in the world. */
  face(p) {
    this.root.worldToLocal(v.copy(p)).sub(this.swing.position);
    this.swing.rotation.y = Math.atan2(v.x, v.z);
    this.tip.rotation.x = -Math.atan2(v.y, Math.hypot(v.x, v.z));
    this.root.updateMatrixWorld(true);
  }
  /** Another string: another plate. */
  print(plate, number) {
    printFace(plate, number, this.art);
  }
  /** Nobody at it: over a second or so the lamp goes down and everything stops. good: this string is true, so both globes stay lit. */
  idle(good = false) {
    this.speed.fill(0);
    this.alone = { lamp: good ? 0.75 : 0.4, globe: good ? 0.42 : 0 };
  }
  /** Somebody is: from here on they say what it shows. */
  wake() {
    this.alone = null;
  }
  _settle(dt) {
    const { lamp, globe } = this.alone;
    this.lamp = damp(this.lamp, lamp, 2.2, dt);
    this.flat = damp(this.flat, globe, 2.2, dt);
    this.sharp = damp(this.sharp, globe, 2.2, dt);
    for (let i = 0; i < 4; i++) {
      this.lit[i] = damp(this.lit[i], 1, 3, dt);
      this.still[i] = damp(this.still[i], 0, 1.5, dt);
    }
    for (const i of [0, 1]) if (this.shut[i]) this.shut[i] = this.shut[i] < 0.004 ? 0 : damp(this.shut[i], 0, 6, dt);
  }
  /** Middle of the drum, in the world. */
  get center() {
    return this.head.getWorldPosition(new THREE.Vector3());
  }
  /** Take the light of the room. */
  relight(first) {
    const { L } = this;
    this.point(this.swing.position.x - 0.1, this.swing.position.y, 0.35, v);
    L.light?.(this.u, v.x, v.y, v.z);
    // in a bright hall the lamp has to shine against more
    const { x, y, z } = this.u.uSH.value[0];
    this.glow = 1 + clamp((Math.max(x, y, z) - 0.35) * 1.1, 0, 0.9);
    shade(this.u, 0.42);
    if (first) {
      const env = L.cellAt?.(v.x, v.y, v.z)?.env;
      if (env) for (const m of this.mats) if (m.envMap !== undefined) m.envMap = env;
    }
    const s = this.u.uSH.value[0];
    // the disc sits deep in its drum: however bright the room, the lamp behind it wins
    const k = 1.1 * Math.min(1, 0.26 / Math.max(s.x, s.y, s.z, 1e-3));
    this.room.setRGB(s.x * k + 0.05, s.y * k + 0.05, s.z * k + 0.05);
    this.wait = 0.2;
  }

  update(dt) {
    if ((this.wait -= dt) <= 0) this.relight();
    if (this.alone) this._settle(dt);
    if (dt > 0) this.tick = damp(this.tick, clamp(dt, 1 / 144, 1 / 15), 3, dt);
    const d = this.disc.uniforms;
    const top = 0.36 / this.tick; // faster than this and the eye would see it run backwards
    for (let i = 0; i < 4; i++) {
      const sp = clamp(this.speed[i], -top, top);
      this.turn[i] = (this.turn[i] + sp * dt) % SLOTS[i];
      d.uTurn.value.setComponent(i, this.turn[i]);
      d.uSmear.value.setComponent(i, clamp(Math.abs(sp) * 0.021, 0.02, 0.86));
      d.uRing.value.setComponent(i, this.lit[i]);
      d.uTrue.value.setComponent(i, this.still[i]);
    }
    d.uLamp.value = this.lamp * this.glow;
    this.globes[0].value = 0.08 + this.flat * 2.4 * this.glow;
    this.globes[1].value = 0.08 + this.sharp * 2.4 * this.glow;
    for (const i of [0, 1]) if (this.shut[i] !== this.shown[i]) this._leaves(i);
  }
  /** Fan the leaves out from under the bridge, clockwise. */
  _leaves(i) {
    const { n } = LEAVES[i];
    const im = this.leaves[i];
    const step = (TAU - PARK * 2) / n;
    const lead = clamp(this.shut[i]) * SWEEP;
    for (let k = 0; k < n; k++) {
      const a = Math.min(lead, PARK + step * (k + 0.5));
      m4.makeRotationZ(-a);
      m4.elements[14] = 0.0032 + (n - k) * 0.00034;
      im.setMatrixAt(k, m4);
    }
    im.instanceMatrix.needsUpdate = true;
    im.visible = this.shut[i] > 0;
    this.shown[i] = this.shut[i];
  }
  /** How many leaves of a shutter are out, for the sound of them. */
  out(i) {
    return Math.floor(clamp(this.shut[i]) * LEAVES[i].n + 1e-6);
  }

  dispose() {
    this.root.removeFromParent();
    const all = this.L.strobes;
    const i = all?.indexOf(this) ?? -1;
    if (i >= 0) all.splice(i, 1);
    for (const m of this.mats) m.dispose();
    for (const g of this.geo) g.dispose();
    for (const l of this.leaves) l.dispose();
    this.art.dispose();
  }
}
export { EYE, PEG, R };

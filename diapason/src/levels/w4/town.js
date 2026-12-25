// What is on the dark side of the moon: two streets, a lake with a pier, lamps down both sides of the water, and a tram.
// Every light is one soft point. It hangs a long way off in front of the real moon (gfx/backdrop), and it is only there
// for somebody who has the glass on it: with the naked eye it would be a smudge, and everybody would have noticed.
import * as THREE from 'three';
import { clamp, makeRng } from '../../core/util.js';

const AWAY = 180; // metres: past everything on the hull, short of the far plane
const SIZE = 0.0305; // half its width, in radians; the moon is 0.042
const AT = [0.0025, -0.0045]; // where on the moon, right and up of its middle

const DISC = 0.0388; // and as much of it as the night covers

const line = (...p) => new THREE.CatmullRomCurve3(p.map(([x, y]) => new THREE.Vector3(x, y, 0)));
const FRONT = line([-1.05, 0.2], [-0.62, 0.3], [-0.2, 0.27], [0.22, 0.34], [0.62, 0.45], [1.05, 0.42]); // where the tram goes
const HILL = line([0.44, 1.02], [0.34, 0.72], [0.2, 0.52], [0.12, 0.31], [0.07, 0.14]); // down to the pier
const PIER = line([0.07, 0.14], [0.045, 0.02], [0.02, -0.12]);
const STOP = 0.56; // along FRONT: the corner where the hill comes down
const LAKE = { x: 0.02, y: -0.16, a: 0.82, b: 0.27, tilt: 0.1 };
const WINDOW = [0.318, 0.56];

const LAMP = [1, 0.68, 0.32];
const SHORE = [1, 0.8, 0.5];
const PANE = [1, 0.62, 0.27];
const v = new THREE.Vector3();
const w = new THREE.Vector3();

const shore = (a, k = 1) => {
  const [x, y] = [Math.cos(a) * LAKE.a * k, Math.sin(a) * LAKE.b * k];
  const [c, s] = [Math.cos(LAKE.tilt), Math.sin(LAKE.tilt)];
  return [LAKE.x + x * c - y * s, LAKE.y + x * s + y * c];
};
const inLake = (x, y, k = 1) => {
  const [c, s] = [Math.cos(LAKE.tilt), Math.sin(LAKE.tilt)];
  const [dx, dy] = [x - LAKE.x, y - LAKE.y];
  return ((dx * c + dy * s) / (LAKE.a * k)) ** 2 + ((dy * c - dx * s) / (LAKE.b * k)) ** 2 < 1;
};

/** Everything that stays where it is: [x, y, size, colour, brightness, when it comes up out of the dark (0..1)]. */
function lights() {
  const rng = makeRng('tacet by night');
  const out = [];
  const add = (x, y, size, c, a, t) => out.push([x, y, size, c, a, t]);
  // streets: a lamp on either pavement, never quite opposite each other
  for (const [curve, n, wide, t0] of [
    [FRONT, 44, 0.017, 0.1],
    [HILL, 21, 0.015, 0.16],
  ]) {
    // the road itself, with the light of all of them on it
    for (let i = 0; i <= n; i++) {
      curve.getPoint(i / n, v);
      add(v.x, v.y, 0.05, LAMP, 0.055, t0 + 0.25 * Math.abs(i / n - 0.5) + 0.08);
    }
    for (let i = 0; i <= n; i++)
      for (const side of [-1, 1]) {
        const t = clamp((i + (side > 0 ? 0.5 : 0)) / n);
        curve.getPoint(t, v);
        curve.getTangent(t, w);
        if (rng() < 0.04) continue; // one or two want a new wick
        add(v.x - w.y * wide * side, v.y + w.x * wide * side, 0.0125, LAMP, 1.5 + rng() * 0.6, t0 + 0.25 * Math.abs(t - 0.5) + rng() * 0.12);
      }
  }
  // both sides of the water, and what the water does with them
  for (let i = 0; i < 58; i++) {
    const a = (i / 58) * Math.PI * 2;
    const [x, y] = shore(a, 1.03);
    if (Math.abs(x - 0.07) < 0.03 && y > -0.1) continue;
    const t = 0.34 + rng() * 0.2;
    add(x, y, 0.0105, SHORE, 1 + rng() * 0.35, t);
    if (Math.sin(a) > 0.15)
      for (const k of [1, 2, 3, 4])
        if (inLake(x, y - 0.026 * k, 0.99)) add(x + (rng() - 0.5) * 0.004, y - 0.026 * k, 0.013, SHORE, 0.17 / k ** 0.7, t + 0.08);
  }
  // the pier. Wicks will only ask
  for (let i = 1; i <= 8; i++) {
    PIER.getPoint(i / 8, v);
    add(v.x, v.y, i === 8 ? 0.012 : 0.008, i === 8 ? [0.55, 1, 0.78] : SHORE, i === 8 ? 1.1 : 0.7, 0.42 + i * 0.02);
    if (i > 2) add(v.x + 0.004, v.y - 0.03, 0.012, i === 8 ? [0.55, 1, 0.78] : SHORE, 0.16, 0.5);
  }
  // houses: a few panes in a row or two, set square to the street they are in
  const house = (x, y, tx, ty) => {
    const wide = 1 + Math.floor(rng() * 3);
    const high = 1 + Math.floor(rng() * 2.4);
    for (let i = 0; i < wide; i++)
      for (let j = 0; j < high; j++) {
        const [px, py] = [x + (i * tx - j * ty * 0.3) * 0.015, y + i * ty * 0.015 + j * 0.0135];
        if (rng() < 0.42 || inLake(px, py, 1.08) || Math.hypot(px - WINDOW[0], py - WINDOW[1]) < 0.062) continue;
        add(px, py, 0.0062, PANE, 0.6 + rng() * 0.7, 0.45 + rng() * 0.4);
      }
  };
  for (let i = 0; i < 150; i++) {
    const curve = rng() < 0.62 ? FRONT : HILL;
    const t = rng();
    curve.getPoint(t, v);
    curve.getTangent(t, w);
    const d = (rng() < 0.6 ? 1 : -1) * (0.045 + 0.24 * rng() ** 1.7);
    house(v.x - w.y * d, v.y + w.x * d, w.x, w.y);
  }
  for (let i = 0; i < 26; i++) {
    const [x, y] = shore(Math.PI * (1.08 + 0.84 * rng()), 1.16 + rng() * 0.35);
    house(x, y, 1, 0.1);
  }
  return out;
}

const VERT = /* glsl */ `
attribute vec3 tint; attribute vec3 info; uniform float uK, uPx, uTime; varying vec3 vC;
void main() {
  gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
  float on = smoothstep( info.y, info.y + .2, uK ), px = info.x * uPx, s = max( px, 1.5 );
  float air = .86 + .14 * sin( uTime * ( 1.5 + info.z * 4.0 ) + info.z * 60.0 );
  vC = tint * on * air * min( 1.0, px * px / ( s * s ) + .35 ) * 1.7;
  gl_PointSize = s * 3.2;
}`;
const FRAG = /* glsl */ `
varying vec3 vC;
// prettier-ignore
void main() { vec2 q = gl_PointCoord * 2.0 - 1.0; float d = dot( q,
  q ); if ( d > 1.0 ) discard; gl_FragColor = vec4( vC * ( exp( - d * 9.0 ) + .10 * exp( - d * 2.5 ) - .008 ), 1.0 ); }`;

/** The night round it: the grey goes out of the moon as your eye gets used to the dark, and what is left is the lamps. */
const DARK = /* glsl */ `
uniform float uK; varying vec2 vQ;
void main() { float r = length( vQ ); gl_FragColor = vec4( .012, .012, .020, .80 * smoothstep( 0.0, .7, uK ) * smoothstep( 1.0, .72, r ) ); }`;

/** What moves: the tram (its lamp and five windows), somebody with a lantern, and one window. */
const TRAM = 6;
const LANTERN = TRAM;
const PANE_OFF = TRAM + 1;

export class Town {
  /** dir: which way the moon is. */
  constructor(L, dir) {
    this.L = L;
    this.dir = dir;
    this.tram = { t: 0.2, v: 0, want: 0 };
    this.walk = { t: 0, on: false, a: 0 };
    this.pane = 1;
    const all = lights();
    for (let i = 0; i < TRAM; i++) all.push([0, 0, i ? 0.0075 : 0.011, i ? [1, 0.9, 0.66] : [1, 0.97, 0.88], i ? 1.25 : 2.1, 0.3]);
    all.push([0, 0, 0.0075, [1, 0.8, 0.45], 0, 0]);
    all.push([...WINDOW, 0.0085, [1, 0.7, 0.36], 1.5, 0.5]);
    this.first = all.length - PANE_OFF - 1;
    this.u = { uK: { value: 0 }, uPx: { value: 1 }, uTime: { value: 0 } };
    this.root = this._points(all);
    this.root.visible = false;
    this.root.add(this._night());
    L.add(this);
  }
  _points(all) {
    const g = new THREE.BufferGeometry();
    const n = all.length;
    const pos = new Float32Array(n * 3);
    const tint = new Float32Array(n * 3);
    const info = new Float32Array(n * 3);
    all.forEach(([x, y, size, c, a, t], i) => {
      pos.set([x, y, 0], i * 3);
      tint.set([c[0] * a, c[1] * a, c[2] * a], i * 3);
      info.set([size, Math.min(0.78, t), (i * 0.618) % 1], i * 3);
    });
    this.pos = new THREE.BufferAttribute(pos, 3);
    this.tint = new THREE.BufferAttribute(tint, 3);
    g.setAttribute('position', this.pos);
    g.setAttribute('tint', this.tint);
    g.setAttribute('info', new THREE.BufferAttribute(info, 3));
    const m = new THREE.ShaderMaterial({
      name: 'town',
      uniforms: this.u,
      vertexShader: VERT,
      fragmentShader: FRAG,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      transparent: true,
    });
    const p = new THREE.Points(g, m);
    p.frustumCulled = false;
    p.scale.setScalar(AWAY * SIZE);
    const { engine } = this.L.G;
    const size = new THREE.Vector2();
    // hangs in front of whatever camera is drawing, so that walking about never moves it against the moon
    p.onBeforeRender = (r, scene, cam) => {
      const rt = r.getRenderTarget();
      const h = rt ? rt.height : r.getDrawingBufferSize(size).y;
      this.u.uPx.value = ((SIZE * h) / 2) * cam.projectionMatrix.elements[5];
    };
    this.cam = engine.camera;
    return p;
  }
  _night() {
    const m = new THREE.Mesh(
      new THREE.CircleGeometry(DISC / SIZE, 48),
      new THREE.ShaderMaterial({
        name: 'town-night',
        uniforms: this.u,
        vertexShader:
          'varying vec2 vQ; void main() { vQ = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }',
        fragmentShader: DARK,
        transparent: true,
        depthWrite: false,
      }),
    );
    m.position.set(-AT[0] / SIZE, -AT[1] / SIZE, 0); // round the moon, not round the town
    m.frustumCulled = false;
    m.renderOrder = -2;
    return (this.night = m);
  }
  /** 0 a dark moon, 1 all of it. */
  set(k) {
    this.u.uK.value = k;
    this.root.visible = k > 0.01;
  }
  update(dt) {
    if (!this.root.visible) return;
    this.u.uTime.value += dt;
    const c = this.cam;
    const { root, dir } = this;
    // right and up as they are for somebody standing on the hull
    const right = v.crossVectors(dir, w.set(0, 1, 0)).normalize();
    const up = w.crossVectors(right, dir);
    root.position
      .copy(c.position)
      .addScaledVector(dir, AWAY)
      .addScaledVector(right, AT[0] * AWAY)
      .addScaledVector(up, AT[1] * AWAY);
    root.lookAt(c.position);
    this._tram(dt);
    this._lantern(dt);
    this.tint.needsUpdate = this.pos.needsUpdate = true;
  }
  _put(i, x, y) {
    this.pos.setXYZ(this.first + i, x, y, 0);
  }
  _shine(i, c, a) {
    this.tint.setXYZ(this.first + i, c[0] * a, c[1] * a, c[2] * a);
  }
  /** want: 1 to drive on, 0 to pull up at the stop. */
  _tram(dt) {
    const m = this.tram;
    const left = STOP - m.t;
    // it never overshoots its stop; it comes into it like somebody who has done it every night for years
    const most = m.want ? 0.036 : left > 0 ? Math.min(0.036, 0.004 + left * 0.75) : 0;
    m.v += clamp(most - m.v, -0.03 * dt, 0.014 * dt);
    if (!m.want && left < 0.0015) m.v = 0;
    m.t = Math.min(0.995, m.t + m.v * dt);
    for (let i = 0; i < TRAM; i++) {
      FRONT.getPoint(clamp(m.t - i * 0.0058 - (i ? 0.002 : 0)), v);
      this._put(i, v.x, v.y);
    }
  }
  /** Somebody coming up from the pier with a lantern, not wanting to be the one who kept it waiting. */
  _lantern(dt) {
    const q = this.walk;
    if (q.on) q.t = Math.min(1, q.t + dt / 6.5);
    q.a += ((q.on && q.t < 1 ? 0.9 : 0) - q.a) * Math.min(1, dt * 4);
    if (q.t < 0.42) PIER.getPoint(1 - q.t / 0.42, v);
    else HILL.getPoint(1 - ((q.t - 0.42) / 0.58) * 0.24, v);
    this._put(LANTERN, v.x + 0.006, v.y);
    this._shine(LANTERN, [1, 0.8, 0.45], q.a);
    this._shine(PANE_OFF, [1, 0.7, 0.36], 1.5 * this.pane);
  }
  /** As it was before anybody looked. */
  reset() {
    Object.assign(this.tram, { t: 0.2, v: 0, want: 0 });
    Object.assign(this.walk, { t: 0, on: false, a: 0 });
    this.pane = 1;
  }
  dispose() {
    for (const m of [this.root, this.night]) {
      m.geometry.dispose();
      m.material.dispose();
    }
  }
}

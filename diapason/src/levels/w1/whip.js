// String Nine, when it lets go. Fifty-six metres of cable hung from the roof, thrown about by its loose end.
//
// The end follows a path (PATH, below); the rest is a chain of links that is dragged after it, with weight, and too stiff to
// fold. A tube of real strands is bent along the chain in the vertex shader. It keeps its own time, so that the hall can go
// into slow motion round it.
import * as THREE from 'three';
import { ModelBuilder } from '../../gfx/builder.js';
import { RECIPES } from '../../gfx/texgen.js';
import { rope } from '../../gfx/decks/works/common.js';
import { clamp, lerp, smooth } from '../../core/util.js';
import { H, PITS, stringAt } from './map.js';

const [, NX, NZ, NR] = stringAt(9);
const N = 57; // points on the chain
const LINK = 1; // metres between them
const LAST = N - 1;
const STEP = 1 / 120;
const THIN = 0.36; // how thick the loose end is, against the rest
const HEAD = { x: 0, y: 2.0, z: -33.85 }; // the boring head's nose

/** Where the loose end is, by seconds after the blow: [t, x, y, z]. Up over your head, the length of the hall, and back by the other side. */
const PATH = [
  [0, NX, 1.2, NZ],
  [0.1, NX + 0.35, 1.9, NZ + 0.5],
  [0.42, 5.6, 7.2, -11.5],
  [0.85, 3.4, 12.6, -1],
  [1.35, -2.4, 12, 13.5],
  [1.8, -4.6, 8.2, 25.5],
  [2.02, -1.4, 6.2, 29.4],
  [2.35, 4.6, 8.6, 26.5],
  [2.85, 9.6, 12.8, 13],
  [3.3, 12.2, 13.8, -4],
  [3.7, 13.6, 12.4, -18],
  [3.98, 12.6, 11.1, -26.6],
  [4.3, 3.6, 10.9, -28.9],
  [4.55, -4.2, 10.8, -29],
  [4.8, -10.4, 9.8, -29.6],
  [5.05, -10.6, 7, -31.6],
  [5.3, -6.4, 4.7, -33.2],
];
const CATCH = 5.3; // it meets the head
const WOUND = 6.25; // once and a half round
export const TIGHT = 6.8; // and closed
const START = 2.5; // angle at which it first touches (0: right, counted over the top toward the left)
const TURNS = 1.55;

const VERT = /* glsl */ `
uniform vec3 uP[${N}]; uniform vec3 uN[${N}]; uniform float uLen;
void along_( float y, out vec3 p, out vec3 t, out vec3 n ) {
  float q = clamp( y / ${LINK.toFixed(1)}, 0.0, ${(LAST - 0.001).toFixed(3)} );
  int i = int( q ); float f = q - float( i );
  int j = min( i + 1, ${LAST} );
  vec3 b = uP[ i ], c = uP[ j ];
  vec3 a = i > 0 ? uP[ i - 1 ] : b + b - c, d = i < ${LAST - 1} ? uP[ i + 2 ] : c + c - b;
  vec3 k1 = c - a, k2 = 2.0 * a - 5.0 * b + 4.0 * c - d, k3 = 3.0 * b - a - 3.0 * c + d;
  p = b + .5 * f * ( k1 + f * ( k2 + f * k3 ) );
  t = normalize( k1 + f * ( 2.0 * k2 + 3.0 * f * k3 ) + vec3( 0.0, 1e-5, 0.0 ) );
  n = mix( uN[ i ], uN[ j ], f ); n = normalize( n - t * dot( n, t ) );
}`;
const BEGIN = /* glsl */ `
vec3 wp_, wt_, wn_; along_( position.y, wp_, wt_, wn_ ); vec3 wb_ = cross( wn_, wt_ );
vec3 objectNormal = normalize( wn_ * normal.x + wt_ * normal.y + wb_ * normal.z );`;
// thinner toward the end, where the outer strands have gone already, and the last of it splayed like a broom
const PLACE = /* glsl */ `
{ float e_ = uLen - position.y;
  float k_ = mix( ${THIN.toFixed(2)}, 1.0, smoothstep( 1.0, 21.0, e_ ) );
  float fan_ = 1.0 - smoothstep( 0.0, 2.6, e_ );
  k_ *= 1.0 + fan_ * fan_ * 1.9;
  transformed = wp_ + ( wn_ * position.x + wb_ * position.z ) * k_; }`;

export class Whip {
  constructor(L) {
    this.L = L;
    this.G = L.G;
    this.p = Array.from({ length: N }, () => new THREE.Vector3());
    this.q = Array.from({ length: N }, () => new THREE.Vector3());
    this.n = Array.from({ length: N }, () => new THREE.Vector3(1, 0, 0));
    this.tip = this.p[LAST];
    this.t = -1;
    this.left = 0;
    this.pull = 0;
    this.rc = 1.95;
    this._build();
    this._straight();
    this.warm = 3; // drawn for a moment inside the real string, so that its shader is ready when it is wanted
    L.add(this);
  }
  _build() {
    const { mats } = this.G.engine;
    const b = new ModelBuilder({ tileOf: () => RECIPES.strand?.tile || 0.5 });
    rope(b, [0, 0, 0], [0, LAST * LINK, 0], { r: NR, strands: 9, pitch: NR * 14, seg: 0.46, mark: 'oxide' });
    const g = b.geometry();
    this.sh = mats.actorUniforms();
    const m = mats.actor(this.sh, { weave: false });
    const tex = mats.gen.get('strand');
    m.map = tex.map;
    m.normalMap = tex.normalMap;
    this.u = { uP: { value: this.p }, uN: { value: this.n }, uLen: { value: LAST * LINK } };
    const was = m.onBeforeCompile;
    const key = m.customProgramCacheKey();
    m.onBeforeCompile = (s, r) => {
      was.call(m, s, r);
      Object.assign(s.uniforms, this.u);
      s.vertexShader = s.vertexShader
        .replace('#include <common>', `#include <common>\n${VERT}`)
        .replace('#include <beginnormal_vertex>', BEGIN)
        .replace('vOP = position;', `vOP = position;\n${PLACE}`);
    };
    m.customProgramCacheKey = () => `whip|${key}`;
    this.root = new THREE.Mesh(g, m);
    this.root.name = 'string nine, loose';
    this.root.frustumCulled = false;
  }
  _straight() {
    this.p.forEach((p, i) => {
      p.set(NX, 1.2 + (LAST - i) * LINK, NZ);
      this.q[i].copy(p);
      this.n[i].set(1, 0, 0);
    });
  }
  /** It parts. on(what, whip): 'crack' at the far end of the hall, 'gantry' as it reaches it, 'caught', 'tight'. */
  go(on = () => {}) {
    this._straight();
    this.on = on;
    this.t = 0;
    this.left = 0;
    this.told = new Set();
    this.root.visible = true;
  }
  /** Out through the hole after whatever it has hold of. z: how far that has gone. */
  haul(z) {
    this.pull = z;
  }
  get gone() {
    return this.p[0].z < -39;
  }
  away() {
    this.t = -1;
    this.root.visible = false;
  }

  _tell(what, at) {
    if (this.t < at || this.told.has(what)) return;
    this.told.add(what);
    this.on(what, this);
  }
  update(dt) {
    if (this.warm > 0 && --this.warm === 0 && this.t < 0) this.root.visible = false;
    if (this.t < 0 || dt <= 0) return;
    // its own time: the rest of the hall may be going slower
    this.left = Math.min(0.06, this.left + dt / Math.max(0.05, this.G.speed));
    while (this.left >= STEP) {
      this.left -= STEP;
      this.t += STEP;
      this._step();
    }
    this.each?.(this.t, dt / Math.max(0.05, this.G.speed));
    this._frames();
    this.L.light(this.sh, 2, 7, clamp(this.tip.z, -30, 20));
    for (const [w, at] of [['crack', 2.02], ['over', 2.9], ['gantry', 4.0], ['caught', CATCH], ['tight', TIGHT]]) this._tell(w, at); // prettier-ignore
  }
  /** Where link i should be if the path or the head has hold of it; false if it is only being dragged along. */
  _held(i, out) {
    const { t } = this;
    if (t < CATCH) {
      if (i !== LAST) return false;
      at(PATH, t, out);
      return true;
    }
    // wound on: the end runs round the head, and every link after it lies where the end has been
    const wind = smooth(clamp((t - CATCH) / (WOUND - CATCH)) * 0.5 + 0.5) * 2 - 1;
    const rc = this.rc;
    const a = START - (TURNS * 2 * Math.PI * wind - ((LAST - i) * LINK) / rc);
    if (a > START) return false;
    const round = (START - a) / (Math.PI * 2);
    out.set(HEAD.x + Math.cos(a) * rc, HEAD.y + Math.sin(a) * rc, HEAD.z - 0.42 * round + 0.3 - this.pull);
    return true;
  }
  _step() {
    const { p, q, t } = this;
    this.rc = lerp(2.05, 1.36, smooth(clamp((t - WOUND) / (TIGHT - WOUND))));
    // while time runs slow, so does falling
    const g = -9.8 * STEP * STEP * lerp(0.07, 1, smooth(clamp((t - CATCH) / 1.2)));
    const drag = t > TIGHT ? 0.995 : 0.9975;
    for (let i = 0; i < N; i++) {
      const [a, b] = [p[i], q[i]];
      if (this._held(i, _w)) {
        b.copy(a);
        a.copy(_w);
        continue;
      }
      const [vx, vy, vz] = [(a.x - b.x) * drag, (a.y - b.y) * drag, (a.z - b.z) * drag];
      b.copy(a);
      a.set(a.x + vx, a.y + vy + g, a.z + vz);
    }
    for (let k = 0; k < 14; k++) this._solve(k);
  }
  _solve(k) {
    const { p, t } = this;
    const free = (i) => !this.hold[i];
    if (!k) this.hold = p.map((_, i) => this._held(i, _w));
    for (let i = LAST; i > 0; i--) this._link(i, i - 1, LINK, 0, free);
    for (let i = LAST; i > 1; i--) this._link(i, i - 2, LINK * (LAST - i < 12 ? 1.7 : 1.9), 1, free);
    for (let i = 0; i < N; i++) {
      const a = p[i];
      if (!free(i)) continue;
      this._walls(a, i);
      if (t > CATCH) this._mouth(a);
    }
  }
  /** What is still above the roof can only come down through the collar, and the top of it is made fast there until it is hauled out. */
  _walls(a, i) {
    const loose = this.pull > 1;
    if (!loose && (i === 0 || a.y > H - 0.3)) {
      a.x = NX;
      a.z = NZ;
      if (i === 0) a.y = Math.max(a.y, H);
      return;
    }
    a.x = clamp(a.x, -14.5, 14.5);
    a.z = Math.min(a.z, 34.4);
    if (a.z < -34.3 && Math.hypot(a.x - HEAD.x, a.y - HEAD.y) > 2.1) a.z = -34.3;
    const pit = [PITS.south, PITS.north].some((b) => a.x > b[0] && a.x < b[2] && a.z > b[1] && a.z < b[3]);
    a.y = Math.max(a.y, pit ? -7 : 0.45);
    const P = this.G.player;
    if (!P?.eye || this.t > CATCH) return;
    // and never through somebody's head
    _d.subVectors(a, P.eye);
    const l = _d.length();
    if (l < 1.7) a.addScaledVector(_d, 1.7 / (l || 1) - 1);
  }
  /** Keep two links apart: exactly d, or (more) at least d, which is how stiff it is. */
  _link(i, j, d, more, free) {
    const [a, b] = [this.p[i], this.p[j]];
    const [fa, fb] = [free(i), free(j)];
    if (!fa && !fb) return;
    _d.subVectors(b, a);
    const l = _d.length() || 1e-5;
    if (more && l >= d) return;
    const k = ((l - d) / l) * (more ? 0.35 : 1);
    if (fa) a.addScaledVector(_d, k * (fb ? 0.5 : 1));
    if (fb) b.addScaledVector(_d, -k * (fa ? 0.5 : 1));
  }
  /** Not through the wall: through the hole in it. */
  _mouth(a) {
    if (a.z > -34.4) return;
    const [x, y] = [a.x - HEAD.x, a.y - HEAD.y];
    const r = Math.hypot(x, y);
    if (r > 1.5) ((a.x = HEAD.x + (x / r) * 1.5), (a.y = HEAD.y + (y / r) * 1.5));
  }
  /** Carry a sideways direction along the chain without letting it twist. */
  _frames() {
    const { p, n } = this;
    _a.set(1, 0, 0);
    for (let i = 0; i < N; i++) {
      _t.subVectors(p[Math.min(LAST, i + 1)], p[Math.max(0, i - 1)]).normalize();
      _a.addScaledVector(_t, -_a.dot(_t));
      if (_a.lengthSq() < 1e-4) _a.set(_t.y, -_t.x, 0.01);
      n[i].copy(_a.normalize());
    }
  }
  dispose() {
    this.root.geometry.dispose();
    this.root.material.dispose();
  }
}

const _w = new THREE.Vector3();
const _d = new THREE.Vector3();
const _t = new THREE.Vector3();
const _a = new THREE.Vector3();

/** A smooth way through timed points. */
function at(keys, t, out) {
  let i = 0;
  while (i < keys.length - 2 && keys[i + 1][0] <= t) i++;
  const [a, b, c, d] = [keys[Math.max(0, i - 1)], keys[i], keys[i + 1], keys[Math.min(keys.length - 1, i + 2)]];
  const f = clamp((t - b[0]) / (c[0] - b[0]));
  const h = c[0] - b[0];
  const m = [];
  for (let k = 1; k < 4; k++) {
    const v0 = ((c[k] - a[k]) / (c[0] - a[0] || 1)) * h;
    const v1 = ((d[k] - b[k]) / (d[0] - b[0] || 1)) * h;
    const [f2, f3] = [f * f, f * f * f];
    m.push((2 * f3 - 3 * f2 + 1) * b[k] + (f3 - 2 * f2 + f) * v0 + (3 * f2 - 2 * f3) * c[k] + (f3 - f2) * v1);
  }
  return out.set(...m);
}
/** The same path, for whoever wants to know where the end will be. */
export const tipAt = (t, out) => at(PATH, clamp(t, 0, CATCH), out);

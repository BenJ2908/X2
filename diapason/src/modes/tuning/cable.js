// A string that can move. The hall's own strings are part of the building and stand still; this is one that sings.
//
//   const c = new Cable(L, { at: [x, y, z], r: 0.34, up: 18, n: 4 });   L.add(c);
//   c.sing(k)        how loud, 0..1: standing waves, a haze at full song. Call it again whenever it changes.
//   c.run(top)       a wave starts at the floor and runs up; everything under it sings. top: stop it at this height (a clamp)
//   c.front          how high the wave has got, in metres above the floor
import * as THREE from 'three';
import { ModelBuilder } from '../../gfx/builder.js';
import { RECIPES } from '../../gfx/texgen.js';
import { pairs, rope } from '../../gfx/decks/works/common.js';
import { clamp, damp, TAU } from '../../core/util.js';

const STOPS = 6; // heights at which the light of the room is taken
const FAR = 999;

const MOVE = /* glsl */ `
uniform vec4 uA; uniform vec4 uY;
float bow( float y ) {
  float t = clamp( ( y - uY.x ) / ( uY.y - uY.x ), 0.0, 1.0 );
  return sin( 3.14159265 * uA.z * t ) * smoothstep( uA.w + .5, uA.w - 2.4, y );
}`;
const VERT_PARS = /* glsl */ `
${MOVE}
uniform vec2 uSwing; uniform vec3 uTall[ ${STOPS * 4} ];
varying vec3 vS0, vS1, vS2, vS3;`;
const VERT_MAIN = /* glsl */ `
float q_ = clamp( position.y / uY.w, 0.0, 1.0 ) * ${(STOPS - 1).toFixed(1)};
int i_ = int( min( floor( q_ ), ${(STOPS - 2).toFixed(1)} ) ); float f_ = q_ - float( i_ );
float pit_ = 1.0 - .8 * clamp( - position.y / 7.0, 0.0, 1.0 );
vS0 = mix( uTall[ i_ * 4 ], uTall[ i_ * 4 + 4 ], f_ ) * pit_; vS1 = mix( uTall[ i_ * 4 + 1 ], uTall[ i_ * 4 + 5 ], f_ ) * pit_;
vS2 = mix( uTall[ i_ * 4 + 2 ], uTall[ i_ * 4 + 6 ], f_ ) * pit_; vS3 = mix( uTall[ i_ * 4 + 3 ], uTall[ i_ * 4 + 7 ], f_ ) * pit_;
transformed.xz += uSwing * ( bow( position.y ) * uA.x );`;
// light runs up the strands behind the wave, and the wave itself is a bright ring
const FRAG_MAIN = /* glsl */ `
{ float a_ = atan( vOP.z, vOP.x ) / 6.2831853;
  float lay_ = fract( ( a_ + vOP.y / uLay.y ) * uLay.x );
  float run_ = pow( max( .5 + .5 * sin( vOP.y * 2.6 - uClock * 15.0 + floor( ( a_ + vOP.y / uLay.y ) * uLay.x ) * 2.4 ), 0.0 ), 6.0 );
  float d_ = ( vOP.y - uFront ) / .42;
  float crown_ = smoothstep( .22, .0, abs( lay_ - .5 ) );
  totalEmissiveRadiance += vec3( 1.0, .62, .28 ) * ( uShine * run_ * crown_ * .16 + uRun * exp( - d_ * d_ ) * ( .12 + .9 * crown_ ) ); }`;

const HAZE_VERT = /* glsl */ `
${MOVE}
uniform float uR; uniform vec3 uDir; varying float vX, vAmp, vH;
void main() {
  vec3 c = ( modelMatrix * vec4( 0.0, position.y, 0.0, 1.0 ) ).xyz;
  vec3 e = cameraPosition - c;
  vec3 side = normalize( vec3( e.z, 0.0, - e.x ) );
  vAmp = abs( bow( position.y ) ) * uA.y * abs( dot( side, uDir ) );
  vX = position.x * ( uR + vAmp + .012 ); vH = position.y;
  gl_Position = projectionMatrix * viewMatrix * vec4( c + side * vX, 1.0 );
}`;
// How much of the time is the cable here? Worked out exactly for something swinging to and fro.
const HAZE_FRAG = /* glsl */ `
uniform float uR, uClock, uFront, uRun; uniform vec3 uTone; varying float vX, vAmp, vH;
void main() {
  float a = max( vAmp, 1e-4 );
  float here = ( acos( clamp( ( vX - uR ) / a, -1.0, 1.0 ) ) - acos( clamp( ( vX + uR ) / a, -1.0, 1.0 ) ) ) / 3.14159265;
  float ply = .72 + .28 * sin( ( vX / uR ) * 11.0 + vH * 7.0 - uClock * 31.0 );
  float d = ( vH - uFront ) / .7;
  vec3 c = uTone * ply + vec3( 1.0, .6, .28 ) * uRun * exp( - d * d ) * .35;
  gl_FragColor = vec4( c, here * .8 * smoothstep( .003, .02, vAmp ) );
}`;

function numberPlate(text) {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#1f4a3f';
  g.fillRect(0, 0, 128, 128);
  g.strokeStyle = g.fillStyle = '#ece2c9';
  g.lineWidth = 4;
  g.strokeRect(8, 8, 112, 112);
  g.font = '92px Federo, "Gill Sans", sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  const w = g.measureText(text).width;
  g.font = `${Math.round(92 * Math.min(1, 92 / w))}px Federo, "Gill Sans", sans-serif`;
  g.fillText(text, 64, 69);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
const v = new THREE.Vector3();

export class Cable {
  /**
   * at: the middle, at floor height. ry: which way its number faces (0: toward +z). r: radius. up: ceiling height.
   * down: how far it goes below the floor (9). n: number on the band. node: height of the lowest still point (0).
   * waves: how many bellies between the floor and the roof (by length). sheath: true when it goes over a string that is
   * already there (thin, no bands). bare: no bands. parent: what it is fixed to, if that is not the level itself.
   * wire: a colour, for new bright wire instead of old cable. mark: colour of the painted strand
   */
  constructor(L, o) {
    this.L = L;
    this.o = o;
    this.r = o.r || 0.3;
    this.up = o.up || 20;
    this.n = o.n;
    this.amp = 0;
    this.k = 0;
    this.rest = 0; // the least it does by itself
    this.phase = 0;
    this.front = FAR;
    this.climbing = false;
    this.shine = 0;
    this.wait = 0;
    this.root = new THREE.Group();
    this.root.name = 'cable';
    this.root.position.fromArray(o.at);
    this.root.rotation.y = o.ry || 0;
    o.parent?.add(this.root);
    this.root.updateWorldMatrix(true, false);
    this.foot = this.root.getWorldPosition(new THREE.Vector3());
    this._build(o);
    this._light();
    (L.cables ||= []).push(this);
  }
  /** The middle of it at a height above the floor, in the world. */
  point(y, out = new THREE.Vector3()) {
    return out.copy(this.foot).setY(this.foot.y + y);
  }
  _build(o) {
    const { r, up } = this;
    const { mats } = this.L.G.engine;
    const S = r > 0.4 ? 9 : r > 0.24 ? 8 : r > 0.13 ? 7 : 6;
    const pitch = Math.max(3.2, r * 14);
    const node = o.node || 0;
    const waves = o.waves || Math.max(2, Math.round((up - node) / 3.6));
    this.u = {
      uA: { value: new THREE.Vector4(0, 0, waves, FAR) }, // now, the most it reaches, bellies, how high the wave has got
      uY: { value: new THREE.Vector4(node, o.roof || up, 0, up) },
      uSwing: { value: new THREE.Vector2(1, 0) },
      uTall: { value: Array.from({ length: STOPS * 4 }, () => new THREE.Vector3()) },
      uLay: { value: new THREE.Vector2(S, -pitch) },
      uClock: mats.time,
      uShine: { value: 0 },
      uRun: { value: 0 },
      uFront: { value: 0 },
      uDir: { value: new THREE.Vector3(1, 0, 0) },
      uR: { value: r * 0.97 },
      uTone: { value: new THREE.Color() },
    };
    this.roof = this.u.uY.value.y;
    this.mats = [];
    this.geos = [];
    const add = (build, tile, fit) => {
      const b = new ModelBuilder({ tileOf: () => tile });
      build(b);
      const g = b.geometry();
      const m = this._skin(mats, fit);
      const mesh = new THREE.Mesh(g, m);
      mesh.frustumCulled = false;
      this.root.add(mesh);
      this.geos.push(g);
      return mesh;
    };
    const down = o.down ?? 9;
    const t = mats.gen.get('strand');
    add(
      (b) => {
        const mark = o.wire ? null : (o.mark ?? 'oxide');
        rope(b, [0, -down, 0], [0, up + (o.bare ? 0 : 0.3), 0], { r, strands: S, pitch, mark, tint: o.wire, seg: r < 0.13 ? 0.62 : 0.46 });
      },
      RECIPES.strand?.tile || 0.5,
      (m) => ((m.map = o.wire ? null : t.map), (m.normalMap = t.normalMap)),
    );
    const bare = o.sheath || o.bare;
    if (!bare) add((b) => this._bands(b), 0.5);
    if (o.n !== undefined && !bare) this._plate(add, o.n);
    // the haze it makes when it is going too fast to see
    const n = Math.ceil(up / 0.25);
    const pos = [];
    const idx = [];
    const y0 = Math.max(0, -down);
    for (let i = 0; i <= n; i++) {
      const y = y0 + ((up - y0) * i) / n;
      pos.push(-1, y, 0, 1, y, 0);
      if (i) idx.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2, i * 2 - 1, i * 2 + 1);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    const m = new THREE.ShaderMaterial({ name: 'cable haze', vertexShader: HAZE_VERT, fragmentShader: HAZE_FRAG, uniforms: this.u, transparent: true, depthWrite: false, side: THREE.DoubleSide }); // prettier-ignore
    this.haze = new THREE.Mesh(g, m);
    this.haze.frustumCulled = false;
    this.haze.renderOrder = 2;
    this.root.add(this.haze);
    this.geos.push(g);
    this.mats.push(m);
  }
  /** Brass every so often, like the strings that stand still. */
  _bands(b) {
    const { r, up } = this;
    const band = (y, h, k = 1.06) =>
      b.lathe('brass', { at: [0, y, 0], profile: pairs([r * k, 0, r * k + 0.018, 0.012, r * k + 0.018, h * 0.34, r * k + 0.034, h * 0.42, r * k + 0.034, h * 0.58, r * k + 0.018, h * 0.66, r * k + 0.018, h - 0.012, r * k, h]), seg: Math.round(14 + r * 22) }); // prettier-ignore
    if (this.n !== undefined) {
      const h = Math.max(0.24, r * 0.8);
      const s = Math.max(0.22, r * 0.72);
      band(2.05, h);
      b.box('enamel', { at: [0, 2.02 + h / 2 - s / 2, r * 1.06 + 0.03], size: [s * 1.25, s + 0.06, 0.05], tint: 'cream', bevel: 0.012 });
    }
    for (let y = up * 0.42; y < up - 2; y += up * 0.24) band(y, Math.max(0.12, r * 0.45));
  }
  _plate(add, n) {
    const { r } = this;
    const h = Math.max(0.24, r * 0.8);
    const s = Math.max(0.22, r * 0.72);
    const w = s * 1.05;
    const y = 2.05 + h / 2 - s / 2;
    const z = r * 1.06 + 0.0565;
    this.art = numberPlate(String(n));
    add(
      (b) => b.mesh('enamel', { tint: 0xffffff, rawUV: true, pos: [-w / 2, y, z, w / 2, y, z, w / 2, y + s, z, -w / 2, y + s, z], uv: [0, 0, 1, 0, 1, 1, 0, 1], nor: [0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1], idx: [0, 1, 2, 0, 2, 3] }), // prettier-ignore
      1,
      (m) => (m.map = this.art),
    );
  }
  /** The room's own light, taken at several heights, on a thing that bends. */
  _skin(mats, fit) {
    const m = mats.actor(null, { weave: false });
    fit?.(m);
    const was = m.onBeforeCompile;
    const key = m.customProgramCacheKey();
    m.onBeforeCompile = (s, r) => {
      was.call(m, s, r);
      Object.assign(s.uniforms, this.u);
      s.vertexShader = s.vertexShader
        .replace('#include <common>', `#include <common>\n${VERT_PARS}`)
        .replace('vOP = position;', `vOP = position;\n${VERT_MAIN}`);
      s.fragmentShader = s.fragmentShader
        .replace('uniform vec3 uSH[4];', 'varying vec3 vS0, vS1, vS2, vS3; uniform vec2 uLay; uniform float uClock, uShine, uRun, uFront;')
        .replace(/uSH\[\s*(\d)\s*\]/g, 'vS$1')
        .replace('#include <lights_physical_fragment>', `${FRAG_MAIN}\n#include <lights_physical_fragment>`);
    };
    m.customProgramCacheKey = () => `cable|${key}`;
    const p = this.foot;
    const env = this.L.cellAt?.(p.x, p.y + 1.5, p.z)?.env;
    if (env) m.envMap = env;
    this.mats.push(m);
    return m;
  }
  _light() {
    const { L, u } = this;
    const p = this.root.getWorldPosition(this.foot);
    u.uDir.value.set(1, 0, 0).transformDirection(this.root.matrixWorld);
    const all = u.uTall.value;
    const probe = (this.probe ||= { uSH: { value: [0, 1, 2, 3].map(() => v.clone()) } });
    for (let i = 0; i < STOPS; i++) {
      // beside it, where the person who is looking stands: the middle of a string is dark
      const y = p.y + Math.max(0.9, (this.up * i) / (STOPS - 1) - 0.6);
      v.set(0, 0, 1).transformDirection(this.root.matrixWorld);
      L.light?.(probe, p.x + v.x * (this.r + 0.7), y, p.z + v.z * (this.r + 0.7));
      for (let j = 0; j < 4; j++) all[i * 4 + j].copy(probe.uSH.value[j]);
    }
    const s = all[4];
    u.uTone.value.setRGB(s.x, s.y, s.z).multiplyScalar(0.34);
    this.wait = 0.5;
  }

  sing(k) {
    this.k = k;
  }
  run(top) {
    this.u.uY.value.y = top || this.roof;
    this.stopAt = top || 0;
    this.front = 0;
    this.climbing = true;
  }
  update(dt) {
    if ((this.wait -= dt) <= 0) this._light();
    const { u } = this;
    const k = Math.max(this.k, this.rest);
    const big = 0.024 + this.r * 0.2; // metres either side at full song
    this.amp = damp(this.amp, k * big, k * big > this.amp ? 7 : 1.6, dt);
    if (this.climbing) {
      this.front += dt * (5.5 + this.front * 0.5);
      if (this.stopAt ? this.front >= this.stopAt : this.front > this.up + 3) {
        this.climbing = false;
        if (!this.stopAt) this.front = FAR;
        else this.front = this.stopAt;
      }
    }
    this.shine = damp(this.shine, this.climbing ? 1 : Math.max(0, k - 0.25), this.climbing ? 9 : 1.4, dt);
    this.phase = (this.phase + dt * 6.3 * TAU) % TAU;
    const still = this.amp < 0.0004;
    u.uA.value.set(still ? 0 : this.amp * (1 - 0.55 * clamp(k)) * Math.cos(this.phase), still ? 0 : this.amp, u.uA.value.z, this.front);
    u.uSwing.value.set(1, 0.22 * Math.sin(this.phase));
    u.uShine.value = this.shine * clamp(k * 1.4);
    u.uRun.value = damp(u.uRun.value, this.climbing ? 1 : 0, 5, dt);
    u.uFront.value = Math.min(this.front, this.up + 4);
    this.haze.visible = this.amp > 0.004;
  }
  dispose() {
    this.root.removeFromParent();
    for (const g of this.geos) g.dispose();
    for (const m of this.mats) m.dispose();
    this.art?.dispose();
    const all = this.L.cables;
    const i = all?.indexOf(this) ?? -1;
    if (i >= 0) all.splice(i, 1);
  }
}

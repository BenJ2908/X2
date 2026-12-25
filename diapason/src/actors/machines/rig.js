// Articulated models in one draw call. A RigBuilder is a ModelBuilder that also remembers which joint every vertex
// hangs from. The finished model is built once per kind and shared; each body gets its own joints, light and material.
//
//   const rb = new RigBuilder();
//   rb.joint('head', 'root', [0, 1, 0]);
//   rb.on('head', (b) => b.sphere('enamel', { r: 0.2 }));      // geometry in the joint's own frame
//   rb.on('hem', fn, (p) => [['hem', 0.7], ['bell', 0.3]]);    // soft parts: weights by position in that frame
//   rb.bend((p) => { p.x += Math.sin(p.y * 9) * 0.02; }, fn);  // push vertices about, normals follow
//   const { mesh, j, dispose } = rb.model({ ao: {} }).make(material);
import * as THREE from 'three';
import { ModelBuilder, toColor } from '../../gfx/builder.js';
import { clamp } from '../../core/util.js';

/** Paint for machines in linear RGB. Bare metals need their own colour: the shared chart only names paints. */
export const TINT = {
  brass: [0.72, 0.45, 0.155],
  brassOld: [0.44, 0.285, 0.115],
  copper: [0.72, 0.34, 0.2],
  steel: [0.54, 0.54, 0.52],
  gun: [0.17, 0.17, 0.175],
  tin: [0.7, 0.7, 0.68],
  walnut: [0.112, 0.059, 0.032],
  walnutDark: [0.052, 0.027, 0.016],
  cork: [0.46, 0.27, 0.135],
  felt: [0.036, 0.041, 0.098], // darker than the empties' suits, because this much of it catches more light
  feltDark: [0.021, 0.024, 0.048],
  feltPale: [0.095, 0.104, 0.195],
  wax: [0.19, 0.022, 0.018],
  thread: [0.62, 0.57, 0.45],
  ivory: [0.82, 0.74, 0.56],
  teal: [0.12, 0.92, 0.78],
  ember: [1, 0.3, 0.06],
  lamp: [1, 0.78, 0.46],
};

const GRAIN = { x: -2, y: -1, z: -3 };
const FELT = -4;

const _p = new THREE.Vector3();
const _n = new THREE.Vector3();
const _t = new THREE.Vector3();
const _s = new THREE.Vector3();
const _q0 = new THREE.Vector3();
const _q1 = new THREE.Vector3();
const _q2 = new THREE.Vector3();
const _m = new THREE.Matrix4();
const _e = new THREE.Euler();
const _quat = new THREE.Quaternion();
const ONE = new THREE.Vector3(1, 1, 1);

export class RigBuilder extends ModelBuilder {
  /** o.lod: 1 for the model seen close by, less for the plainer copy that stands in for it far away */
  constructor(o = {}) {
    super(o);
    this.lod = o.lod ?? 1;
    this.joints = [];
    this.ids = new Map();
    this.now = 0;
    this.weigh = null;
    this.warp = null;
    this.hang = []; // eight numbers per vertex: four joints, four weights
    this._joint('root', -1, [0, 0, 0], null);
  }

  // ---- joints ------------------------------------------------------------------------------
  /** A joint named `name` hanging from `parent`, at [x,y,z] and turned [rx,ry,rz] in the parent's frame. */
  joint(name, parent = 'root', at = [0, 0, 0], rot = null) {
    this._joint(name, this.id(parent), at, rot);
    return this;
  }
  _joint(name, parent, at, rot) {
    if (this.ids.has(name)) throw new Error(`Rig: joint "${name}" twice`);
    _quat.setFromEuler(_e.set(...(rot || [0, 0, 0]), 'YXZ'));
    const w = new THREE.Matrix4().compose(_p.set(...at), _quat, ONE);
    if (parent >= 0) w.premultiply(this.joints[parent].w);
    this.ids.set(name, this.joints.length);
    this.joints.push({ name, parent, at, rot, w });
  }
  id(name) {
    const i = this.ids.get(name);
    if (i === undefined) throw new Error(`Rig: no joint "${name}"`);
    return i;
  }

  /** Build geometry in a joint's frame. weigh(p) may return [[joint, weight], …] for parts that bend. */
  on(name, fn, weigh = null) {
    const was = [this.frame, this.L, this.now, this.weigh, this.weighInv];
    this.now = this.id(name);
    this.frame = this.joints[this.now].w.clone();
    this.L = this.frame.elements;
    this.weigh = weigh;
    this.weighInv = weigh && this.frame.clone().invert();
    try {
      fn(this);
    } finally {
      [this.frame, this.L, this.now, this.weigh, this.weighInv] = was;
    }
    return this;
  }

  /** Everything fn builds is pushed about by push(p, n): move the point p (in the current frame) in place. */
  bend(push, fn) {
    const was = this.warp;
    this.warp = { push, to: this.frame.clone(), from: this.frame.clone().invert(), was };
    try {
      fn(this);
    } finally {
      this.warp = was;
    }
    return this;
  }

  // ---- the plainer copy --------------------------------------------------------------------
  lathe(mat, o) {
    if (this.lod >= 1) return super.lathe(mat, o);
    const seg = Math.max(o.seg > 9 ? 7 : 4, Math.round((o.seg || 16) * this.lod));
    return super.lathe(mat, { ...o, seg, vseg: 99, profile: thin(o.profile, this.lod) });
  }
  box(mat, o) {
    if (this.lod >= 1) return super.box(mat, o);
    const small = Math.min(...o.size) < 0.05 || Math.max(...o.size) < 0.14;
    return super.box(mat, { ...o, bevel: small ? 0 : o.bevel, seg: o.seg && o.seg / this.lod });
  }
  tube(mat, o) {
    if (this.lod >= 1) return super.tube(mat, o);
    return super.tube(mat, {
      ...o,
      path: thin(o.path, this.lod),
      radial: Math.max(3, Math.round((o.radial || 8) * this.lod)),
      seg: o.seg && o.seg / this.lod,
    });
  }
  sweep(mat, o) {
    return super.sweep(mat, this.lod >= 1 ? o : { ...o, path: o.loop ? o.path : thin(o.path, this.lod) });
  }

  // ---- vertices ----------------------------------------------------------------------------
  _ex4(mat, o) {
    super._ex4(mat, o);
    // the fourth number picks a pattern in the shader: woven cloth above zero, wood grain and felt below
    if (mat === 'walnut') this._ex[3] = GRAIN[o.grain || 'y'];
    if (mat === 'felt') this._ex[3] = FELT;
  }
  _v(b, x, y, z, nx, ny, nz, u, v, raw) {
    const i = super._v(b, x, y, z, nx, ny, nz, u, v, raw);
    for (let w = this.warp; w; w = w.was) this._push(b, i, w);
    this._hangs(b, i);
    return i;
  }
  _push(b, i, w) {
    _p.fromArray(b.pos, i * 3).applyMatrix4(w.from);
    _n.set(b.nor[i * 4], b.nor[i * 4 + 1], b.nor[i * 4 + 2])
      .transformDirection(w.from)
      .normalize();
    // displace two neighbours as well, so the normal can be read off the bent surface
    _t.set(Math.abs(_n.x) < 0.7 ? 1 : 0, Math.abs(_n.x) < 0.7 ? 0 : 1, 0)
      .cross(_n)
      .normalize();
    _s.crossVectors(_n, _t);
    const h = 0.002;
    w.push(_q0.copy(_p), _n);
    w.push(_q1.copy(_p).addScaledVector(_t, h), _n);
    w.push(_q2.copy(_p).addScaledVector(_s, h), _n);
    _q1.sub(_q0);
    _q2.sub(_q0);
    _t.crossVectors(_q1, _q2);
    if (_t.lengthSq() > 1e-16) {
      if (_t.dot(_n) < 0) _t.negate();
      _n.copy(_t).normalize();
    }
    _q0.applyMatrix4(w.to).toArray(b.pos, i * 3);
    _n.transformDirection(w.to).normalize();
    b.nor[i * 4] = _n.x * 32767;
    b.nor[i * 4 + 1] = _n.y * 32767;
    b.nor[i * 4 + 2] = _n.z * 32767;
  }
  _hangs(b, i) {
    const k = i * 8;
    const s = this.hang;
    for (let q = 0; q < 8; q++) s[k + q] = 0;
    if (!this.weigh) {
      s[k] = this.now;
      s[k + 4] = 255;
      return;
    }
    const list = this.weigh(_p.fromArray(b.pos, i * 3).applyMatrix4(this.weighInv));
    let sum = 0;
    for (const e of list) sum += e[1];
    let left = 255;
    list.slice(0, 4).forEach((e, q, l) => {
      const w = q === l.length - 1 ? left : Math.min(left, Math.round((e[1] / sum) * 255));
      s[k + q] = this.id(e[0]);
      s[k + 4 + q] = w;
      left -= w;
    });
  }

  /** Finish. ao: options for bakeShade, or false to leave crevices bright. */
  model({ ao = {} } = {}) {
    const b = this.bucket();
    if (ao) bakeShade(b, ao);
    const g = this.geometry();
    const n = b.nv;
    const si = new Uint8Array(n * 4);
    const sw = new Uint8Array(n * 4);
    for (let i = 0; i < n; i++)
      for (let q = 0; q < 4; q++) {
        si[i * 4 + q] = this.hang[i * 8 + q];
        sw[i * 4 + q] = this.hang[i * 8 + 4 + q];
      }
    g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4));
    g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4, true));
    return new Model(g, this.joints);
  }
}

/** Leave out some of the points of a smooth curve, never its ends or its corners. */
function thin(pts, k) {
  if (pts.length < 5) return pts;
  const out = [pts[0]];
  let skip = 0;
  for (let i = 1; i < pts.length - 1; i++) {
    const [a, b, c] = [pts[i - 1], pts[i], pts[i + 1]];
    let dot = 0;
    let la = 0;
    let lb = 0;
    for (let q = 0; q < b.length; q++) {
      dot += (b[q] - a[q]) * (c[q] - b[q]);
      la += (b[q] - a[q]) ** 2;
      lb += (c[q] - b[q]) ** 2;
    }
    const corner = dot < 0.5 * Math.sqrt(la * lb);
    skip += k;
    if (corner || skip >= 1) {
      out.push(b);
      if (skip >= 1) skip -= 1;
    }
  }
  out.push(pts[pts.length - 1]);
  return out;
}

/** Shared geometry and rest pose. make() gives one body its own set of joints. */
class Model {
  constructor(geometry, joints) {
    this.geometry = geometry;
    this.joints = joints;
    this.inv = joints.map((k) => k.w.clone().invert());
    this.tris = geometry.index.count / 3;
  }
  make(mat, reach = 1.4) {
    const j = {};
    const bones = this.joints.map((k) => {
      const o = new THREE.Bone();
      o.name = k.name;
      o.rotation.order = 'YXZ';
      o.position.fromArray(k.at);
      if (k.rot) o.rotation.set(...k.rot);
      o.rest = o.position.clone();
      o.restRot = o.rotation.clone();
      j[k.name] = o;
      return o;
    });
    this.joints.forEach((k, i) => k.parent >= 0 && bones[k.parent].add(bones[i]));
    const mesh = new THREE.SkinnedMesh(this.geometry, mat);
    mesh.add(bones[0]);
    const skeleton = new THREE.Skeleton(
      bones,
      this.inv.map((m) => m.clone()),
    );
    mesh.bind(skeleton, _m.identity());
    const bs = this.geometry.boundingSphere;
    mesh.boundingSphere = new THREE.Sphere(bs.center.clone(), bs.radius * reach);
    mesh.castShadow = mesh.receiveShadow = true;
    return { mesh, j, skeleton, near: this.geometry, far: this.far };
  }
}

// ---- crevices ---------------------------------------------------------------------------------
const DIRS = [];
for (let i = 0; i < 28; i++) {
  const y = 1 - (2 * (i + 0.5)) / 28;
  const r = Math.sqrt(1 - y * y);
  const a = i * 2.399963;
  DIRS.push([Math.cos(a) * r, y, Math.sin(a) * r]);
}
/**
 * Darken vertices that other parts of the model (or the floor) hem in, by marching a coarse voxel copy of it.
 * o: { res: voxels along the longest side, reach: voxels to look, power: 0..1, floor: y of the ground or null }
 */
function bakeShade(b, { res = 46, reach = 9, power = 0.85, floor = 0 } = {}) {
  const lo = [1e9, 1e9, 1e9];
  const hi = [-1e9, -1e9, -1e9];
  for (let i = 0; i < b.nv; i++)
    for (let k = 0; k < 3; k++) {
      lo[k] = Math.min(lo[k], b.pos[i * 3 + k]);
      hi[k] = Math.max(hi[k], b.pos[i * 3 + k]);
    }
  const s = Math.max(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) / res;
  const N = [0, 1, 2].map((k) => Math.ceil((hi[k] - lo[k]) / s) + 3);
  const grid = new Uint8Array(N[0] * N[1] * N[2]);
  const cell = (x, y, z) => {
    const i = Math.floor((x - lo[0]) / s) + 1;
    const j = Math.floor((y - lo[1]) / s) + 1;
    const k = Math.floor((z - lo[2]) / s) + 1;
    return i < 0 || j < 0 || k < 0 || i >= N[0] || j >= N[1] || k >= N[2] ? -1 : (i * N[1] + j) * N[2] + k;
  };
  fillVoxels(b, s, (x, y, z) => {
    const c = cell(x, y, z);
    if (c >= 0) grid[c] = 1;
  });
  const ground = floor === null ? -1e9 : floor - s * 0.6;
  for (let i = 0; i < b.nv; i++) {
    if (b.ex[i * 4 + 2] > 0) continue; // lamps stay bright
    const nx = b.nor[i * 4] / 32767;
    const ny = b.nor[i * 4 + 1] / 32767;
    const nz = b.nor[i * 4 + 2] / 32767;
    const x = b.pos[i * 3];
    const y = b.pos[i * 3 + 1];
    const z = b.pos[i * 3 + 2];
    let shut = 0;
    let sum = 0;
    for (const d of DIRS) {
      const k = d[0] * nx + d[1] * ny + d[2] * nz;
      if (k < 0.22) continue;
      sum += k;
      for (let t = 1.7; t < reach; t++) {
        const Y = y + d[1] * t * s;
        const c = cell(x + d[0] * t * s, Y, z + d[2] * t * s);
        if (Y < ground || (c >= 0 && grid[c])) {
          shut += k * (1 - ((t - 1.7) / reach) * 0.8);
          break;
        }
      }
    }
    const f = Math.sqrt(clamp(1 - (power * shut) / (sum || 1), 0.06, 1)); // colours are stored as square roots
    for (let k = 0; k < 3; k++) b.col[i * 4 + k] *= f;
  }
}
function fillVoxels(b, s, put) {
  for (let i = 0; i < b.ni; i += 3) {
    const [p, q, r] = [b.idx[i] * 3, b.idx[i + 1] * 3, b.idx[i + 2] * 3];
    const P = b.pos;
    const ux = P[q] - P[p];
    const uy = P[q + 1] - P[p + 1];
    const uz = P[q + 2] - P[p + 2];
    const vx = P[r] - P[p];
    const vy = P[r + 1] - P[p + 1];
    const vz = P[r + 2] - P[p + 2];
    const n = Math.max(1, Math.ceil(Math.max(Math.hypot(ux, uy, uz), Math.hypot(vx, vy, vz)) / (s * 0.7)));
    for (let a = 0; a <= n; a++)
      for (let c = 0; c <= n - a; c++) {
        const e = a / n;
        const f = c / n;
        put(P[p] + ux * e + vx * f, P[p + 1] + uy * e + vy * f, P[p + 2] + uz * e + vz * f);
      }
  }
}

// ---- material ---------------------------------------------------------------------------------
// Patterns that need the model's own coordinates: walnut figure, felt fibre and its soft edge.
const PATTERN = /* glsl */ `
float metalnessFactor = vMat.y;
float felt_ = step( vMat.w, -3.5 );
if ( vMat.w < -0.5 && felt_ < .5 ) {
  vec3 g_ = vMat.w < -2.5 ? vOP.xzy : ( vMat.w < -1.5 ? vOP.yxz : vOP.xyz );
  vec4 a_ = texture2D( uNoise, vec2( g_.x + g_.z * .7, g_.y * .13 ) * .9 );
  float ring_ = ( g_.x * 5.0 + g_.z * 4.0 + ( a_.r - .5 ) * 3.6 + ( a_.b - .5 ) * 1.8 );
  float f_ = smoothstep( .1, .9, abs( fract( ring_ ) - .5 ) * 2.0 );
  float pore_ = texture2D( uNoise, vec2( ( g_.x + g_.z ) * 7.0, g_.y * .55 ) ).g;
  diffuseColor.rgb *= mix( vec3( .46, .40, .36 ), vec3( 1.42, 1.26, 1.04 ), clamp( f_ * .62 + pore_ * .55 - .1, 0.0, 1.0 ) );
  roughnessFactor = clamp( roughnessFactor * ( .75 + .6 * pore_ ), .05, 1.0 );
}
if ( felt_ > .5 ) {
  float w_ = wnoise( vOP, 2.3 ).r, x_ = wnoise( vOP.zxy, 11.0 ).g;
  diffuseColor.rgb *= .62 + .5 * w_ + .34 * x_;
}`;
const FIBRE = /* glsl */ `
if ( felt_ > .5 ) normal = normalize( normal + ( wnoise( vOP, 17.0 ).rgb - .5 ) * .55 + ( wnoise( vOP.yzx, 5.0 ).gbr - .5 ) * .3 );
#include <clearcoat_normal_fragment_begin>`;
const NAP = /* glsl */ `
#include <aomap_fragment>
if ( felt_ > .5 ) { float e_ = 1.0 - saturate( dot( geometryNormal, geometryViewDir ) ); reflectedLight.indirectDiffuse += ( diffuseColor.rgb * .9 + vec3( .002, .0026, .006 ) ) * uSH[0] * e_ * e_ * 1.1; }`;

/** The actors' material with walnut and felt added. Every machine shares one compiled program. */
export function machineMaterial(mats, u) {
  const m = mats.actor(u);
  const base = m.onBeforeCompile;
  const key = m.customProgramCacheKey();
  m.onBeforeCompile = (s, r) => {
    base(s, r);
    s.fragmentShader = s.fragmentShader
      .replace('float metalnessFactor = vMat.y;', PATTERN)
      .replace('#include <clearcoat_normal_fragment_begin>', FIBRE)
      .replace('#include <aomap_fragment>', NAP);
  };
  m.customProgramCacheKey = () => `${key}|machine`;
  return m;
}

const cache = new Map();
/** The shared model for a kind, authored by build(rb) the first time it is wanted, and its plainer copy (`far`). */
export function modelOf(kind, build, lod = 0.42) {
  let m = cache.get(kind);
  if (!m) {
    const make = (k) => {
      const rb = new RigBuilder({ lod: k });
      const o = build(rb) || {};
      return rb.model(o);
    };
    m = make(1);
    m.far = lod ? make(lod).geometry : null;
    cache.set(kind, m);
  }
  return m;
}

/** Darker or lighter version of a paint. */
export const shade = (tint, k) => toColor(TINT[tint] || tint).map((v) => clamp(v * k));

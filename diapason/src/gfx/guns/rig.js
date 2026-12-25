// Turns a gun from GUNS into one skinned mesh for the first-person view: the body and every moving part share a draw call,
// each part riding its own bone. Also bakes soft contact shading into the vertex colours and carries the close-up finish.
import * as THREE from 'three';
import { ModelBuilder } from '../builder.js';
import { GUNS, inPart, partRot } from '../guns.js';

/** Finish ids travel in the weave channel as negative numbers, which the ordinary actor material ignores. */
const FINISH = { walnut: -1, enamel: -2, brass: -3, steel: -4, leather: -5, iron: -6 };

/** ModelBuilder set up for something held close to the face: finer shapes, close-up finishes, one bone per moving part. */
export class RigBuilder extends ModelBuilder {
  constructor(o = {}) {
    super({ detail: 0, ...o });
    this.fine = true;
    this.startSkin();
  }
  _ex4(mat, o) {
    super._ex4(mat, o);
    if (FINISH[mat] && o.finish !== false) this._ex[3] = FINISH[mat];
  }
}

/**
 * One gun, ready to animate. Returns { mesh, bone(name), parts, tris, def }.
 * Every moving part hangs in a holder at its rest pose, so a part at rest is simply an identity transform.
 */
export function rigGun(kind, material) {
  const def = GUNS[kind];
  const b = new RigBuilder();
  const root = new THREE.Bone();
  const bones = [root];
  const parts = {};
  b.bone = 0;
  def.body(b);
  for (const [name, p] of Object.entries(def.parts || {})) {
    const holder = new THREE.Object3D();
    const r = partRot(p);
    holder.position.set(...p.at);
    holder.rotation.set(r[0], r[1], r[2], 'YXZ');
    const bone = new THREE.Bone();
    holder.add(bone);
    (p.parent ? parts[p.parent] : root).add(holder);
    b.bone = bones.length;
    bones.push(bone);
    parts[name] = bone;
    inPart(b, def.parts, p, () => p.build(b));
  }
  root.updateMatrixWorld(true);
  const inverses = bones.map((n) => n.matrixWorld.clone().invert());
  const g = b.geometry();
  occlude(g);
  const mesh = new THREE.SkinnedMesh(g, material);
  mesh.add(root);
  mesh.updateMatrixWorld(true);
  mesh.bind(new THREE.Skeleton(bones, inverses), new THREE.Matrix4());
  mesh.frustumCulled = false;
  return { mesh, parts, def, kind, tris: g.index.count / 3 };
}

/**
 * Darken what other pieces of the model shade. Rasterises the surface into a coarse voxel grid, then walks a few short
 * rays from every vertex. Rough, quick (a few milliseconds) and exactly what a small object needs to look solid.
 */
export function occlude(g, o = {}) {
  const pos = g.attributes.position.array;
  const nor = g.attributes.normal.array;
  const col = g.attributes.color.array;
  const idx = g.index.array;
  const cell = o.cell ?? 0.0055;
  const bb = g.boundingBox;
  const ox = bb.min.x - cell * 2;
  const oy = bb.min.y - cell * 2;
  const oz = bb.min.z - cell * 2;
  const nx = Math.ceil((bb.max.x - ox) / cell) + 3;
  const ny = Math.ceil((bb.max.y - oy) / cell) + 3;
  const nz = Math.ceil((bb.max.z - oz) / cell) + 3;
  const grid = new Uint8Array(nx * ny * nz);
  const mark = (x, y, z) => {
    grid[Math.floor((x - ox) / cell) + nx * (Math.floor((y - oy) / cell) + ny * Math.floor((z - oz) / cell))] = 1;
  };
  for (let i = 0; i < idx.length; i += 3) {
    const a = idx[i] * 3;
    const b = idx[i + 1] * 3;
    const c = idx[i + 2] * 3;
    const ab = Math.hypot(pos[b] - pos[a], pos[b + 1] - pos[a + 1], pos[b + 2] - pos[a + 2]);
    const ac = Math.hypot(pos[c] - pos[a], pos[c + 1] - pos[a + 1], pos[c + 2] - pos[a + 2]);
    const n = Math.max(1, Math.ceil((Math.max(ab, ac) / cell) * 1.2));
    for (let p = 0; p <= n; p++)
      for (let q = 0; q <= n - p; q++) {
        const u = p / n;
        const v = q / n;
        const w = 1 - u - v;
        mark(
          pos[a] * w + pos[b] * u + pos[c] * v,
          pos[a + 1] * w + pos[b + 1] * u + pos[c + 1] * v,
          pos[a + 2] * w + pos[b + 2] * u + pos[c + 2] * v,
        );
      }
  }
  const DIRS = sphere(26);
  const steps = o.steps ?? 7;
  const power = o.power ?? 0.95;
  const n = pos.length / 3;
  for (let i = 0; i < n; i++) {
    const X = nor[i * 4] / 32767;
    const Y = nor[i * 4 + 1] / 32767;
    const Z = nor[i * 4 + 2] / 32767;
    // start clear of the surface the vertex sits on
    const x = pos[i * 3] + X * cell * 1.9;
    const y = pos[i * 3 + 1] + Y * cell * 1.9;
    const z = pos[i * 3 + 2] + Z * cell * 1.9;
    let hit = 0;
    let all = 0;
    for (const d of DIRS) {
      const f = d[0] * X + d[1] * Y + d[2] * Z;
      if (f < 0.2) continue;
      all += f;
      for (let k = 1; k <= steps; k++) {
        const s = k * cell * 1.15;
        const a = Math.floor((x + d[0] * s - ox) / cell);
        const b = Math.floor((y + d[1] * s - oy) / cell);
        const c = Math.floor((z + d[2] * s - oz) / cell);
        if (a < 0 || b < 0 || c < 0 || a >= nx || b >= ny || c >= nz) break;
        if (grid[a + nx * (b + ny * c)]) {
          hit += f * (1 - (k - 1) / (steps * 1.3));
          break;
        }
      }
    }
    // colours are stored as square roots, so scale by the root of the light that is left
    const k = Math.sqrt(Math.max(0.12, 1 - (hit / (all || 1)) * power));
    col[i * 4] *= k;
    col[i * 4 + 1] *= k;
    col[i * 4 + 2] *= k;
  }
  g.attributes.color.needsUpdate = true;
}
function sphere(n) {
  const out = [];
  const g = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < n; i++) {
    const y = 1 - (2 * i + 1) / n;
    const r = Math.sqrt(1 - y * y);
    out.push([Math.cos(g * i) * r, y, Math.sin(g * i) * r]);
  }
  return out;
}

const DETAIL = /* glsl */ `
  if ( vMat.w < -.5 ) {
    int fin_ = int( -vMat.w + .5 );
    vec3 q_ = vOP;
    vec4 nf_ = texture2D( uNoise, q_.zy * 9.0 + q_.x * vec2( 5.3, 7.1 ) );
    vec4 nc_ = texture2D( uNoise, q_.zy * 2.3 + q_.x * vec2( 1.7, 3.1 ) );
    if ( fin_ == 1 ) {
      // walnut: long figure with fine dark pores
      float w_ = texture2D( uNoise, vec2( q_.z * 1.5 + q_.x, q_.y * 2.6 + q_.x * 2.0 ) ).r;
      float a_ = texture2D( uNoise, vec2( q_.z * .8, ( q_.y + q_.x * .7 ) * 13.0 + w_ * 1.3 ) ).g;
      float p_ = texture2D( uNoise, vec2( q_.z * 5.0, ( q_.y - q_.x * .8 ) * 90.0 + w_ * 3.0 ) ).b;
      float r_ = .5 + .5 * sin( ( q_.y + q_.x * .6 ) * 360.0 + w_ * 22.0 + a_ * 5.0 );
      float g_ = smoothstep( .2, .85, a_ * .72 + r_ * .28 );
      diffuseColor.rgb *= mix( vec3( .42, .36, .32 ), vec3( 1.12, 1.04, .96 ), g_ ) * mix( .66, 1.06, smoothstep( .3, .58, p_ ) );
      finR_ = .85 + .5 * p_;
      finH_ = smoothstep( .3, .5, p_ ) * .00006;
    } else if ( fin_ == 2 ) {
      // enamel: worn through to bright metal along the edges a hand finds
      float cv_ = length( fwidth( vNormal ) ) / max( 1e-6, length( fwidth( vViewPosition ) ) );
      wear_ = smoothstep( 62.0, 120.0, cv_ ) * smoothstep( .50, .62, nf_.r * .55 + nc_.g * .45 );
      diffuseColor.rgb = mix( diffuseColor.rgb * mix( .82, 1.08, nc_.r ), vec3( .52, .44, .30 ), wear_ );
      finR_ = mix( .7 + .5 * nf_.g, .9, wear_ );
      finH_ = nf_.b * .00008 - wear_ * .00012;
    } else if ( fin_ == 3 || fin_ == 4 ) {
      // brass and nickel: rubbed bright on the high places, brown where fingers never go
      float t_ = smoothstep( .42, .78, nc_.g * .6 + nf_.r * .4 );
      diffuseColor.rgb *= mix( vec3( 1.0 ), fin_ == 3 ? vec3( .52, .42, .34 ) : vec3( .6, .58, .56 ), t_ * .75 );
      finR_ = mix( .72, 1.7, t_ ) + .22 * texture2D( uNoise, vec2( q_.z * 3.0, q_.y * 60.0 + q_.x * 60.0 ) ).b;
    } else if ( fin_ == 5 ) {
      vec4 np_ = texture2D( uNoise, q_.zy * 34.0 + q_.x * vec2( 27.0, 31.0 ) );
      diffuseColor.rgb *= mix( .6, 1.1, smoothstep( .3, .65, np_.r ) ) * mix( .85, 1.1, nc_.g );
      finR_ = mix( 1.3, .8, np_.r );
      finH_ = np_.r * .0006;
    } else if ( fin_ == 7 ) {
      // glove: canvas back, leather palm and finger ends, sewn together with waxed thread
      vec2 g_ = vNormalMapUv;
      vec2 d_ = fwidth( g_ ) * .7 + 1e-4;
      float side_ = g_.x + .1;
      float cap_ = g_.y - .79;
      float hide_ = max( smoothstep( d_.x, -d_.x, side_ ), smoothstep( -d_.y, d_.y, cap_ ) );
      float seam_ = min( abs( side_ ) * .011 + step( .79, g_.y ), abs( cap_ ) * .1 );
      float run_ = step( abs( fract( g_.y * 30.0 ) - .5 ), .3 ) * smoothstep( .06, .03, abs( side_ + .19 ) ) * step( g_.y, .79 );
      run_ = max( run_, step( abs( fract( asin( clamp( g_.x, -1.0, 1.0 ) ) * 3.2 ) - .5 ), .3 ) * smoothstep( .007, .004, abs( cap_ - .024 ) ) );
      // three stitched ridges on the back of the hand
      float rib_ = min( abs( q_.x ), abs( abs( q_.x ) - .0205 ) );
      float on_b = step( .5, g_.x ) * smoothstep( -.8, -.72, g_.y ) * smoothstep( -.02, -.1, g_.y );
      float ridge_ = smoothstep( .0016, .0004, rib_ ) * on_b;
      vec4 np_ = texture2D( uNoise, q_.zx * 30.0 + q_.y * vec2( 27.0, 31.0 ) );
      vec3 tan_ = vec3( .175, .062, .024 ) * mix( .55, 1.25, smoothstep( .28, .7, np_.r * .5 + nc_.g * .5 ) );
      float worn_ = dot( diffuseColor.rgb, vec3( .333 ) ) * 2.2;
      vec3 duck_ = diffuseColor.rgb * mix( .74, 1.06, nc_.r ) * mix( .9, 1.05, nf_.g );
      diffuseColor.rgb = mix( duck_, tan_ * clamp( worn_, .55, 1.0 ), hide_ );
      diffuseColor.rgb *= mix( .38, 1.0, smoothstep( .0002, .0011, seam_ ) );
      diffuseColor.rgb = mix( diffuseColor.rgb, vec3( .62, .5, .3 ), run_ * .85 );
      diffuseColor.rgb *= 1.0 - .35 * smoothstep( .0026, .0014, rib_ ) * on_b * ( 1.0 - ridge_ );
      finR_ = mix( 1.6, .9 + .5 * np_.g, hide_ );
      finH_ = hide_ * .0004 + np_.r * mix( .00015, .0004, hide_ ) + run_ * .0003 + ridge_ * .0007 - .0004 * smoothstep( .0012, .0, seam_ );
    } else {
      finR_ = .8 + .4 * nf_.r;
    }
  }
`;
// tilt the normal by the slope of the height the block above worked out, in metres
const RELIEF = /* glsl */ `
  #include <normal_fragment_maps>
  if ( vMat.w < -.5 ) {
    vec3 sx_ = -dFdx( vViewPosition ), sy_ = -dFdy( vViewPosition );
    vec3 r1_ = cross( sy_, normal ), r2_ = cross( normal, sx_ );
    float det_ = dot( sx_, r1_ );
    normal = normalize( abs( det_ ) * normal - sign( det_ ) * ( dFdx( finH_ ) * r1_ + dFdy( finH_ ) * r2_ ) );
  }
`;

/** Close-up version of the actor material: wood grain, tarnish, chipped enamel, stitched gloves. Same uniforms and lighting. */
export function gunMaterial(mats, u) {
  const m = mats.actor(u, {});
  const base = m.onBeforeCompile;
  m.onBeforeCompile = (s, r) => {
    base(s, r);
    s.fragmentShader = s.fragmentShader
      .replace('void main() {', 'float finR_ = 1.0, finH_ = 0.0, wear_ = 0.0;\nvoid main() {')
      .replace('#ifdef DISSOLVE', `${DETAIL}\n#ifdef DISSOLVE`)
      .replace('float roughnessFactor = clamp( vMat.x *', 'float roughnessFactor = clamp( finR_ * vMat.x *')
      .replace('float metalnessFactor = vMat.y;', 'float metalnessFactor = max( vMat.y, wear_ );')
      .replace(
        /if \( vMat\.w > 0\.01 \) \{\s*#include <normal_fragment_maps>\s*\}/,
        `if ( vMat.w > 0.01 ) {\n${'#include <normal_fragment_maps>'}\n}\n${RELIEF.replace('#include <normal_fragment_maps>', '')}`,
      );
  };
  m.customProgramCacheKey = () => 'gun';
  return m;
}

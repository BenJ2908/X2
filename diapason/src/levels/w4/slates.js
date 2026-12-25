// Slates that lift. Every plate of the roof is hung by its upper edge; when the proving wave goes under a row, the row opens
// like the lid of a piano, the light inside comes out, and it claps shut again. All of it is done in the vertex shader: each
// vertex only has to know which plate it belongs to.
import * as THREE from 'three';
import { AERIALS, AIR, FINS, LAMPS, MINES, PLATE, RIDGES, ground, loose } from './map.js';
import { SIGNS } from './place.js';

const HALF = 88;
const ROW = 3.2;
/** x: where the front is (z at x = 0), y: how far they open (radians, 0 at rest), z: how wide the swell is in metres */
const uSlate = { value: new THREE.Vector4(-999, 0, 13, 0) };
/** x: how far every loose plate jumps in its bed (radians, 0 at rest), y: seconds */
const uRattle = { value: new THREE.Vector2(0, 0) };

/** The front is not a ruler. pulse.js asks the same question in the same words. */
export const bend = (x) => 3.2 * Math.sin(x * 0.045) + 1.4 * Math.sin(x * 0.13 + 1);

export function lift(front, open, wide = 13) {
  uSlate.value.set(front, open, wide, 0);
}
export function rattle(k, t) {
  uRattle.value.set(k, t);
}

const VERT_PARS = /* glsl */ `
attribute vec4 aSlate; uniform vec4 uSlate; uniform vec2 uRattle; varying vec2 vOpen;
float slateTurn() {
  if ( uSlate.y + uRattle.x <= 0.0 || aSlate.y < 1.0 ) return 0.0;
  float w = floor( aSlate.y ) / 63.0, r = fract( aSlate.y ), x = aSlate.w, W = uSlate.z;
  float jump = uRattle.x * pow( max( 0.0, sin( uRattle.y * ( 17.0 + 11.0 * r ) + r * 40.0 ) ), 3.0 );
  float u = uSlate.x + 3.2 * sin( x * .045 ) + 1.4 * sin( x * .13 + 1.0 ) - aSlate.x - 1.6 + ( r - .5 ) * 2.4;
  float open = smoothstep( 0.0, W * .3, u ) * ( 1.0 - smoothstep( W * .42, W, u ) );
  float clap = u > W ? exp( ( W - u ) * .3 ) * abs( sin( ( u - W ) * .8 ) ) * .09 : 0.0;
  return ( ( open * ( .72 + .56 * r ) + clap ) * uSlate.y + jump ) * w;
}
vec2 slateSpin( vec2 v, float t ) { float c = cos( t ), s = sin( t ); return vec2( v.x * c + v.y * s, v.y * c - v.x * s ); }
`;
const VERT = /* glsl */ `
#include <begin_vertex>
float turn_ = slateTurn(); vOpen = vec2( turn_, ( position.z - aSlate.x ) / 3.2 );
if ( turn_ != 0.0 ) transformed.yz = vec2( aSlate.z, aSlate.x ) + slateSpin( transformed.yz - vec2( aSlate.z, aSlate.x ), turn_ );
`;
const NORMAL = /* glsl */ `
#include <beginnormal_vertex>
objectNormal.yz = slateSpin( objectNormal.yz, slateTurn() );
`;
// what shines out: the underside of an open plate, and the sheet below it
const GLOW = /* glsl */ `
#include <emissivemap_fragment>
#ifdef UNDER
// what is under the roof: bays between beams, some hotter than others
vec2 bay_ = vec2( vWP.x * .5, vWP.z * .625 );
vec2 beam_ = smoothstep( .03, .10, abs( fract( bay_ ) - .5 ) );
float lit_ = beam_.x * beam_.y * ( .45 + 1.1 * fract( sin( dot( floor( bay_ + .5 ), vec2( 12.9898, 78.233 ) ) ) * 43758.5453 ) );
totalEmissiveRadiance += vec3( 1.0, .42, .10 ) * lit_ * min( 1.0, uRattle.x * 40.0 ) * .9;
if ( uSlate.y > 0.0 ) {
  float d_ = uSlate.x + 3.2 * sin( vWP.x * .045 ) + 1.4 * sin( vWP.x * .13 + 1.0 ) - vWP.z - uSlate.z * .5;
  totalEmissiveRadiance += vec3( 1.0, .42, .10 ) * exp( - d_ * d_ / ( uSlate.z * uSlate.z * .07 ) ) * ( .12 + 3.4 * lit_ );
}
#else
if ( ! gl_FrontFacing ) {
  float rib_ = smoothstep( .07, .13, abs( fract( vWP.x * 1.25 ) - .5 ) ) * smoothstep( .03, .06, abs( vOpen.y - .55 ) );
  totalEmissiveRadiance += vec3( 1.0, .34, .07 ) * min( 1.0, vOpen.x * 2.0 ) * mix( .62, .05, vOpen.y ) * mix( .22, 1.0, rib_ );
}
#endif
`;

/** Teach the roof to open. Safe to call again: the second time it does nothing. Returns nothing to compile by itself. */
export function hinge(L) {
  if (L.id !== 'w4' || L.hinged || !L.meshes?.length) return [];
  L.hinged = true;
  for (const m of L.meshes) {
    if (!m.name.startsWith('slates/') || m.userData.mat === 'decal') continue;
    const under = m.userData.mat === 'iron';
    if (!under) m.geometry.setAttribute('aSlate', new THREE.BufferAttribute(plates(m.geometry), 4));
    patch(m.material, under);
    if (!under && L.G.engine.tier.shadow > 0) m.customDepthMaterial = depth();
  }
  return [];
}

function patch(m, under) {
  const was = m.onBeforeCompile;
  const key = m.customProgramCacheKey();
  m.onBeforeCompile = (s, r) => {
    was.call(m, s, r);
    s.uniforms.uSlate = uSlate;
    s.uniforms.uRattle = uRattle;
    if (under) s.fragmentShader = `#define UNDER\n${s.fragmentShader}`;
    else
      s.vertexShader = s.vertexShader
        .replace('#include <common>', `#include <common>\n${VERT_PARS}`)
        .replace('#include <beginnormal_vertex>', NORMAL)
        .replace('#include <begin_vertex>', VERT);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\nuniform vec4 uSlate; uniform vec2 uRattle;${under ? '' : ' varying vec2 vOpen;'}`)
      .replace('#include <emissivemap_fragment>', GLOW);
  };
  m.customProgramCacheKey = () => `${key}|slate${under ? 'under' : ''}`;
  if (!under) m.side = THREE.DoubleSide;
  m.needsUpdate = true;
}

/** Their shadows open and shut with them. */
function depth() {
  const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide });
  m.onBeforeCompile = (s) => {
    s.uniforms.uSlate = uSlate;
    s.uniforms.uRattle = uRattle;
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${VERT_PARS}`).replace('#include <begin_vertex>', VERT);
  };
  m.customProgramCacheKey = () => 'slate-depth';
  return m;
}

const CURTAIN_VERT = /* glsl */ `
uniform vec4 uSlate; uniform float uHigh; varying vec2 vP;
float hull( vec2 p ) {
  vec2 k = p / vec2( 62.0, 74.0 ); k *= k; k *= k;
  float d = max( 0.0, pow( k.x + k.y, .25 ) - 1.0 ) * 65.0;
  return - dot( p, p ) / 3400.0 - d * d / 160.0;
}
void main() {
  float x = position.x, z = uSlate.x + 3.2 * sin( x * .045 ) + 1.4 * sin( x * .13 + 1.0 ) - uSlate.z * .3 - position.y * 1.5;
  vP = position.xy;
  gl_Position = projectionMatrix * viewMatrix * vec4( x, hull( vec2( x, z ) ) + position.y * uHigh, z, 1.0 );
}`;
const CURTAIN_FRAG = /* glsl */ `
uniform vec4 uSlate; uniform float uTime; varying vec2 vP;
void main() {
  float x = vP.x, slit = .5 + .5 * sin( x * 2.3 + 3.0 * sin( x * .37 ) + uTime * 2.0 );
  slit = .25 + .75 * slit * ( .5 + .5 * sin( x * .71 - uTime * 3.1 + 1.7 * sin( x * .19 ) ) );
  float a = pow( max( 0.0, 1.0 - vP.y ), 2.6 ) * slit * smoothstep( ${HALF}.0, ${HALF - 24}.0, abs( x ) );
  gl_FragColor = vec4( vec3( 1.0, .46, .13 ) * a * uSlate.y * 1.5, 1.0 );
}`;
/** The light that gets out as it goes by: a low curtain all along the front, to be seen coming from the far end of the hull. */
export class Curtain {
  constructor(L) {
    const g = new THREE.PlaneGeometry(HALF * 2, 1, 88, 1).translate(0, 0.5, 0);
    this.u = { uSlate, uTime: { value: 0 }, uHigh: { value: 3 } };
    const m = new THREE.ShaderMaterial({
      name: 'curtain',
      uniforms: this.u,
      vertexShader: CURTAIN_VERT,
      fragmentShader: CURTAIN_FRAG,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });
    this.root = new THREE.Mesh(g, m);
    this.root.frustumCulled = false;
    this.root.visible = false;
    L.add(this);
  }
  /** How high it stands, in metres; 0 puts it out. */
  show(high) {
    this.root.visible = high > 0;
    this.u.uHigh.value = high;
  }
  update(dt) {
    if (this.root.visible) this.u.uTime.value += dt;
  }
  dispose() {
    this.root.geometry.dispose();
    this.root.material.dispose();
  }
}

/** For every vertex: the line its plate is hinged on, how freely it hangs and a number of its own, how high the hinge is, its middle. */
function plates(g) {
  const p = g.attributes.position.array;
  const n = g.attributes.normal.array;
  const uv = g.attributes.uv.array;
  const count = p.length / 3;
  const out = new Float32Array(count * 4);
  const row = new Int32Array(count);
  const rows = new Map();
  const flat = (i) => n[i * 4 + 1] > 23000;
  for (let i = 0; i < count; i++) {
    const [x, y, z] = [p[i * 3], p[i * 3 + 1], p[i * 3 + 2]];
    row[i] = -1;
    if (Math.abs(x) > HALF + 0.01 || Math.abs(z) > HALF + 0.01) continue;
    const at = (z + HALF) / ROW;
    const near = Math.round(at);
    // on the line between two rows: the lip and the lower edge belong to the row above, the upper edge to the row below
    const edge = Math.abs(at - near) < 0.004;
    const lip = n[i * 4 + 2] > 16000 || y - ground(x, z) > -0.035;
    row[i] = edge ? (lip ? near - 1 : near) : Math.floor(at);
    if (!flat(i)) continue;
    // a plate's own piece of the texture tells it from its neighbours
    const id = `${row[i]}/${Math.round((uv[i * 2] * 12 - x) * 50)}`;
    const k = rows.get(id);
    if (!k) rows.set(id, { row: row[i], a: x, c: x });
    else [k.a, k.c] = [Math.min(k.a, x), Math.max(k.c, x)];
  }
  const by = [];
  for (const k of rows.values()) (by[k.row] ||= []).push(k);
  for (const l of by) l?.sort((a, b) => a.a - b.a);
  for (let i = 0; i < count; i++) {
    if (row[i] < 0) continue;
    const x = p[i * 3];
    const k = by[row[i]]?.find((q) => x >= q.a - 0.012 && x <= q.c + 0.012);
    if (!k) continue;
    const z0 = row[i] * ROW - HALF;
    k.mid ??= (k.a + k.c) / 2;
    k.free ??= free(k.mid, z0 + ROW / 2, (k.c - k.a) / 2);
    k.rnd ??= Math.abs(Math.sin(k.mid * 12.9898 + z0 * 78.233) * 43758.5453) % 1;
    out.set([z0, Math.floor(k.free * 63) + k.rnd * 0.98, ground(k.mid, z0) - 0.08, k.mid], i * 4);
  }
  return out;
}

/** 0 for a plate with something standing on it: those are bolted down. half: half its width. */
function free(x, z, half) {
  const on = (px, pz, r = 0.3) => Math.abs(px - x) < half + r && Math.abs(pz - z) < ROW / 2 + r;
  if ([...LAMPS, ...AIR, ...SIGNS, ...MINES, ...AERIALS, PLATE].some((q) => on(q[0], q[1]))) return 0;
  for (const [px, pz, ry, len, , w = 1.8] of RIDGES) if (along(px, pz, ry, len, w, on)) return 0;
  for (const [px, pz, ry, w, , d = 3.4] of FINS) if (along(px, pz, ry, w, d, on)) return 0;
  return loose(x, z);
}
function along(px, pz, ry, len, wide, on) {
  const [c, s] = [Math.cos(ry), Math.sin(ry)];
  for (let t = -len / 2; t <= len / 2; t += 1) if (on(px + c * t, pz - s * t, wide / 2 + 0.2)) return true;
  return false;
}

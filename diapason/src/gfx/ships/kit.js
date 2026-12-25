// What the shipwrights share: a builder that remembers what is painted and what is bare, a material that wears it
// away accordingly, and a few shapes. Ship space is metres, -z is forward, y up, origin near the middle.
import * as THREE from 'three';
import { TAU, clamp } from '../../core/util.js';
import { ModelBuilder } from '../builder.js';
import { MOOD, mood } from '../backdrop/sky.js';

export const C = {
  bronze: 0xb07a42,
  brass: 0xdca650,
  gilt: 0xf0cb84,
  copper: 0xc2744a,
  cream: 0xd9caa6,
  bone: 0xd8caa8,
  bottle: 0x2b4e41,
  green: 0x2f6650,
  mustard: 0xd39a33,
  oxide: 0x833a28,
  oxblood: 0x642620,
  red: 0xb5301f,
  black: 0x1b1614,
  iron: 0x575049,
  steel: 0xa8a49a,
  walnut: 0x6e4327,
  leather: 0x74402a,
  rubber: 0x26221f,
  rope: 0xc9ab74,
  cork: 0xb98a58,
  indigo: 0x45436f,
  indigoLo: 0x2f2d4f,
  indigoHi: 0x5f5e92,
  wax: 0xa8322a,
  teal: 0x7fe8d4,
  warm: 0xffc27a,
};

// how a surface ages: 2 is paint over plate, 3 is bare metal; the fraction says how much. 4 is quilting; there the
// fraction is the size of a panel.
const AGES = { enamel: 2, plate: 2, hull: 2, steel: 3, brass: 3, iron: 3 };

/** A ModelBuilder that also takes `wear: 0..1` on painted and metal pieces, and `quilt: metres` on soft ones. */
export class ShipBuilder extends ModelBuilder {
  constructor(o = {}) {
    super(o);
    this.fine = o.fine !== false;
  }
  _ex4(mat, o) {
    super._ex4(mat, o);
    if (o.quilt) this._ex[3] = 4.02 + clamp((Math.log2(o.quilt) + 3) / 10) * 0.9;
    else if (AGES[mat] && o.wear !== 0) this._ex[3] = AGES[mat] + 0.02 + clamp(o.wear ?? 0.4) * 0.9;
  }
}

const AGE = /* glsl */ `
if ( vMat.w > 1.5 ) {
  float amt_ = clamp( ( fract( vMat.w ) - .02 ) / .9, 0.0, 1.0 ), k_ = uPlate.w; vec2 m_ = vSuv * .5 * k_;
    float px_ = max( length( fwidth( m_ ) ), 1e-5 );
  vec4 na_ = texture2D( uNoise, m_ * .083 + .3 ), nb_ = texture2D( uNoise, m_ * .41 ), nc_ = texture2D( uNoise, m_ * 1.9 ),
    ns_ = texture2D( uNoise, m_ * vec2( .9, .07 ) );
  float h_ = 0.0;
  if ( vMat.w < 2.95 ) {
    // sheets of plate, lapped and riveted, then painted by somebody who was in a hurry
    float row_ = floor( m_.y / uPlate.y ); vec2 q_ = vec2( m_.x + fract( sin( row_ * 12.9898 ) * 437.585 ) * uPlate.x, m_.y ),
      f_ = mod( q_, uPlate.xy ), e_ = min( f_, uPlate.xy - f_ );
    float d_ = min( e_.x, e_.y ), seam_ = ( 1.0 - smoothstep( .004, .004 + px_, d_ ) ) * min( 1.0, .012 / px_ ) * uPlate.z;
    vec2 r_ = vec2( mod( e_.x < e_.y ? f_.y : f_.x, .11 ) - .055, d_ - .034 );
      float riv_ = ( 1.0 - smoothstep( .010, .010 + px_, length( r_ ) ) ) * smoothstep( .05, .012, px_ ) * uPlate.z;
    // chips start at the edges of sheets and wherever hands and boots go; under the paint is red lead, under that is plate
    float edge_ = exp( -d_ * 22.0 ) * uPlate.z, rub_ = nc_.g * .46 + nb_.r * .30 + edge_ * .20 + na_.b * .22, lim_ = .98 - .235 * amt_;
    float chip_ = smoothstep( lim_, lim_ + .02, rub_ ), prime_ = smoothstep( lim_ - .05, lim_ - .025, rub_ );
    diffuseColor.rgb *= 1.0 - .42 * amt_ * smoothstep( .38, .82, ns_.r ) - .22 * na_.g - .30 * amt_ * edge_ * nb_.b; // streaks, and grime in the laps
    diffuseColor.rgb = mix( diffuseColor.rgb, vec3( .20, .062, .034 ), prime_ * .75 );
    diffuseColor.rgb = mix( diffuseColor.rgb, vec3( .30, .27, .24 ), chip_ ); metalnessFactor = mix( metalnessFactor, .7, chip_ );
      roughnessFactor = mix( roughnessFactor + .22 * nc_.b * amt_, .42, chip_ );
    diffuseColor.rgb *= ( 1.0 - .62 * seam_ ) * ( 1.0 + .10 * riv_ ); roughnessFactor = min( 1.0, roughnessFactor + seam_ * .3 );
    h_ = na_.b * .045 * amt_ + nb_.g * .008 * amt_ - seam_ * .004 + riv_ * .006 - chip_ * .0012; // dents come from the big one
  } else if ( vMat.w > 3.95 ) {
    // panels of felt, stuffed, no two from quite the same bolt, with somebody's stitches down every join
    float sz_ = exp2( amt_ * 10.0 - 3.0 ) * k_; vec2 p_ = m_ / sz_; float row_ = floor( p_.y ); p_.x += .5 * mod( row_, 2.0 );
    vec2 i_ = vec2( floor( p_.x ), row_ ), f_ = p_ - i_, e_ = min( f_, 1.0 - f_ ); float d_ = min( e_.x, e_.y ), q_ = px_ / sz_;
    vec2 v_ = fract( sin( vec2( dot( i_, vec2( 127.1, 311.7 ) ), dot( i_, vec2( 269.5, 183.3 ) ) ) ) * 43758.5453 );
    float seam_ = ( 1.0 - smoothstep( .018, .018 + q_, d_ ) ) * min( 1.0, .036 / q_ ), run_ = ( e_.x < e_.y ? f_.y : f_.x ) * 13.0;
    float st_ = smoothstep( .28, .34, abs( fract( run_ ) - .5 ) ) * ( 1.0 - smoothstep( .048, .048 + q_, d_ ) ) * smoothstep( .06, .02, q_ );
    diffuseColor.rgb *= ( .74 + .52 * v_.x ) * mix( vec3( 1.0 ), vec3( 1.22, .93, .98 ), v_.y ); diffuseColor.rgb *= .86 + .3 * nb_.r;
    diffuseColor.rgb = mix( diffuseColor.rgb * ( 1.0 - .6 * seam_ ), vec3( .62, .56, .44 ), st_ * .6 );
    h_ = sz_ * .085 * ( 1.0 - exp( -d_ * 8.0 ) ) * smoothstep( .30, .06, q_ ) + na_.b * sz_ * .03 + st_ * sz_ * .004;
  } else {
    float dull_ = smoothstep( .38, .78, nb_.r * .6 + na_.g * .4 ) * amt_;
    diffuseColor.rgb *= mix( vec3( 1.0 ), vec3( .50, .44, .40 ), dull_ );
      roughnessFactor = clamp( roughnessFactor + dull_ * .30 + ( nc_.r - .5 ) * .12, .06, 1.0 );
    h_ = na_.b * .018 * amt_ + nc_.r * .0007;
  }
  vec3 sx_ = dFdx( - vViewPosition ), sy_ = dFdy( - vViewPosition ), r1_ = cross( sy_, normal ), r2_ = cross( normal, sx_ );
    float det_ = dot( sx_, r1_ );
  h_ *= length( sx_ ) / max( length( dFdx( vOP ) ), 1e-9 ) / k_; vec3 g_ = sign( det_ ) * ( dFdx( h_ ) * r1_ + dFdy( h_ ) * r2_ );
    normal = normalize( abs( det_ ) * normal - g_ );
}
`;

// Dust between here and there takes on the colour of the cloud behind. Lamps carry a good deal further than paint does.
const HAZE = /* glsl */ `
if ( uHaze > 0.0 ) {
  float far_ = length( vViewPosition ) * uHaze, a_ = 1.0 - exp( -far_ * sqrt( far_ ) );
    vec3 dir_ = uToSky * inverseTransformDirection( normalize( -vViewPosition ), viewMatrix );
  gl_FragColor.rgb = mix( gl_FragColor.rgb, inMood( textureLod( tSky, dir_, 3.5 ).rgb ),
    a_ ) + totalEmissiveRadiance * ( exp( -far_ * .55 ) - ( 1.0 - a_ ) ) * step( .001, vMat.z );
}
`;

/** Out in the dust there is no such thing as a black shadow: whatever faces away from the sun still faces a bright cloud. */
export const cloudlight = (s) => {
  s.fragmentShader = s.fragmentShader.replace('vec3 bk_ = max( vec3( 0.0 ),', 'vec3 bk_ = max( uSH[0] * .34,');
};

/** The actor material, plus age. plate: [width, height] of a sheet in metres; scale shrinks the wear for very big ships. */
export function shipMaterial(G, u, o = {}) {
  const m = G.engine.mats.actor(u, { env: o.env, side: o.side });
  const inner = m.onBeforeCompile;
  const plate = { value: new THREE.Vector4(...(o.plate || [1.1, 0.62]), o.seams ?? 1, o.scale || 1) };
  const air = o.air; // { uHaze, uToSky, tSky }: only for things that will be seen through dust
  m.onBeforeCompile = (s, r) => {
    inner(s, r);
    cloudlight(s);
    s.uniforms.uPlate = plate;
    if (air) Object.assign(s.uniforms, air, { uMood: mood });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vSuv;').replace('#include <begin_vertex>',
      '#include <begin_vertex>\nvSuv = uv;');
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>\nvarying vec2 vSuv; uniform vec4 uPlate;
        ${air ? 'uniform float uHaze; uniform mat3 uToSky; uniform samplerCube tSky;' + MOOD : ''}`,
      )
      .replace('vMat.w > 0.01', '( vMat.w > .01 && vMat.w < 1.5 ) || vMat.w > 3.95')
      .replace('#include <clearcoat_normal_fragment_begin>', `${AGE}#include <clearcoat_normal_fragment_begin>`)
      .replace('#include <tonemapping_fragment>', `${air ? HAZE : ''}#include <tonemapping_fragment>`);
  };
  const key = m.customProgramCacheKey.bind(m);
  m.customProgramCacheKey = () => `${key()}|ship${air ? '|air' : ''}`;
  m.name = 'ship';
  return m;
}

// ---- shapes ------------------------------------------------------------------------------------------
const FWD = [-Math.PI / 2, 0, 0]; // stands a lathe up along -z
export const segs = (b, hi, lo) => (b.fine ? hi : (lo ?? Math.max(4, Math.round(hi * 0.42))));

/** Turned along the ship. profile: [[radius, forward], …], from the back to the front, about `at`. */
export function turn(b, mat, at, profile, o = {}) {
  b.lathe(mat, { crease: 0.55, vseg: 99, ...o, at, rot: FWD, profile, seg: o.seg || segs(b, 20) });
}
/** Turned the other way, so that a profile runs toward the stern. */
export function turnAft(b, mat, at, profile, o = {}) {
  b.lathe(mat, { crease: 0.55, vseg: 99, ...o, at, rot: [Math.PI / 2, 0, 0], profile, seg: o.seg || segs(b, 20) });
}
/** Round bar from a to b, optionally tapering. */
export function rod(b, mat, p, q, r, o = {}) {
  const d = [q[0] - p[0], q[1] - p[1], q[2] - p[2]];
  const l = Math.hypot(...d) || 1e-6;
  const r2 = o.r2 ?? r;
  // most rods end inside something; only stout ones get lids unless asked
  const lids = o.caps ?? r > 0.05;
  const profile = lids ? [[0, 0], [r, 0], [r2, l], [0, l]] : [[r, 0], [r2, l]];
  b.lathe(mat, { crease: 0.5, vseg: 99, ...o, at: p, rot: [Math.acos(clamp(d[1] / l, -1, 1)), Math.atan2(d[0], d[2]), 0], profile,
    seg: Math.min(o.seg || 7, b.fine ? 99 : 5) });
}
/** Box about its centre. */
export function block(b, mat, at, size, o = {}) {
  const { rx = 0, ry = 0, rz = 0, ...rest } = o;
  // a bevel is four fifths of a box; small things and far things go without
  const small = Math.min(...size);
  const bevel = b.fine && small > 0.07 * (o.unit || 1) ? (rest.bevel ?? Math.min(0.03, small * 0.22)) : 0;
  b.at({ x: at[0], y: at[1], z: at[2], rx, ry, rz }, () => b.box(mat, { ...rest, bevel, at: [0, -size[1] / 2, 0], size }));
}
export function ball(b, mat, at, r, o = {}) {
  const [seg, rings] = [o.seg || 12, o.rings || 7];
  b.sphere(mat, { ...o, seg: b.fine ? seg : Math.max(5, Math.ceil(seg * 0.6)), rings: b.fine ? rings : Math.max(3, Math.ceil(rings * 0.6)),
    at: [at[0], at[1] - r * (o.sy ?? 1), at[2]], r });
}
/** Ring about the ship's long axis, or any axis given as rot. */
export function ring(b, mat, at, R, r, o = {}) {
  b.torus(mat, { seg: segs(b, 28, 16), tubeSeg: segs(b, 8, 5), rot: FWD, ...o, at, R, r });
}
/** A pipe bent through points. */
export const pipe = (b, mat, path, r, o = {}) => b.tube(mat, { bend: r * 3, ...o, path, r, radial: Math.min(o.radial || 7, b.fine ? 99 : 4) });

/** A curve through points, for ropes and arms. */
export function curve(pts, n = 8) {
  const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)));
  return c.getPoints(n).map((p) => p.toArray());
}

/**
 * A hull skinned over cross-sections. sections: [z, y, halfWidth, up, down, squareness], bow first.
 * o.arc: [from, to] in turns, 0 at the keel, .25 to starboard, .5 at the top; leave it out for the whole way round.
 * o.warp(p, i, t) may push points about before the normals are worked out.
 */
export function skin(b, mat, sections, o = {}) {
  const sub = b.fine ? (o.sub ?? 3) : (o.subLo ?? 2);
  const S = [];
  const cr = (a, p, q, d, t) => 0.5 * (2 * p + (q - a) * t + (2 * a - 5 * p + 4 * q - d) * t * t + (3 * p - a - 3 * q + d) * t * t * t);
  for (let i = 0; i < sections.length - 1; i++) {
    const [a, p, q, d] = [sections[Math.max(0, i - 1)], sections[i], sections[i + 1], sections[Math.min(sections.length - 1, i + 2)]];
    for (let k = 0; k < sub; k++) S.push([0, 1, 2, 3, 4,
      5].map((c) => (o.straight ? (p[c] ?? 2) + ((q[c] ?? 2) - (p[c] ?? 2)) * (k / sub) : cr(a[c] ?? 2, p[c] ?? 2, q[c] ?? 2, d[c] ?? 2, k / sub))));
  }
  S.push(sections[sections.length - 1].map((v) => v));
  const [t0, t1] = o.arc || [0, 1];
  const n = o.n || segs(b, 28, 16);
  const P = S.map((s, i) => {
    const row = [];
    const e = 2 / Math.max(1.2, s[5] ?? 2);
    for (let k = 0; k <= n; k++) {
      const t = (t0 + ((t1 - t0) * k) / n) * TAU;
      const [cs, sn] = [-Math.cos(t), Math.sin(t)];
      const x = Math.sign(sn) * Math.pow(Math.abs(sn), e) * Math.max(0, s[2]);
      const y = Math.sign(cs) * Math.pow(Math.abs(cs), e) * Math.max(0, cs > 0 ? s[3] : s[4]);
      const p = [x, s[1] + y, s[0]];
      row.push(o.warp ? o.warp(p, i / (S.length - 1), k / n) || p : p);
    }
    return row;
  });
  const [pos, nor, uv, idx] = [[], [], [], []];
  const closed = t1 - t0 > 0.999;
  let run = 0;
  for (let i = 0; i < P.length; i++) {
    if (i) run += Math.hypot(P[i][n >> 1][0] - P[i - 1][n >> 1][0], P[i][n >> 1][1] - P[i - 1][n >> 1][1], P[i][n >> 1][2] - P[i - 1][n >> 1][2]);
    let round = 0;
    for (let k = 0; k <= n; k++) {
      const [A, B] = [P[Math.max(0, i - 1)][k], P[Math.min(P.length - 1, i + 1)][k]];
      const [Q, R] = [P[i][k ? k - 1 : closed ? n - 1 : 0], P[i][k < n ? k + 1 : closed ? 1 : n]];
      const g = [B[0] - A[0], B[1] - A[1], B[2] - A[2]];
      const h = [R[0] - Q[0], R[1] - Q[1], R[2] - Q[2]];
      let N = [h[1] * g[2] - h[2] * g[1], h[2] * g[0] - h[0] * g[2], h[0] * g[1] - h[1] * g[0]];
      const l = Math.hypot(...N);
      N = l > 1e-9 ? N.map((v) => v / l) : [0, 0, i ? 1 : -1];
      if (k) round += Math.hypot(P[i][k][0] - P[i][k - 1][0], P[i][k][1] - P[i][k - 1][1]);
      pos.push(...P[i][k]);
      nor.push(...N.map((v) => (o.inside ? -v : v)));
      uv.push(run, round);
    }
  }
  const w = n + 1;
  for (let i = 0; i < P.length - 1; i++)
    for (let k = 0; k < n; k++) {
      const a = i * w + k;
      if (o.inside) idx.push(a, a + w + 1, a + 1, a, a + w, a + w + 1);
      else idx.push(a, a + 1, a + w + 1, a, a + w + 1, a + w);
    }
  // flat ends
  for (const end of o.ends || []) {
    const row = P[end ? P.length - 1 : 0];
    const base = pos.length / 3;
    // half a hull is closed by half a lid: the middle of its open edge, not of its outline
    const c = closed ? row.reduce((s, p) => s.map((v, j) => v + p[j] / row.length), [0, 0, 0]) : row[0].map((v, j) => (v + row[n][j]) / 2);
    const nz = end ? 1 : -1;
    for (const p of [c, ...row]) {
      pos.push(...p);
      nor.push(0, 0, nz);
      uv.push(p[0], p[1]);
    }
    for (let k = 0; k < n; k++) end ? idx.push(base, base + 1 + k, base + 2 + k) : idx.push(base, base + 2 + k, base + 1 + k);
  }
  b.mesh(mat, { ...o, pos, nor, uv, idx });
  return { S, P };
}

/** Bolts, studs, lamps: fn(angle, x, y) called n times round a circle. */
export function around(n, r, fn, from = 0) {
  for (let i = 0; i < n; i++) {
    const a = from + (i / n) * TAU;
    fn(a, Math.sin(a) * r, Math.cos(a) * r, i);
  }
}
/** The same thing on both sides. s is -1 to port, 1 to starboard. */
export const both = (fn) => [-1, 1].forEach(fn);

/** Rope: a twisted-looking pipe, cheap. */
export function rope(b, pts, r = 0.018, o = {}) {
  pipe(b, 'cloth', curve(pts, segs(b, 8, 4)), r, { tint: C.rope, radial: 4, bend: 0, ...o });
}
/** A cork fender hung over the side. */
export function fender(b, x, y, z, s = 1, o = {}) {
  b.cyl('leather', { at: [x, y - 0.24 * s, z], r: 0.13 * s, h: 0.42 * s, tint: C.cork, bevel: 0.05, seg: segs(b, 10, 6), gloss: 1.7 });
  if (b.fine) for (const t of [0.09, 0.3]) b.torus('cloth',
    { at: [x, y - 0.24 * s + t * s, z], R: 0.13 * s, r: 0.014, seg: 10, tubeSeg: 3, tint: C.rope });
  if (o.up) rope(b, [[x, y + 0.18 * s, z], [x - Math.sign(x) * 0.04, y + o.up * 0.6, z], [x - Math.sign(x) * (o.in ?? 0.12), y + o.up, z]], 0.014);
}
/** Lamp with a brass shell, shining along -z unless turned. */
export function headlamp(b, at, r, o = {}) {
  b.at({ x: at[0], y: at[1], z: at[2], ry: o.ry || 0, rx: o.rx || 0 }, () => {
    turn(b, 'brass', [0, 0, r * 0.9], [[0, 0], [r * 0.4, r * 0.08], [r * 0.82, r * 0.45], [r * 1.0, r * 0.95], [r * 1.1, r * 1.0],
      [r * 1.1, r * 1.16], [r * 0.94, r * 1.16]], { tint: C.brass, seg: segs(b, 16, 9) });
    turn(b, 'glowing', [0, 0, -r * 0.2], [[r * 0.95, 0], [r * 0.6, r * 0.12], [0, r * 0.17]],
      { tint: o.tint || C.warm, power: o.power ?? 6, seg: segs(b, 16, 9) });
  });
}

/** Turn builder output into something to put in a scene. */
export function meshOf(b, mat, name) {
  const m = new THREE.Mesh(b.geometry(), mat);
  m.name = name;
  return m;
}
export { TAU, clamp };

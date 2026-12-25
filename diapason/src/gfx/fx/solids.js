// Small solid things: what gets knocked off (debris) and what gets thrown (the heads of moving shots).
// Every shape of a set sits in one geometry; each instance keeps the triangles of its own shape and folds the rest away.
import * as THREE from 'three';
import { ModelBuilder } from '../builder.js';
import { makeRng, TAU } from '../../core/util.js';

/** A lump with flat faces: a box whose corners have been knocked about. */
function lump(b, mat, sx, sy, sz, mess, seed, o = {}) {
  const r = makeRng(seed);
  const p = [];
  for (let i = 0; i < 8; i++) {
    const j = () => 1 + (r() * 2 - 1) * mess;
    p.push([(i & 1 ? 1 : -1) * sx * j(), (i & 2 ? 1 : -1) * sy * j(), (i & 4 ? 1 : -1) * sz * j()]);
  }
  const quads = [
    [1, 3, 7, 5],
    [0, 4, 6, 2],
    [2, 6, 7, 3],
    [0, 1, 5, 4],
    [4, 5, 7, 6],
    [0, 2, 3, 1],
  ];
  const pos = [];
  const nor = [];
  const idx = [];
  for (const q of quads)
    for (const f of [
      [q[0], q[1], q[2]],
      [q[0], q[2], q[3]],
    ]) {
      const [a, c, d] = f.map((i) => p[i]);
      const u = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
      const v = [d[0] - a[0], d[1] - a[1], d[2] - a[2]];
      const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      for (const w of [a, c, d]) {
        idx.push(pos.length / 3);
        pos.push(...w);
        nor.push(...n);
      }
    }
  b.mesh(mat, { pos, nor, idx, ...o });
}
/** A ribbon through points, seen from both sides. w: half width along `side`. */
function ribbon(b, mat, pts, w, o = {}) {
  const pos = [];
  const nor = [];
  const uv = [];
  const idx = [];
  pts.forEach((p, i) => {
    const a = pts[Math.max(0, i - 1)];
    const c = pts[Math.min(pts.length - 1, i + 1)];
    const t = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const s = p[3] || [0, 0, 1];
    const n = [t[1] * s[2] - t[2] * s[1], t[2] * s[0] - t[0] * s[2], t[0] * s[1] - t[1] * s[0]];
    const q = typeof w === 'function' ? w(i / (pts.length - 1)) : w;
    for (const e of [-1, 1]) {
      pos.push(p[0] + s[0] * q * e, p[1] + s[1] * q * e, p[2] + s[2] * q * e);
      nor.push(...n);
      uv.push(i / (pts.length - 1), e * 0.5 + 0.5);
    }
    if (i) idx.push(i * 2 - 2, i * 2, i * 2 - 1, i * 2 - 1, i * 2, i * 2 + 1);
  });
  b.mesh(mat, { pos, nor, idx, uv, rawUV: true, ...o });
}

/** What can be knocked off things. Each is about 1 unit across and lies flat with y up; `size` makes it metres. */
export const DEBRIS = {
  chunk: (b) => lump(b, 'plate', 0.42, 0.3, 0.36, 0.42, 3, { tint: 'white' }),
  chunk2: (b) => lump(b, 'plate', 0.5, 0.2, 0.3, 0.5, 8, { tint: 'white' }),
  flake: (b) => lump(b, 'enamel', 0.5, 0.05, 0.36, 0.45, 5, { tint: 'white' }),
  splinter: (b) => {
    lump(b, 'cloth', 1.0, 0.055, 0.07, 0.5, 2, { tint: 'white' });
    lump(b, 'cloth', 0.6, 0.04, 0.05, 0.6, 9, { tint: 'white', at: [0.2, 0.05, 0.05] });
  },
  // a greatcoat button: domed, rimmed, with three little pipes on it if you look
  button: (b) => {
    b.lathe('brass', {
      profile: [
        [0, 0],
        [0.44, 0],
        [0.5, 0.05],
        [0.5, 0.12],
        [0.42, 0.14],
        [0.36, 0.11],
        [0.2, 0.19],
        [0, 0.21],
      ],
      seg: 12,
    });
    for (const x of [-0.12, 0, 0.12]) b.box('brass', { at: [x, 0.17, 0.02], size: [0.06, 0.07, x ? 0.22 : 0.32], bevel: 0 });
  },
  screw: (b) => {
    b.cyl('steel', { at: [-0.5, 0, 0], rot: [0, 0, -Math.PI / 2], r: 0.24, r2: 0.2, h: 0.2, seg: 7, bevel: 0 });
    b.cyl('steel', { at: [-0.3, 0, 0], rot: [0, 0, -Math.PI / 2], r: 0.11, r2: 0.07, h: 0.8, seg: 5, bevel: 0 });
  },
  curl: (b) => {
    const p = [];
    for (let i = 0; i <= 15; i++) {
      const a = (i / 15) * TAU * 1.6;
      p.push([Math.cos(a) * 0.32, Math.sin(a) * 0.32 + 0.3, i * 0.045 - 0.34]);
    }
    ribbon(b, 'brass', p, (t) => 0.09 * Math.sin(Math.PI * (0.1 + t * 0.85)));
  },
  spring: (b) => {
    const p = [];
    for (let i = 0; i <= 30; i++) {
      const a = (i / 30) * TAU * 4;
      p.push([i / 30 - 0.5, Math.cos(a) * 0.2 + 0.2, Math.sin(a) * 0.2, [1, 0, 0]]);
    }
    ribbon(b, 'steel', p, 0.032);
  },
  shard: (b) => {
    const y = 0.03;
    b.extrude('glass', {
      rot: [-Math.PI / 2, 0, 0],
      shape: [
        [-0.5, -0.36],
        [0.56, -0.16],
        [-0.1, 0.52],
      ],
      d: y * 2,
      bevel: 0,
      tint: 'white',
    });
  },
  // a form, filled in: the printing is done in the shader
  paper: (b) => {
    const pos = [];
    const nor = [];
    const uv = [];
    const idx = [];
    for (let i = 0; i <= 5; i++)
      for (let j = 0; j <= 1; j++) {
        pos.push(j * 0.72 - 0.36, 0, i * 0.2 - 0.5);
        nor.push(0, 1, 0);
        uv.push(j, 1 - i / 5);
        if (i && j) idx.push(i * 2 - 2, i * 2, i * 2 - 1, i * 2 - 1, i * 2, i * 2 + 1);
      }
    b.mesh('enamel', { pos, nor, idx, uv, rawUV: true, tint: 'white', gloss: 2 });
  },
  // the oblong bit out of a punched card
  chad: (b) =>
    b.quad('enamel', {
      p: [
        [-0.5, 0, 0.26],
        [0.5, 0, 0.26],
        [0.5, 0, -0.26],
        [-0.5, 0, -0.26],
      ],
      nu: 1,
      nv: 1,
      uv01: [0, 0, 1, 1],
      tint: 'white',
    }),
  tuft: (b) => {
    const r = makeRng(77);
    lump(b, 'felt', 0.3, 0.2, 0.26, 0.4, 21, { tint: 'white', at: [0, 0.14, 0] });
    for (let k = 0; k < 5; k++) {
      const a = r() * TAU;
      const p = [];
      for (let i = 0; i <= 3; i++)
        p.push([
          Math.cos(a + i * 0.4) * (0.14 + i * 0.13),
          0.14 + Math.sin(i * 0.9 + k) * 0.12,
          Math.sin(a + i * 0.4) * (0.14 + i * 0.13),
          [0, 1, 0],
        ]);
      ribbon(b, 'felt', p, (t) => 0.07 * (1.1 - t), { tint: 'white' });
    }
  },
  cork: (b) => b.cyl('cloth', { at: [0, -0.3, 0], r: 0.26, r2: 0.32, h: 0.66, seg: 7, bevel: 0.05, tint: 'white' }),
  // a piano key, snapped off short
  key: (b) => {
    b.box('walnut', { at: [0, 0, 0], size: [1.1, 0.13, 0.2], bevel: 0, tint: 'ochre' });
    b.box('enamel', { at: [0, 0.13, 0], size: [1.12, 0.035, 0.21], bevel: 0, tint: 'ivory', gloss: 0.5 });
  },
  cog: (b) => {
    b.lathe('brass', {
      profile: [
        [0.14, 0],
        [0.4, 0],
        [0.4, 0.12],
        [0.14, 0.12],
      ],
      seg: 10,
    });
    for (let i = 0; i < 10; i++)
      b.box('brass', {
        at: [Math.sin((i / 10) * TAU) * 0.44, 0.01, Math.cos((i / 10) * TAU) * 0.44],
        ry: (i / 10) * TAU,
        size: [0.13, 0.1, 0.14],
        bevel: 0,
      });
  },
};
export const DEBRIS_ID = Object.fromEntries(Object.keys(DEBRIS).map((n, i) => [n, i]));

/** What is thrown. Metres; travelling along -z. */
export const HEADS = {
  // the bell-caster's shot: a hoop of bronze with a turned lip, bent about by the shader as it rings
  hoop: (b) => {
    const p = [];
    for (let i = 0; i <= 9; i++) {
      const a = -Math.PI / 2 + (i / 9) * TAU;
      p.push([1 + Math.cos(a) * 0.15, Math.sin(a) * 0.2]);
    }
    b.lathe('brass', { rot: [Math.PI / 2, 0, 0], profile: p, seg: 30, crease: 1.6, tint: 0xf0a060 });
    b.lathe('brass', {
      rot: [Math.PI / 2, 0, 0],
      profile: [
        [1.12, -0.07],
        [1.2, 0],
        [1.12, 0.07],
      ],
      seg: 30,
    });
  },
  // the bob out of a bell, thrown like a hammer
  clapper: (b) => {
    b.lathe('brass', {
      rot: [Math.PI / 2, 0, 0],
      profile: [
        [0, -0.5],
        [0.24, -0.47],
        [0.4, -0.3],
        [0.44, -0.08],
        [0.34, 0.14],
        [0.16, 0.3],
        [0.12, 0.62],
      ],
      seg: 14,
    });
    b.lathe('iron', {
      rot: [Math.PI / 2, 0, 0],
      profile: [
        [0.13, 0.6],
        [0.13, 0.95],
        [0.08, 1.0],
        [0, 1.0],
      ],
      seg: 8,
      tint: 'ink',
    });
    b.lathe('glowing', {
      rot: [Math.PI / 2, 0, 0],
      profile: [
        [0.452, -0.13],
        [0.462, -0.08],
        [0.452, -0.03],
      ],
      seg: 14,
      tint: 0xffc060,
      power: 5,
    });
    b.torus('steel', { at: [0, 0, 1.1], rot: [0, 0, Math.PI / 2], R: 0.13, r: 0.035, tubeSeg: 5, seg: 10 });
  },
  // a metronome's shot: lacquered disc, brass tyre, one slot cut in it so you can see it spin
  disc: (b) => {
    b.lathe('enamel', {
      arc: [0.35, TAU],
      profile: [
        [0.16, -0.08],
        [0.82, -0.05],
        [0.82, 0.05],
        [0.16, 0.08],
      ],
      seg: 26,
      tint: 0x8c1408,
      gloss: 0.3,
    });
    b.lathe('brass', {
      arc: [0.35, TAU],
      profile: [
        [0.5, 0.062],
        [0.53, 0.085],
        [0.59, 0.083],
        [0.61, 0.058],
      ],
      seg: 26,
    });
    b.lathe('glowing', {
      arc: [0.35, TAU],
      profile: [
        [0.82, -0.08],
        [1, -0.02],
        [1, 0.02],
        [0.82, 0.08],
      ],
      seg: 26,
      tint: 0xff4a18,
      power: 2.4,
    });
    b.lathe('brass', {
      profile: [
        [0, -0.14],
        [0.2, -0.11],
        [0.2, 0.11],
        [0, 0.14],
      ],
      seg: 10,
    });
  },
  // mortar shell: a stubby lacquered organ pipe with fins
  shell: (b) => {
    b.lathe('enamel', {
      rot: [Math.PI / 2, 0, 0],
      profile: [
        [0, -1.1],
        [0.2, -0.95],
        [0.42, -0.55],
        [0.46, 0],
        [0.38, 0.5],
        [0.2, 0.72],
      ],
      seg: 12,
      tint: 0xa8301c,
      gloss: 0.4,
    });
    b.lathe('brass', {
      rot: [Math.PI / 2, 0, 0],
      profile: [
        [0.462, -0.2],
        [0.5, -0.12],
        [0.5, 0.02],
        [0.462, 0.1],
      ],
      seg: 12,
    });
    b.lathe('glowing', {
      rot: [Math.PI / 2, 0, 0],
      profile: [
        [0.21, 0.72],
        [0.17, 0.8],
        [0, 0.78],
      ],
      seg: 10,
      tint: 0xff8a3c,
      power: 9,
    });
    for (let i = 0; i < 4; i++) b.box('iron', { rot: [0, 0, (i / 4) * TAU], at: [0, 0, 0.62], size: [0.05, 0.62, 0.42], bevel: 0, tint: 'ink' });
  },
  // a slow mine: quilted felt, stitched in lunes, one teal eye
  pod: (b) => {
    b.sphere('felt', { at: [0, -0.9, 0], r: 0.9, rings: 11, seg: 18, tint: 'feltdark' });
    for (let i = 0; i < 4; i++)
      b.torus('felt', { rot: [Math.PI / 2, (i / 4) * Math.PI, 0], R: 0.895, r: 0.032, tubeSeg: 3, seg: 20, tint: 0x55557c });
    // buttons where the seams meet, top and bottom
    for (const s of [1, -1]) b.sphere('felt', { at: [0, s * 0.9 - 0.12, 0], r: 0.12, rings: 4, seg: 8, tint: 0x6a6a92 });
    b.lathe('brass', {
      at: [0, 0, -0.8],
      rot: [-Math.PI / 2, 0, 0],
      profile: [
        [0.38, 0],
        [0.38, 0.09],
        [0.33, 0.13],
        [0.24, 0.12],
      ],
      seg: 18,
    });
    // the eye: a dark lens with a bright ring round its edge
    b.lathe('glowing', {
      at: [0, 0, -0.9],
      rot: [-Math.PI / 2, 0, 0],
      profile: [
        [0.25, 0],
        [0.17, 0.05],
        [0.13, 0.055],
      ],
      seg: 18,
      tint: 0x3ff0d0,
      power: 3.4,
    });
    b.lathe('enamel', {
      at: [0, 0, -0.9],
      rot: [-Math.PI / 2, 0, 0],
      profile: [
        [0.13, 0.05],
        [0.07, 0.08],
        [0, 0.085],
      ],
      seg: 14,
      tint: 0x0a1a20,
      gloss: 0.2,
    });
  },
  // one of the Grand's notes: a solid bar of light
  bar: (b) => {
    b.box('glowing', { at: [0, -0.5, 0], size: [1, 1, 1.8], bevel: 0.16, tint: 0xffc070, power: 2.6 });
    b.box('glowing', { at: [0, -0.3, 0], size: [1.06, 0.6, 1.5], bevel: 0.05, tint: 0xfff0d0, power: 3.4 });
    for (const s of [-1, 1]) b.box('brass', { at: [0, -0.58, s * 0.94], size: [1.16, 1.16, 0.1], bevel: 0.04 });
  },
  // the turret's bolt and anything else big and solid
  slug: (b) => {
    b.lathe('glowing', {
      rot: [Math.PI / 2, 0, 0],
      profile: [
        [0, -1.6],
        [0.2, -1.3],
        [0.3, -0.7],
        [0.24, 0.3],
        [0.1, 1.2],
        [0, 1.6],
      ],
      seg: 10,
      tint: 0xffc878,
      power: 4,
    });
    b.torus('brass', { at: [0, 0, -0.5], rot: [Math.PI / 2, 0, 0], R: 0.42, r: 0.05, tubeSeg: 5, seg: 14 });
  },
};
export const HEADS_ID = Object.fromEntries(Object.keys(HEADS).map((n, i) => [n, i]));

/** Build a set of shapes into one geometry; attribute `aShape` says which triangles are whose. */
export function mergeShapes(set) {
  const parts = Object.values(set).map((build) => {
    const b = new ModelBuilder({ detail: 0 });
    build(b);
    return b.geometry();
  });
  const n = parts.reduce((s, g) => s + g.attributes.position.count, 0);
  const pos = new Float32Array(n * 3);
  const nor = new Int16Array(n * 4);
  const uv = new Float32Array(n * 2);
  const col = new Uint8Array(n * 4);
  const mat = new Float32Array(n * 4);
  const shape = new Float32Array(n);
  const idx = [];
  let v = 0;
  parts.forEach((g, i) => {
    const a = g.attributes;
    pos.set(a.position.array, v * 3);
    nor.set(a.normal.array, v * 4);
    uv.set(a.uv.array, v * 2);
    col.set(a.color.array, v * 4);
    mat.set(a.aMat.array, v * 4);
    shape.fill(i, v, v + a.position.count);
    for (const k of g.index.array) idx.push(k + v);
    v += a.position.count;
    g.dispose();
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 4, true));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.BufferAttribute(col, 4, true));
  g.setAttribute('aMat', new THREE.BufferAttribute(mat, 4));
  g.setAttribute('aShape', new THREE.BufferAttribute(shape, 1));
  g.setIndex(new THREE.BufferAttribute(new Uint16Array(idx), 1));
  return g;
}

/** Light for small things: the room's light from above and below, one lamp to glint in, and whatever glows. */
export const SOLID_FRAG = /* glsl */ `
uniform vec4 uFog;
varying vec3 vN, vV, vTint;
varying vec4 vMat;
varying vec2 vUv;
flat varying vec4 vHi, vLo;
float hash2( vec2 p ) { return fract( sin( dot( p, vec2( 127.1, 311.7 ) ) ) * 43758.5453 ); }
/** A form from Accounts: ruled lines, a heading, a stamp. */
vec3 printed( vec2 p, float seed ) {
  vec3 c = vec3( 0.76, 0.68, 0.53 );
  // the frame round the form: without it a loose sheet disappears against a cream floor
  vec2 q = min( p, 1.0 - p );
  c *= mix( 0.42, 1.0, smoothstep( 0.02, 0.032, min( q.x, q.y * 1.4 ) ) );
  float row = floor( p.y * 15.0 ), f = fract( p.y * 15.0 );
  float ink = step( 0.32, f ) * step( f, 0.68 ) * step( 0.1, p.x ) * step( p.x, 0.25 + 0.65 * hash2( vec2( row, seed ) ) );
  ink *= step( 0.3, hash2( vec2( floor( p.x * 26.0 ), row + seed ) ) );
  ink *= step( row, 11.0 ) * step( 1.0, row );
  float head = step( 0.86, p.y ) * step( p.y, 0.93 ) * step( 0.1, p.x ) * step( p.x, 0.62 );
  c = mix( c, vec3( 0.07, 0.06, 0.06 ), max( ink * 0.75, head ) );
  float st = abs( length( ( p - vec2( 0.72, 0.2 ) ) * vec2( 0.72, 1.0 ) ) - 0.10 );
  return mix( c, vec3( 0.45, 0.05, 0.03 ), smoothstep( 0.02, 0.012, st ) * 0.8 );
}
void main() {
  vec3 n = normalize( vN ) * ( gl_FrontFacing ? 1.0 : -1.0 ), v = normalize( vV );
  float rough = vMat.x, metal = vMat.y;
  vec3 alb = vTint;
  if ( vMat.w < -0.5 ) alb *= printed( vUv, vHi.w );
  vec3 amb = mix( vLo.rgb, vHi.rgb, n.y * 0.5 + 0.5 );
  vec3 r = reflect( -v, n );
  float lamp = pow( max( 0.0, dot( r, vec3( 0.36, 0.86, 0.36 ) ) ), mix( 70.0, 5.0, rough ) ) * mix( 7.0, 0.3, rough );
  float band = smoothstep( 0.05, 0.3, r.y ) * smoothstep( 0.62, 0.35, r.y );
  vec3 env = mix( vLo.rgb * 0.35, vHi.rgb * 1.1, smoothstep( -0.25, 0.5, r.y ) ) + vHi.rgb * ( lamp + band * 0.6 );
  float fr = pow( 1.0 - clamp( dot( n, v ), 0.0, 1.0 ), 4.0 );
  vec3 spec = mix( vec3( 0.045 ), alb, metal );
  vec3 c = alb * ( 1.0 - metal ) * amb + ( spec + ( 1.0 - spec ) * fr * ( 1.0 - rough ) * 0.8 ) * env * ( 1.0 - rough * 0.75 );
  c += alb * vMat.z * ( 0.55 + 0.45 * max( dot( n, v ), 0.0 ) );
  gl_FragColor = vec4( mix( c, uFog.rgb, vLo.w ), 1.0 );
}`;

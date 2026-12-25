// Everything on the strobe that is printed or lit: the ring with FLAT and SHARP on it, the plate with the string's name, the
// number on the hub, and the slotted disc itself.
import * as THREE from 'three';
import { TAU } from '../../core/util.js';
import { R } from './shapes.js';

const INK = '#231d17';
const PAPER = '#f1e8d2';
const GREEN = '#1f4a3f';
const BONE = '#ece2c9';
const SIGN = 'Federo, "Gill Sans", sans-serif';
const PLAIN = '"Sofia Sans Semi Condensed", "Arial Narrow", sans-serif';

/** One canvas for all of it: the ring in the left half, the plate top right, the hub bottom right. */
const W = 1024;
const H = 512;
const PX = 1240; // texels to a metre on the ring

/** was: a face printed before, to print over. */
export function printFace(plate, number, was) {
  const c = was?.image || document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d');
  g.fillStyle = PAPER;
  g.fillRect(0, 0, W, H);
  ring(g);
  sign(g, plate);
  hub(g, number);
  if (was) {
    was.needsUpdate = true;
    return was;
  }
  const t = new THREE.CanvasTexture(c);
  t.onUpdate = () => (c.width = c.height = 1); // the card has it now, and to print over it everything is drawn afresh
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  t.name = 'strobe face';
  return t;
}

function ring(g) {
  g.save();
  g.translate(256, 256);
  const at = (deg, r, fn) => {
    g.save();
    g.rotate((deg * Math.PI) / 180);
    g.translate(0, -r * PX);
    fn();
    g.restore();
  };
  g.strokeStyle = g.fillStyle = INK;
  for (const [r, w] of [[0.1725, 1.6], [0.1985, 2.4]]) {
    g.lineWidth = w;
    g.beginPath();
    g.arc(0, 0, r * PX, 0, TAU);
    g.stroke();
  }
  // a tick for every ten degrees, longer every thirty; none under the words
  for (let d = 0; d < 360; d += 5) {
    const a = d > 180 ? d - 360 : d;
    if (Math.abs(Math.abs(a) - 62) < 24 || Math.abs(a) > 146 || Math.abs(a) < 11) continue;
    const big = d % 30 === 0;
    at(d, 0.1725, () => g.fillRect(big ? -1.8 : -0.9, -(big ? 15 : 9), big ? 3.6 : 1.8, big ? 15 : 9));
  }
  const words = (text, deg, size, font, step, r = 0.1845) => {
    g.font = `${size}px ${font}`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    const n = text.length;
    [...text].forEach((ch, i) => at(deg + (i - (n - 1) / 2) * step, r, () => g.fillText(ch, 0, 1)));
  };
  words('FLAT', -62, 31, SIGN, 7.4);
  words('SHARP', 62, 31, SIGN, 7.2);
  // arrow heads: which way the pattern runs
  for (const s of [-1, 1])
    at(s * 84, 0.1845, () => {
      g.beginPath();
      g.moveTo(s * 9, 0);
      g.lineTo(-s * 5, -8);
      g.lineTo(-s * 5, 8);
      g.fill();
    });
  // the maker, along the bottom, the right way up
  g.font = `600 15px ${PLAIN}`;
  const maker = 'STRINGWORKS · DIAPASON · STANDS STILL WHEN TRUE';
  [...maker].forEach((ch, i) => {
    const d = 180 - (i - (maker.length - 1) / 2) * 1.62;
    g.save();
    g.rotate((d * Math.PI) / 180);
    g.translate(0, -0.1855 * PX);
    g.rotate(Math.PI);
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(ch, 0, 0);
    g.restore();
  });
  g.restore();
}

/** Bottle-green enamel with a bone line round it, like every other plate on the station. */
function sign(g, text) {
  const x = 520;
  const w = 496;
  const h = 148;
  g.fillStyle = GREEN;
  g.fillRect(512, 0, 512, 160);
  g.strokeStyle = BONE;
  g.lineWidth = 5;
  g.strokeRect(x + 12, 6 + 10, w - 24, h - 20);
  g.fillStyle = BONE;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  let s = 84;
  g.font = `${s}px ${SIGN}`;
  const wide = g.measureText(text).width;
  s *= Math.min(1, (w - 76) / Math.max(1, wide));
  g.font = `${s}px ${SIGN}`;
  g.fillText(text, x + w / 2, 6 + h / 2 + s * 0.04);
  g.lineWidth = s * 0.03;
  g.strokeText(text, x + w / 2, 6 + h / 2 + s * 0.04);
}

function hub(g, text) {
  const x = 640;
  const y = 340;
  g.fillStyle = GREEN;
  g.fillRect(512, 212, 256, 256);
  g.strokeStyle = BONE;
  g.lineWidth = 6;
  g.beginPath();
  g.arc(x, y, 106, 0, TAU);
  g.stroke();
  g.fillStyle = BONE;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  const t = String(text ?? '');
  if (t) {
    let s = 170;
    g.font = `${s}px ${SIGN}`;
    s *= Math.min(1, 148 / g.measureText(t).width);
    g.font = `${s}px ${SIGN}`;
    g.lineWidth = s * 0.03;
    g.fillText(t, x, y + s * 0.05);
    g.strokeText(t, x, y + s * 0.05);
    return;
  }
  // no number: the note on its line
  g.fillRect(x - 78, y - 5, 156, 10);
  g.beginPath();
  g.ellipse(x, y, 34, 25, -0.32, 0, TAU);
  g.fill();
  g.fillRect(x + 25, y - 72, 9, 70);
}

/** Flat ring, disc or plate that shows one part of that canvas. */
export function printed(b) {
  const quad = (pos, uv, nor = [0, 0, 1]) => {
    const n = pos.length / 3;
    const idx = [];
    for (let i = 0; i < n / 2 - 1; i++) idx.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3);
    b.mesh('enamel', { tint: 0xffffff, gloss: 0.7, finish: false, pos, uv, nor: Array.from({ length: n }, () => nor).flat(), idx, rawUV: true });
  };
  const ringAt = (r0, r1, z, cx, cy, px, lift = 0) => {
    const pos = [];
    const uv = [];
    const n = 64;
    for (let i = 0; i <= n; i++) {
      const a = -(TAU * i) / n;
      const s = Math.sin(a);
      const c = Math.cos(a);
      for (const r of [r1, r0]) {
        pos.push(s * r, c * r, z + (r === r1 ? lift : 0));
        uv.push((cx + s * r * px) / W, 1 - (cy - c * r * px) / H);
      }
    }
    quad(pos, uv);
  };
  ringAt(0.1702, 0.202, 0.0135, 256, 256, PX, 0.003);
  ringAt(0.0001, 0.0402, 0.0146, 640, 340, 113 / 0.0402);
}
/** The name plate, a little hollow so it catches the light. w, h in metres; origin in the middle. */
export function plate(b, w = 0.226, h = 0.068) {
  const pos = [];
  const uv = [];
  const nor = [];
  const idx = [];
  const n = 8;
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const a = (t - 0.5) * 0.5;
    for (const s of [1, -1]) {
      pos.push(Math.sin(a) * (w / 2 / Math.sin(0.25)), (s * h) / 2, (Math.cos(a) - 1) * (w / 2 / Math.sin(0.25)) * 0.35);
      nor.push(Math.sin(a) * 0.35, 0, 1);
      uv.push((520 + 496 * t) / W, 1 - (s > 0 ? 6 : 154) / H);
    }
    if (i) idx.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2, i * 2 - 1, i * 2 + 1);
  }
  b.mesh('enamel', { tint: 0xffffff, gloss: 0.7, finish: false, pos, uv, nor, idx, rawUV: true });
}

// ---- the disc -------------------------------------------------------------------------------------------------------
/** Slots in each ring, from the outside in. */
export const SLOTS = [48, 36, 24, 16];

const VERT = /* glsl */ `
varying vec2 vP; varying vec3 vV;
void main() {
  vP = position.xy / ${R.disc.toFixed(4)}; vec4 mv = modelViewMatrix * vec4( position, 1.0 );
  vV = -mv.xyz; gl_Position = projectionMatrix * mv;
}`;
// A square wave seen through a moving shutter: the box filter of the pattern, worked out exactly. The same sum smooths the
// edges when a slot is only a few pixels wide.
const FRAG = /* glsl */ `
uniform vec4 uTurn, uSmear, uRing, uTrue; uniform vec3 uWarm, uIvory, uRoom; uniform float uLamp, uTime;
uniform sampler2D uNoise;
varying vec2 vP; varying vec3 vV;
float sum( float x ) { return floor( x ) * .5 + min( fract( x ), .5 ); }
float slot( float x, float w ) { return ( sum( x + w * .5 ) - sum( x - w * .5 ) ) / w; }
float gap( float r, float a, float b, float s ) { return smoothstep( a - s, a + s, r ) * smoothstep( b + s, b - s, r ); }
void main() {
  float r = length( vP ), px = fwidth( r ) * .75;
  float a = atan( vP.x, vP.y ) / 6.2831853;
  // which ring: radii as fractions of the disc
  vec4 lo = vec4( ${[0.1395, 0.1115, 0.0795, 0.0515].map((v) => (v / R.disc).toFixed(4)).join(', ')} );
  vec4 hi = vec4( ${[0.1635, 0.1355, 0.1035, 0.0755].map((v) => (v / R.disc).toFixed(4)).join(', ')} );
  vec4 N = vec4( ${SLOTS.map((v) => v.toFixed(1)).join(', ')} );
  vec4 on = step( lo - .012, vec4( r ) ) * step( vec4( r ), hi + .012 );
  float n = dot( on, N ), turn = dot( on, uTurn ), smear = dot( on, uSmear ), lit = dot( on, uRing ), ok = dot( on, uTrue );
  float inside = dot( on, vec4( gap( r, lo.x, hi.x, px ), gap( r, lo.y, hi.y, px ), gap( r, lo.z, hi.z, px ), gap( r, lo.w, hi.w, px ) ) );
  float foot = max( .02, n * px / ( 6.2831853 * max( r, .05 ) ) );
  float x = a * n - turn;
  float w = max( foot, smear );
  float open = slot( x, w ) * inside;
  // the thickness of the plate: the near edge of a slot catches the light, the far edge hides some of it
  float edge = ( slot( x + .05, max( foot, .03 ) + smear ) - slot( x - .05, max( foot, .03 ) + smear ) ) * inside;
  // opal glass behind it, with the lamp nearer the top
  vec4 cloud = texture2D( uNoise, vP * .55 + vec2( .1, uTime * .01 ) );
  float glass = ( .72 + .42 * cloud.r ) * ( 1.06 - .22 * r + .16 * vP.y );
  vec3 light = mix( uWarm, uIvory, ok ) * glass * uLamp * lit;
  // blued steel round the slots: a turned finish and a broad sheen from the room
  vec2 q = vP / max( r, .01 );
  vec3 v = normalize( vV );
  float sheen = pow( max( 0.0, 1.0 - abs( dot( q, normalize( v.xy + vec2( .25, .6 ) ) ) ) ), 5.0 );
  float turned = .8 + .4 * texture2D( uNoise, vec2( r * 9.0, .5 ) ).g;
  vec3 plate = uRoom * vec3( .055, .062, .07 ) * turned * ( 1.0 + 3.2 * sheen );
  plate += light * ( .012 + .035 * max( 0.0, edge ) );
  vec3 c = mix( plate, light, open );
  c += light * .16 * max( 0.0, edge ) * ( 1.0 - open );
  c *= 1.0 - .35 * max( 0.0, - edge ) * open;
  gl_FragColor = vec4( c, 1.0 );
}`;

/** The slotted disc. Set turn (in slots), smear, ring (brightness) and still (0 amber, 1 ivory) for each ring. */
export function discMaterial(mats, room) {
  return new THREE.ShaderMaterial({
    name: 'strobe',
    vertexShader: VERT,
    fragmentShader: FRAG,
    uniforms: {
      uTurn: { value: new THREE.Vector4() },
      uSmear: { value: new THREE.Vector4(0.02, 0.02, 0.02, 0.02) },
      uRing: { value: new THREE.Vector4(1, 1, 1, 1) },
      uTrue: { value: new THREE.Vector4() },
      uWarm: { value: new THREE.Color(1.0, 0.5, 0.17) },
      uIvory: { value: new THREE.Color(1.0, 0.8, 0.5) },
      uRoom: { value: room },
      uLamp: { value: 1 },
      uTime: mats.time,
      uNoise: mats.noise,
    },
  });
}

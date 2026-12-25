// The String round, off the duty board: "Tune as many as you can before the kettle boils."
// Eight practice strings on a carousel come round to one stand. The kettle is the clock, and it is a real kettle: it steams, it
// rattles, it whistles. A clean string takes it off the heat for a moment. Nobody has ever been round twice. Nobody admits it.
import * as THREE from 'three';
import { ModelBuilder } from '../../gfx/builder.js';
import { gunMaterial } from '../../gfx/guns/rig.js';
import { clamp, Spring, TAU } from '../../core/util.js';
import { Cable } from './cable.js';
import { C, part, rod } from './shapes.js';
import { ready, standStrobe } from './rigs.js';
import { noteFor } from './voice.js';

const N = 8;
const R = 1.3; // from the post to a string
const LOW = 0.42;
const TOP = 1.84;
const THICK = [0.118, 0.104, 0.092, 0.081, 0.071, 0.062, 0.054, 0.047];
const KETTLE = 90; // seconds to boil
const CLEAN = 4; // seconds given back for a clean string; less each time
// The test pilot tunes 15 to 17 in one kettle; a person who has done it a few times, seven or eight.
const MEDALS = [['Gold', 10], ['Silver', 7], ['Bronze', 4]]; // prettier-ignore

/** The two wheels, the post between them and what the strings are made fast to. Turns. */
function wheels(b) {
  const lap = { seg: 56, crease: 0.5 };
  for (const [y, tint] of [[0.17, 'oxide'], [TOP + 0.05, 'bottle']]) {
    b.lathe('enamel', { ...lap, tint, at: [0, y, 0], profile: [[R - 0.13, 0], [R + 0.17, 0], [R + 0.2, 0.025], [R + 0.2, 0.135], [R + 0.17, 0.16], [R - 0.13, 0.16], [R - 0.13, 0]] }); // prettier-ignore
    b.lathe('brass', { ...lap, at: [0, y + 0.012, 0], profile: [[R + 0.2, 0], [R + 0.212, 0.008], [R + 0.212, 0.02], [R + 0.2, 0.028]] });
    b.lathe('brass', { ...lap, at: [0, y + 0.12, 0], profile: [[R + 0.2, 0], [R + 0.212, 0.008], [R + 0.212, 0.02], [R + 0.2, 0.028]] });
    b.lathe('iron', { at: [0, y - 0.03, 0], tint: 'ink', seg: 22, crease: 0.5, profile: [[0.24, 0], [0.24, 0.05], [0.2, 0.07], [0.2, 0.15], [0.24, 0.17], [0.24, 0.22], [0.1, 0.24]] }); // prettier-ignore
    for (let i = 0; i < N; i++)
      b.at({ ry: (TAU * (i + 0.5)) / N }, () => {
        b.box('enamel', { at: [0, y + 0.045, (R + 0.06) / 2], size: [0.085, 0.075, R - 0.3], tint, bevel: 0.016 });
      });
  }
  b.lathe('iron', { tint: 'ink', seg: 20, crease: 0.4, profile: [[0.1, 0.1], [0.1, 0.5], [0.085, 0.55], [0.085, 1.0], [0.11, 1.03], [0.11, 1.09], [0.085, 1.12], [0.085, TOP]] }); // prettier-ignore
  b.lathe('brass', { at: [0, TOP + 0.24, 0], seg: 20, crease: 0.6, profile: [[0.12, 0], [0.13, 0.03], [0.09, 0.07], [0.03, 0.1], [0.045, 0.14], [0.03, 0.18], [0, 0.19]] }); // prettier-ignore
  for (let i = 0; i < N; i++)
    b.at({ ry: (TAU * i) / N }, () => {
      const r = THICK[i] * 1.5 + 0.022;
      const cup = [[r + 0.03, 0], [r + 0.03, 0.03], [r + 0.008, 0.045], [r + 0.008, 0.1], [r + 0.016, 0.11], [r + 0.016, 0.125], [r - 0.01, 0.14]]; // prettier-ignore
      b.lathe('brass', { at: [0, 0.33, R], seg: 20, crease: 0.5, profile: cup });
      b.lathe('brass', { at: [0, TOP + 0.05, R], rot: [Math.PI, 0, 0], seg: 20, crease: 0.5, profile: cup });
      b.cyl('brass', { at: [0, TOP + 0.21, R], r: 0.022, h: 0.035, seg: 12, bevel: 0.006 });
    });
}
/** The ring it stands on. Does not turn. */
function base(b) {
  b.lathe('iron', { tint: 'soot', seg: 56, crease: 0.4,
    profile: [[R - 0.28, 0], [R - 0.28, 0.07], [R + 0.2, 0.07], [R + 0.24, 0.05], [R + 0.26, 0]] });
  b.lathe('iron', { tint: 'soot', seg: 24, crease: 0.4, profile: [[0.42, 0], [0.42, 0.05], [0.3, 0.08], [0.16, 0.1], [0.13, 0.17]] });
  for (let i = 0; i < 6; i++)
    b.at({ ry: (TAU * (i + 0.25)) / 6 }, () => {
      b.box('iron', { at: [0, 0.04, R - 0.03], size: [0.16, 0.06, 0.16], tint: 'ink', bevel: 0.012 });
      b.cyl('brass', { at: [0, 0.12, R - 0.1], rot: [Math.PI / 2, 0, 0], r: 0.048, h: 0.14, seg: 16, bevel: 0.01 });
    });
}
/** Numbers for the edge of the lower wheel. */
function numbers() {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 128;
  const g = c.getContext('2d');
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  for (let i = 0; i < N; i++) {
    g.fillStyle = '#1f4a3f';
    g.fillRect(i * 128, 0, 128, 128);
    g.strokeStyle = g.fillStyle = '#ece2c9';
    g.lineWidth = 5;
    g.strokeRect(i * 128 + 9, 9, 110, 110);
    g.font = '88px Federo, "Gill Sans", sans-serif';
    g.fillText(String(i + 1), i * 128 + 64, 68);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
/** Enamel, chipped, somebody's. It sits on a ring of its own beside the stand. */
function kettle(b) {
  const o = { seg: 36, crease: 0.9 };
  b.lathe('enamel', { ...o, tint: C.oxide, profile: [[0.02, 0], [0.098, 0.002], [0.108, 0.012], [0.112, 0.05], [0.104, 0.092], [0.082, 0.126], [0.058, 0.138], [0.056, 0.144]] }); // prettier-ignore
  b.lathe('enamel', { ...o, tint: 0x15120f, at: [0, 0.012, 0], profile: [[0.109, 0], [0.1125, 0.004], [0.1125, 0.01], [0.112, 0.014]] });
  b.tube('enamel', { path: [[0.092, 0.05, 0], [0.142, 0.072, 0], [0.16, 0.128, 0], [0.186, 0.142, 0]], r: 0.0135, tint: C.oxide, bend: 0.03, radial: 12, seg: 0.02 }); // prettier-ignore
  for (const s of [-1, 1]) rod(b, 'steel', [s * 0.074, 0.118, 0], [s * 0.07, 0.196, 0], 0.0042, { n: 8, tint: C.nickel });
  b.tube('walnut', { path: [[-0.07, 0.196, 0], [-0.035, 0.216, 0], [0.035, 0.216, 0], [0.07, 0.196, 0]],
    r: 0.0105, bend: 0.03, radial: 12, seg: 0.02 });
}
const lid = (b) => {
  b.lathe('enamel', { tint: C.oxide, seg: 28, crease: 0.9,
    profile: [[0.057, 0], [0.059, 0.004], [0.05, 0.014], [0.02, 0.021], [0.008, 0.022], [0.008, 0.028]] });
  b.sphere('walnut', { at: [0, 0.026, 0], r: 0.0125, seg: 14, rings: 10 });
};
/** Spirit stove on a brass stalk. */
function stove(b) {
  b.lathe('iron', { tint: 'soot', seg: 28, crease: 0.4, profile: [[0.17, 0], [0.17, 0.02], [0.13, 0.034], [0.04, 0.06], [0.03, 0.1]] });
  b.lathe('brass', { at: [0, 0.1, 0], seg: 18, crease: 0.6, profile: [[0.024, 0], [0.03, 0.01], [0.02, 0.03], [0.018, 0.62], [0.03, 0.64], [0.05, 0.655], [0.052, 0.7], [0.02, 0.712], [0, 0.712]] }); // prettier-ignore
  b.lathe('iron', { at: [0, 0.875, 0], tint: 'soot', seg: 32, crease: 0.5, profile: [[0.096, 0], [0.116, 0], [0.116, 0.012], [0.096, 0.012], [0.096, 0]] });
  for (let i = 0; i < 3; i++) {
    const a = (TAU * i) / 3 + 0.4;
    rod(b, 'brass', [Math.cos(a) * 0.045, 0.775, Math.sin(a) * 0.045],
      [Math.cos(a) * 0.105, 0.878, Math.sin(a) * 0.105], 0.0055, { n: 10, tint: C.brass });
  }
}

const v = new THREE.Vector3();
const col = new THREE.Color();

export class Carousel {
  /** at: the mark of the stand. The string in front of it is 1.9 m ahead. */
  constructor(L, m) {
    this.L = L;
    this.mark = m;
    const G = L.G;
    const { mats } = G.engine;
    this.root = new THREE.Group();
    this.root.name = 'carousel';
    this.root.position.set(m.x, m.y, m.z);
    this.root.rotation.y = m.yaw;
    this.u = mats.actorUniforms();
    this.skin = mats.actor(this.u, { weave: false });
    this.fine = gunMaterial(mats, this.u);
    this.geos = [];
    const add = (build, parent, mat = this.skin) => {
      const b = new ModelBuilder();
      build(b);
      const mesh = new THREE.Mesh(b.geometry(), mat);
      this.geos.push(mesh.geometry);
      parent.add(mesh);
      return mesh;
    };
    this.turn = new THREE.Group();
    const mid = new THREE.Group();
    mid.position.z = -1.9 - R;
    this.root.add(mid);
    mid.add(this.turn);
    add(base, mid);
    add(wheels, this.turn);
    this.art = numbers();
    this.paper = mats.actor(this.u, { weave: false });
    this.paper.map = this.art;
    add((b) => this._plates(b), this.turn, this.paper);
    L.scene.add(this.root);
    this.root.updateMatrixWorld(true);
    this.list = THICK.map((r, i) => {
      const a = (TAU * i) / N;
      const size = { r, up: TOP + 0.12, down: -LOW, node: LOW, roof: TOP, waves: 2 };
      const look = { bare: true, wire: i < 4 ? 0xc07a48 : 0xc9c4b8 };
      const c = new Cable(L, { at: [Math.sin(a) * R, 0, Math.cos(a) * R], ry: a, parent: this.turn, ...size, ...look });
      L.add(c);
      return { cable: c, n: i + 1, hz: noteFor(i + 1) };
    });
    // a lamp over each, lit when it is done
    const globe = new THREE.SphereGeometry(0.034, 16, 12);
    this.geos.push(globe);
    this.bulb = new THREE.MeshBasicMaterial();
    this.lamps = new THREE.InstancedMesh(globe, this.bulb, N);
    const M = new THREE.Matrix4();
    for (let i = 0; i < N; i++) {
      const a = (TAU * i) / N;
      this.lamps.setMatrixAt(i, M.makeTranslation(Math.sin(a) * R, TOP + 0.275, Math.cos(a) * R));
      this.lamps.setColorAt(i, col.setRGB(0.09, 0.075, 0.055));
    }
    this.turn.add(this.lamps);
    // the kettle
    this.pot = new THREE.Group();
    this.pot.position.set(-0.47, 0, -1.0);
    this.pot.rotation.y = 0.5;
    this.root.add(this.pot);
    const piece = (key, build, y) => {
      const mesh = new THREE.Mesh(part(key, build, 0.006), this.fine);
      mesh.position.y = y;
      this.pot.add(mesh);
      return mesh;
    };
    piece('stove', stove, 0);
    this.body = piece('kettle', kettle, 0.888);
    this.lid = new THREE.Mesh(part('kettle lid', lid, 0.004), this.fine);
    this.lid.position.y = 0.142;
    this.body.add(this.lid);
    this.flame = new THREE.Mesh(new THREE.ConeGeometry(0.034, 0.07, 12, 1, true).translate(0, 0.035, 0), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.35, 0.8, 2.2), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); // prettier-ignore
    this.flame.position.y = 0.812;
    this.pot.add(this.flame);
    this.geos.push(this.flame.geometry);
    this.strobe = standStrobe(L, { at: [m.x, m.y, m.z], ry: m.yaw, plate: 'STRING ROUND', number: 1, x: 0.36 });
    this.swing = new Spring(46, 8.6);
    this.at = 0;
    this.wait = 0;
    this.reset();
    this._light();
    ready(L, this.root);
    L.carousel = this;
  }
  _plates(b) {
    const w = 0.13;
    const pos = [];
    const uv = [];
    const nor = [];
    const idx = [];
    for (let i = 0; i < N; i++) {
      const a = (TAU * i) / N;
      const s = Math.sin(a);
      const c = Math.cos(a);
      const k = i * 4;
      for (const [x, y] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) {
        pos.push(s * (R + 0.216) + c * x * (w / 2), 0.185 + y * w, c * (R + 0.216) - s * x * (w / 2));
        nor.push(s, 0, c);
        uv.push((i + (x + 1) / 2) / N, y);
      }
      idx.push(k, k + 1, k + 2, k, k + 2, k + 3);
    }
    b.mesh('enamel', { tint: 0xffffff, rawUV: true, pos, uv, nor, idx });
  }
  _light() {
    this.wait = 0.4;
    v.set(0.5, 1.5, -1).applyMatrix4(this.root.matrixWorld);
    this.L.light?.(this.u, v.x, v.y, v.z);
    const env = this.L.cellAt?.(v.x, v.y, v.z)?.env;
    if (env && !this.lit) for (const m of [this.skin, this.fine, this.paper]) m.envMap = env;
    this.lit = true;
  }

  // ---- the round itself ---------------------------------------------------------------------------------------
  reset(sec = KETTLE) {
    this.sec = this.left = sec;
    this.score = 0;
    this.clean = 0;
    this.over = false;
    this.going = false;
    this.used = 0;
  }
  get now() {
    return this.list[this.at % N];
  }
  /** Has the next string come to rest in front of the stand? */
  get still() {
    return Math.abs(this.swing.x - this.swing.target) < 0.006 && Math.abs(this.swing.v) < 0.05;
  }
  next() {
    this.at++;
    this.swing.target = (-TAU * this.at) / N;
    this.L.G.audio.play?.('lever', { vol: 0.6, rate: 0.75 });
    this.rolling = true;
  }
  /** One more. */
  scored(r) {
    this.score++;
    const i = this.at % N;
    if (r.perfect) {
      const more = Math.max(1, CLEAN - Math.floor(this.clean / 3));
      this.clean++;
      this.left = Math.min(this.sec + 15, this.left + more);
      this.off = 1.2;
      this.L.G.hud.toast?.(`Clean. The kettle waits ${more} second${more > 1 ? 's' : ''}.`, { icon: 'ring', sec: 1.6 });
    }
    this.lamps.setColorAt(i, r.perfect ? col.setRGB(3.4, 2.3, 1.05) : col.setRGB(1.5, 0.95, 0.42));
    this.lamps.instanceColor.needsUpdate = true;
  }
  update(dt) {
    if ((this.wait -= dt) <= 0) this._light();
    const G = this.L.G;
    const was = this.swing.x;
    this.turn.rotation.y = this.swing.step(dt);
    if (this.rolling) {
      const k = TAU / 40;
      if (Math.floor(was / k) !== Math.floor(this.swing.x / k)) G.audio.play?.('crank', { vol: 0.28, rate: 0.6 });
      if (this.still) {
        this.rolling = false;
        G.audio.play?.('lift_stop', { vol: 0.35, rate: 1.5 });
        G.input.rumble?.(0.4, 0.2, 90);
      }
    }
    this._boil(dt, G);
  }
  _boil(dt, G) {
    this.off = Math.max(0, (this.off || 0) - dt);
    const heat = this.over ? 1 : clamp(1 - this.left / this.sec);
    this.flame.scale.setScalar((this.off > 0 ? 0.25 : 0.8) + 0.12 * Math.sin(G.time * 31));
    if (this.going && !this.over) {
      this.left -= dt;
      this.used += dt;
      G.hud.timer?.('Kettle', Math.max(0, this.left));
      G.hud.gauge?.('strings', { label: 'True', text: String(this.score), value: clamp(this.score / MEDALS[0][1]), icon: 'ring' });
      if (this.left <= 0) {
        this.over = true;
        G.audio.at?.('kettle', this.spout(v), { vol: 1.2, range: 50 });
        G.audio.play?.('steam', { vol: 0.5 });
      }
    }
    // it begins to sing long before it boils
    const rattle = this.over ? 1 : clamp((heat - 0.8) / 0.2);
    const t = G.time;
    this.lid.position.y = 0.142 + rattle * 0.006 * Math.abs(Math.sin(t * 27)) + (this.over ? 0.012 * Math.abs(Math.sin(t * 19)) : 0);
    this.lid.rotation.z = rattle * 0.09 * Math.sin(t * 23);
    this.body.rotation.z = rattle * 0.012 * Math.sin(t * 41);
    this.puff = (this.puff ?? 0) - dt * (this.going ? 0.5 + heat * heat * 9 : 0.4);
    if (this.puff <= 0) {
      this.puff = 1;
      this.spout(v);
      G.fx?.smoke?.(v, { n: 1, size: 0.05 + 0.09 * heat, life: 0.7 + heat, rise: 0.5 + heat, soft: true, alpha: 0.2 + 0.3 * heat, color: 0xf3ead6 });
    }
  }
  spout(out) {
    return this.body.localToWorld(out.set(0.2, 0.155, 0));
  }
  dispose() {
    this.root.removeFromParent();
    for (const g of this.geos) g.dispose();
    for (const m of [this.skin, this.fine, this.paper, this.bulb, this.flame.material]) m.dispose();
    this.lamps.dispose();
    this.art.dispose();
    if (this.L.carousel === this) this.L.carousel = null;
  }
}

/**
 * The whole job. marks: the mark of the stand (or a list, of which the first is used): 5 m of clear floor ahead of it, for the
 * carousel. o: { seconds (90), difficulty steps by itself }. Ends in S.jobDone().
 */
export async function stringRound(S, L, marks, o = {}) {
  const at = Array.isArray(marks) ? marks[0] : marks;
  const m = typeof at === 'string' ? L.marks.get(at) : at;
  const c = L.carousel || placeRound(L, m);
  c.reset(o.seconds || KETTLE);
  // time to look at it and read the rules; the clock starts with the first string
  S.hint('Tune as many as you can before the kettle boils. Clean work, never past true, keeps it waiting.', 5);
  await S.wait(3);
  await S.mode('tuning', { at: m, string: c.now.n, round: c, partials: 1, quick: true, reach: 1.9 });
  const n = c.score;
  const medal = MEDALS.find(([, k]) => n >= k)?.[0];
  const pay = n * 3 + c.clean * 2 + (medal === 'Gold' ? 25 : medal === 'Silver' ? 12 : medal === 'Bronze' ? 5 : 0);
  await S.jobDone({
    key: 'strings',
    title: 'String round',
    score: n,
    unit: n === 1 ? 'string' : 'strings',
    pay,
    medal,
    lines: [
      ['Clean, never past true', c.clean],
      ['Seconds a string', n ? (c.used / n).toFixed(1) : 'None'],
      ['The kettle', 'Boiled'],
    ],
  });
  return { score: n, clean: c.clean, medal };
}
/** In setup(), if you like, so that it is there when the lights come up. */
export function placeRound(L, at) {
  const m = typeof at === 'string' ? L.marks.get(at) : at;
  const c = new Carousel(L, m);
  L.add(c);
  return c;
}

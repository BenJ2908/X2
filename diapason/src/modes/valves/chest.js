// A wind-chest: the walnut cabinet, the board inside it, and everything on the board that moves.
//
// It is an ordinary thing in a level. Hang one in setup() and it stands there with its louvred cover shut, lit from inside;
// give it to the mode as o.cabinet and the mode works on it; afterwards it stays as it was left, with the wind running.
// See src/modes/valves.js for the options.
import * as THREE from 'three';
import { ModelBuilder } from '../../gfx/builder.js';
import { clamp, lerp, damp, approach, smooth, Spring, makeRng, hashStr } from '../../core/util.js';
import { Board, SHAPES, DX, DY, rotate, opposite } from './board.js';
import * as P from './parts.js';
import { Wind } from './wind.js';
import { Shade } from './shade.js';
import * as print from './print.js';

const { PITCH, AXIS, DIAL_Z } = P;
const Q = Math.PI / 2;
const BACK = 0.08; // from the wall to the green panel
const FLOOR = 1.03; // from the floor to the lowest edge of the board
const LEAF_OPEN = 1.92;

/** Tunings of the pipes on the lid, as rates of a note that sounds A at 220. Together they are F major over the station's A. */
export const CHORD = [[0.7937], [0.7937, 1.1892], [0.7937, 1, 1.1892], [0.7937, 1, 1.1892, 1.5874], [0.5946, 0.7937, 1, 1.1892, 1.5874]];
/** The wind plays its way along the pipes: F G A C D, and up. */
const STEPS = [0.7937, 0.8909, 1, 1.1892, 1.3348, 1.5874, 1.7818, 2, 2.3784, 2.6697, 3.1748, 3.5636, 4];
const NOTES = [
  'This one sticks.\nHit it.',
  'Tighten to taste.',
  'If it whistles\nit is not finished.',
  'Not that one.',
  'Frog is staff.\nDo not feed.',
  'Left it better\nthan I found it.\nFound it worse.',
];
const NAMES = ['NORTH\nTRUNK', 'GALLERY\nLAMPS', 'LIFT\nNINE', 'CANTEEN\nHOIST', 'TOWEL\nPRESS'];
const OTHERS = ['LAVATORIES', 'TEA URN', 'TARPAULINS', 'BARBER', 'CHOIR\nSTORES'];

const _m = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _e = new THREE.Euler();
const _p = new THREE.Vector3();
const _s = new THREE.Vector3(1, 1, 1);
const _c = new THREE.Color();

/** Measurements round a board, in the board's own frame. */
function measure(b) {
  const X = (b.w * PITCH) / 2;
  const Y = (b.h * PITCH) / 2;
  return {
    x0: -X - 0.27,
    x1: X + 0.25,
    y0: -Y - 0.09,
    y1: Y + 0.34,
    front: 0.24,
    depth: 0.24 + BACK,
    lamp: 0.175,
    dialR: 0.058,
    dialY: 0.108,
    spill: 0.088,
    X,
    Y,
  };
}

export class Chest {
  /** See the head of src/modes/valves.js for the options. */
  constructor(L, o = {}) {
    this.L = L;
    this.G = L.G;
    this.o = o;
    const hard = this.G.save?.data?.difficulty ?? 1;
    this.mark = o.mark ?? [0.7, 0.9, 0.9][hard] ?? 0.9; // pressure that counts as enough
    this.seed = typeof o.seed === 'string' ? hashStr(o.seed) : (o.seed ?? 1);
    this.board = new Board({ size: [4, 3], outlets: 1, blanks: 0.3, ...o, seed: this.seed });
    this.D = measure(this.board);
    this.rng = makeRng(this.seed + 77);
    this.t = 0;
    this.open = new Spring(38, 8.5, o.open ? 1 : 0);
    this.live = false; // does the wind move? (yes, once somebody has opened it)
    this.wheel = new Spring(30, 6);
    this.jolt = 0;
    this.joy = 0;
    this.solved = false;
    this.breath = 0;
    this.on = {}; // the mode listens here: seat(i), stiff(i), fill(i), outlet(k, fed), leak(k, fed)
    this.root = new THREE.Group();
    this._place(o);
    this._materials();
    this._build();
    this._wire();
    this.update(0);
    L.add(this);
    this._solid(o);
    this._warm();
  }

  // ---- making it --------------------------------------------------------------------------------------------------
  _place(o) {
    const at = o.at || [0, 0, 0];
    const D = this.D;
    this.mid = (D.x0 + D.x1) / 2;
    this.root.position.fromArray(at);
    this.root.rotation.y = o.ry || 0;
    this.face = new THREE.Group(); // the board's own frame
    this.face.position.set(-this.mid, FLOOR + D.Y + (o.lift || 0), BACK);
    this.root.add(this.face);
    this.root.updateMatrixWorld(true);
    this.home = this.root.position.clone();
    this.top = this.face.position.y + D.y1 + 0.145;
    this.width = D.x1 - D.x0 + 0.19;
  }
  /** Nobody walks through it. */
  _solid(o) {
    const a = o.ry || 0;
    const c = Math.cos(a);
    const s = Math.sin(a);
    const h = this.face.position.y + this.D.y1 + 0.14;
    const p = this.home;
    this.col = this.L.phys?.addDynamic?.({
      type: 'box',
      c: [p.x + s * 0.16, p.y + h / 2, p.z + c * 0.16],
      h: [this.width / 2, h / 2, 0.16],
      ax: [
        [c, 0, -s],
        [0, 1, 0],
        [s, 0, c],
      ],
      surf: 'wood',
    });
    // where a hand would reach for the cover: S.use({ at: chest.front, label: 'Open the wind-chest' })
    this.front = { x: p.x + s * 0.4, y: p.y + 1.35, z: p.z + c * 0.4 };
  }
  /** A point of the board in the world. */
  point(x, y, z, out = new THREE.Vector3()) {
    return out.set(x, y, z).applyMatrix4(this.face.matrixWorld);
  }
  /** Middle of a place on the board, in the board's frame. */
  px(i) {
    return ((i % this.board.w) - (this.board.w - 1) / 2) * PITCH;
  }
  py(i) {
    return (((i / this.board.w) | 0) - (this.board.h - 1) / 2) * PITCH;
  }
  _materials() {
    const mats = this.G.engine.mats;
    this.uIn = mats.actorUniforms(); // under its own lamp
    this.uOut = mats.actorUniforms(); // in the light of the room
    this.brass = mats.actor(this.uIn, { weave: false });
    this.metal = mats.actor(this.uOut, { weave: false });
    this.wood = mats.actor(this.uOut, { weave: false });
    this.wood.map = mats.gen.get('walnut').map;
    this.paper = mats.actor(this.uIn, { weave: false });
    this.wind = new Wind(mats.time);
    this.junk = [this.brass, this.metal, this.wood, this.paper];
  }
  _mesh(geometry, mat, parent = this.root) {
    const m = new THREE.Mesh(geometry, mat);
    parent.add(m);
    return m;
  }
  /** n copies of one geometry in the board's frame. */
  _many(geometry, n, mat = this.brass) {
    const m = new THREE.InstancedMesh(geometry, mat, Math.max(1, n));
    m.count = n;
    m.frustumCulled = false;
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    for (let i = 0; i < n; i++) m.setColorAt(i, _c.setScalar(1));
    this.face.add(m);
    return m;
  }
  _build() {
    const { board: B, D, face } = this;
    const mid = this.mid;
    const y = this.face.position.y;
    const C = { ...D, x0: D.x0 - mid, x1: D.x1 - mid, y0: y + D.y0, y1: y + D.y1, mainY: y + this.py(B.source.cell) };
    this._mesh(bake(P.inside(B, D), D, B, this), this.brass, face);
    // the cabinet
    const tile = this.G.engine.mats.tileOf('walnut');
    const wood = new ModelBuilder({ tileOf: () => tile });
    P.carcass(wood, C);
    this._mesh(wood.geometry(), this.wood);
    const rates = CHORD[clamp(B.outs.length, 1, CHORD.length) - 1];
    this.notes = B.outs.map((q, k) => rates[k % rates.length]);
    const tall = (r) => clamp(0.44 / r, 0.2, 0.78);
    this.pipes = B.outs.map((q, k) => ({ x: this.px(q.cell) - mid, h: tall(this.notes[k]), r: 0.021 + 0.011 / this.notes[k] }));
    const fix = new ModelBuilder();
    P.fixings(fix, C, this.pipes);
    this._mesh(fix.geometry(), this.metal);
    this.leaves = [1, -1].map((s) => {
      const g = new THREE.Group();
      const w = (D.x1 - D.x0) / 2 - 0.002;
      const h = D.y1 - D.y0 - 0.006;
      g.position.set(s > 0 ? C.x0 : C.x1, C.y0 + 0.003, D.depth - 0.004);
      const a = new ModelBuilder({ tileOf: () => tile });
      P.leaf(a, w, h, s);
      const b = new ModelBuilder();
      P.leafMetal(b, w, h, s);
      this._mesh(a.geometry(), this.wood, g);
      this._mesh(b.geometry(), this.metal, g);
      this.root.add(g);
      return { g, s };
    });
    const big = new Set(this.face.children);
    this._fittings();
    this._instruments();
    this._drain();
    this._printing();
    this.small = this.face.children.filter((m) => !big.has(m));
  }
  _fittings() {
    const B = this.board;
    this.shade = new Shade(this, B);
    const kinds = new Map();
    this.fits = B.cells.map((c) => {
      const f = {
        c,
        i: c.i,
        x: this.px(c.i),
        y: this.py(c.i),
        spin: new Spring(460, 27, c.rot * Q),
        lift: 0,
        glow: 0,
        shake: 0,
        seated: true,
        dirty: true,
        depth: 0,
      };
      if (c.shape !== 'blank') {
        const key = `${c.shape}${c.way ? ' way' : ''}${c.rust ? ' rust' : ''}`;
        if (!kinds.has(key)) kinds.set(key, []);
        kinds.get(key).push(f);
      }
      return f;
    });
    const glass = new Map();
    for (const [key, list] of kinds) {
      const [shape] = key.split(' ');
      const rusty = key.includes('rust');
      const mesh = this._many(key.includes('way') ? P.oneWay(rusty) : P.fitting(shape, rusty), list.length);
      list.forEach((f, k) => {
        f.mesh = mesh;
        f.k = k;
        if (!glass.has(shape)) glass.set(shape, []);
        glass.get(shape).push(f);
      });
    }
    for (const [shape, list] of glass) {
      const m = this.wind.add(shape, list.length, this.face);
      list.forEach((f, k) => {
        f.glass = m;
        f.g = k;
      });
    }
    // glass that never turns: the main, the risers, the spills
    const n = 1 + B.outs.length + B.leaks.length;
    this.fixed = this.wind.add('pipe', n, this.face);
    const { X, Y, x0, dialY, dialR, spill } = this.D;
    const sy = this.py(B.source.cell);
    const put = (k, x, y, side, len, fat = 1) => {
      _q.setFromEuler(_e.set(0, 0, -side * Q));
      this.fixed.setMatrixAt(k, _m.compose(_p.set(x, y, AXIS), _q, _s.set(fat, len, fat)));
    };
    put(0, x0 + 0.022, sy, 1, -X - x0 - 0.068, 0.0343 / 0.0265);
    B.outs.forEach((q, k) => put(1 + k, this.px(q.cell), Y + 0.022, 0, dialY - dialR - 0.012));
    B.leaks.forEach((q, k) =>
      put(1 + B.outs.length + k, q.side === 1 ? X + 0.021 : this.px(q.cell), q.side === 1 ? this.py(q.cell) : Y + 0.021, q.side, spill - 0.038),
    );
    _s.set(1, 1, 1);
    this.fixed.instanceMatrix.needsUpdate = true;
    const cracked = this.fits.filter((f) => f.c.crack);
    if (cracked.length) {
      this.tape = this._many(P.bandage(), cracked.length);
      cracked.forEach((f, k) => (f.tape = k));
    }
  }
  _instruments() {
    const { board: B, D } = this;
    const sy = this.py(B.source.cell);
    this.wheelMesh = this._mesh(P.handWheel(), this.brass, this.face);
    this.wheelMesh.position.set((-D.X + D.x0) / 2, sy, AXIS + 0.081);
    // dials: one for every outlet, one for the main, and perhaps a clock
    this.dials = B.outs.map((q) => ({ x: this.px(q.cell), y: D.Y + D.dialY, r: D.dialR, q }));
    this.mainDial = { x: (-D.X + D.x0) / 2 - 0.01, y: sy + 0.155, r: 0.062, main: true };
    this.dials.push(this.mainDial);
    for (const d of this.dials) d.hand = new Spring(70, 7.5, 0);
    if (this.o.clock) this.clock = { x: this.mainDial.x, y: sy + 0.155 + 0.17, r: 0.074, left: 1 };
    const n = this.dials.length + (this.clock ? 1 : 0);
    this.needles = this._many(P.needle(), n);
    const b = new ModelBuilder();
    for (const d of [this.mainDial, this.clock]) if (d) b.at({ x: d.x, y: d.y, z: DIAL_Z - 0.0242 }, () => bracket(b, d));
    if (this.clock) bell(b, this.clock);
    this._mesh(b.geometry(), this.brass, this.face);
    if (B.leaks.length) this.lids = this._many(P.lid(), B.leaks.length);
    for (const q of B.leaks) q.lid = new Spring(90, 5, 0);
  }
  _drain() {
    const D = this.D;
    this.frog = {
      at: [D.x1 - 0.1, D.y0 + 0.002, 0.15],
      ry: -0.32,
      wet: 0,
      blink: 3,
      lid: 0,
      look: [0, 0],
      to: [0, 0],
      hop: new Spring(180, 11),
      drop: null,
    };
    const f = this.frog;
    f.root = new THREE.Group();
    f.root.position.fromArray(f.at);
    f.root.rotation.y = f.ry;
    this.face.add(f.root);
    f.body = this._mesh(P.frog(), this.brass, f.root);
    f.eyes = new THREE.InstancedMesh(P.frogEye(), this.brass, 2);
    f.lids = new THREE.InstancedMesh(P.frogLid(), this.brass, 2);
    f.root.add(f.eyes, f.lids);
    const g = new THREE.SphereGeometry(0.0042, 8, 6);
    f.water = new THREE.Mesh(g, this.G.engine.mats.actor(this.uIn, { weave: false }));
    dress(g, [0.5, 0.75, 0.72], [0.05, 0.4, 0, 0]);
    f.water.visible = false;
    this.junk.push(f.water.material);
    this.face.add(f.water);
  }
  _printing() {
    const { board: B, D, o } = this;
    const S = (this.sheet = new print.Sheet(1024));
    const b = new ModelBuilder();
    const quad = (name, x, y, z, w, h, tilt = 0) =>
      b.at({ x, y, z, rz: tilt }, () =>
        b.quad('enamel', {
          p: [
            [-w / 2, -h / 2, 0],
            [w / 2, -h / 2, 0],
            [w / 2, h / 2, 0],
            [-w / 2, h / 2, 0],
          ],
          uv01: S.uv(name),
          nu: 1,
          nv: 1,
          tint: 'white',
          gloss: name === 'tag' ? 2.4 : 1,
        }),
      );
    S.add('dial', 256, 256, print.dial(this.mark, 'WIND'));
    S.add('main', 256, 256, print.dial(0.2, 'MAIN'));
    if (this.clock) S.add('clock', 256, 256, print.clockFace());
    const round = (name, d) => disc(b, d.x, d.y, DIAL_Z, d.r * 0.965, S.uv(name));
    for (const d of this.dials) round(d.main ? 'main' : 'dial', d);
    if (this.clock) round('clock', this.clock);
    const names = o.labels || NAMES;
    const others = o.others || OTHERS;
    this.names = B.outs.map((q, k) => names[k % names.length]);
    this.others = B.leaks.map((q, k) => others[k % others.length]);
    B.outs.forEach((q, k) => {
      S.add(`out${k}`, 340, 144, print.namePlate(this.names[k]));
      const y = D.Y + 0.218;
      b.box('brass', { at: [this.px(q.cell), y - 0.0405, AXIS + 0.026], size: [0.19, 0.081, 0.006], bevel: 0.002 });
      quad(`out${k}`, this.px(q.cell), y, AXIS + 0.0326, 0.182, 0.0771);
    });
    B.leaks.forEach((q, k) => {
      S.add(`leak${k}`, 300, 126, print.otherPlate(this.others[k]));
      const x = q.side === 1 ? D.X + 0.146 : this.px(q.cell);
      const y = q.side === 1 ? this.py(q.cell) + 0.072 : D.Y + 0.175;
      b.box('brass', { at: [x, y - 0.033, 0.002], size: [0.164, 0.066, 0.008], bevel: 0.002 });
      quad(`leak${k}`, x, y, 0.0106, 0.156, 0.0655);
    });
    // somebody's advice, tied to the main
    const text = o.note ?? this.rng.pick(NOTES);
    if (text) {
      S.add('tag', 300, 172, print.tag(text, this.seed));
      const low = this.py(B.source.cell) - 0.128 > D.y0 + 0.03; // is there room under the wheel?
      const y = this.py(B.source.cell) - (low ? 0.122 : 0.11);
      const x = this.mainDial.x - 0.006;
      quad('tag', x, y, AXIS + (low ? 0.02 : 0.05), 0.15, 0.086, -0.07);
      b.tube('cloth', {
        path: [
          [x - 0.064, y + 0.034, AXIS + 0.021],
          [x - 0.05, y + 0.07, AXIS + 0.034],
          [x - 0.02, y + 0.1, AXIS + 0.02],
        ],
        r: 0.0013,
        bend: 0.01,
        radial: 4,
        tint: 'bone',
      });
    }
    S.add('title', 640, 104, print.namePlate(o.title || 'WIND CHEST'));
    S.add('frog', 200, 60, print.otherPlate('DRAIN'));
    this.paper.map = S.texture();
    quad('frog', D.x1 - 0.1, D.y0 + 0.02, 0.2305, 0.076, 0.0228);
    this._mesh(b.geometry(), this.paper, this.face);
    // the name of the thing is outside, in the light of the room
    const t = new ModelBuilder();
    t.box('brass', { at: [0, this.face.position.y + D.y0 - 0.232, D.depth + 0.02], size: [0.5, 0.082, 0.008], bevel: 0.003 });
    this._mesh(t.geometry(), this.metal);
    const n = new ModelBuilder();
    n.at({ y: this.face.position.y + D.y0 - 0.191, z: D.depth + 0.0286 }, () =>
      n.quad('enamel', {
        p: [
          [-0.244, -0.037, 0],
          [0.244, -0.037, 0],
          [0.244, 0.037, 0],
          [-0.244, 0.037, 0],
        ],
        uv01: S.uv('title'),
        nu: 1,
        nv: 1,
        tint: 'white',
      }),
    );
    const m = this.G.engine.mats.actor(this.uOut, { weave: false });
    m.map = this.paper.map;
    this.junk.push(m);
    this._mesh(n.geometry(), m);
  }
  /** Have every shader ready before anybody looks. */
  _warm() {
    const { renderer, camera } = this.G.engine;
    try {
      renderer.compile(this.root, camera, this.L.scene);
    } catch {
      // it will compile the first time it is drawn
    }
  }

  /** The places the answer uses, in the order the wind should reach them. */
  answer() {
    const B = this.board;
    const out = [B.source.cell];
    for (let k = 0; k < out.length; k++) {
      const c = B.cells[out[k]];
      for (let s = 0; s < 4; s++) {
        const n = rotate(SHAPES[c.shape], c.want) & (1 << s) ? B.next(c.i, s) : -1;
        if (n >= 0 && B.cells[n].on && B.cells[n].flow === opposite(s) && !out.includes(n)) out.push(n);
      }
    }
    return out;
  }

  // ---- being worked -----------------------------------------------------------------------------------------------
  _wire() {
    const B = this.board;
    B.on.fill = (i) => {
      const n = this.fits[i].depth;
      this.sound('glass_note', this.at(i), { vol: 0.1, rate: STEPS[Math.min(n, STEPS.length - 1)], range: 14 });
      this.on.fill?.(i);
    };
    B.on.knock = (i) => {
      const f = this.fits[i];
      if ((f.knock || 0) > this.t) return;
      f.knock = this.t + 0.9;
      f.shake = 1;
      this.sound('impact_metal', this.at(i), { vol: 0.35, rate: 1.7, range: 14 });
    };
    B.on.outlet = (k, fed) => {
      const q = B.outs[k];
      const at = this.point(this.px(q.cell), this.D.Y + 0.12, 0.1);
      if (fed) {
        this.sound('organ_note', at, { vol: 0.55, rate: this.notes[k], range: 26 });
        this.G.fx?.steam?.(this.pipeTop(k), { x: 0, y: 1, z: 0 }, { rate: 16, size: 0.05, sec: 0.5 });
      } else this.sound('stop_push', at, { vol: 0.4, range: 14 });
      this.on.outlet?.(k, fed);
    };
    B.on.leak = (k, fed) => {
      const q = B.leaks[k];
      if (fed) {
        q.lid.kick(16);
        this.sound(/URN|TEA/.test(this.others[k]) ? 'kettle' : 'steam_burst', this.spillAt(k), { vol: 0.8, range: 20 });
      }
      this.on.leak?.(k, fed);
    };
  }
  sound(name, at, o) {
    this.G.audio?.at?.(name, at, o);
  }
  at(i, z = AXIS) {
    const f = this.fits[i];
    return this.point(f.x, f.y, z);
  }
  spillAt(k) {
    const q = this.board.leaks[k];
    const { X, Y, spill } = this.D;
    return q.side === 1 ? this.point(X + spill, this.py(q.cell), AXIS) : this.point(this.px(q.cell), Y + spill, AXIS);
  }
  pipeTop(k) {
    const p = this.pipes[k];
    return _p
      .set(p.x, this.top + p.h + 0.02, this.D.depth * 0.5)
      .applyMatrix4(this.root.matrixWorld)
      .clone();
  }
  /** Turn a fitting d quarters clockwise. False if it will not go. */
  turn(i, d = 1) {
    const f = this.fits[i];
    if (!this.board.turn(i, d)) {
      if (f.c.shape === 'blank') return false;
      // rust: it gives a little, groans, and stays
      f.shake = 1;
      f.spin.kick(d * 5);
      this.sound('impact_metal', this.at(i), { vol: 0.5, rate: 0.62, range: 16 });
      this.G.fx?.burst?.('dust', this.at(i, AXIS + 0.03), { r: 0.06, color: 0x8a5230 });
      this.on.stiff?.(i);
      return false;
    }
    f.spin.target += d * Q;
    f.spin.kick(d * 9);
    f.seated = false;
    f.dirty = true;
    this.sound('latch', this.at(i), { vol: 0.28, rate: 1.5 + this.rng() * 0.12, range: 12 });
    return true;
  }
  _seat(f) {
    const B = this.board;
    f.seated = true;
    B.seat(f.i);
    this.jolt = Math.min(1, this.jolt + 0.18);
    this.sound('valve', this.at(f.i), { vol: 0.42, rate: 0.92 + ((f.i * 7) % 5) * 0.05, range: 14 });
    // a puff at every joint that has wind behind it
    const m = B.mask(f.i);
    for (let s = 0; s < 4; s++) {
      const k = m & (1 << s) ? B.next(f.i, s) : -1;
      if (k < 0 || !B.fed[k] || B.fill[k] < 1) continue;
      this.point(f.x + DX[s] * PITCH * 0.5, f.y + DY[s] * PITCH * 0.5, AXIS + 0.03, _p);
      this.G.fx?.smoke?.(_p, { n: 3, size: 0.045, life: 0.5, rise: 0.1, alpha: 0.35, color: 0xfff1dc });
    }
    this.on.seat?.(f.i);
  }
  /** Open or shut the cover. */
  cover(open) {
    if (this.open.target > 0.5 === !!open) return;
    this.open.target = open ? 1 : 0;
    this.sound('locker', this.point(0, 0, 0.2), { vol: 0.6, range: 18, rate: open ? 0.9 : 1 });
  }
  /** Open or shut the main. */
  main(on) {
    if (this.board.main === on) return;
    this.board.main = on;
    this.live = true;
    this.wheel.target += on ? 5.2 : -5.2;
    this.sound('valve', this.point(-this.D.X - 0.1, this.py(this.board.source.cell), 0.1), { vol: 0.7, rate: 0.7, range: 18 });
    if (on) this.sound('air_fill', this.point(0, 0, 0.1), { vol: 0.35, range: 14 });
  }
  /** Everything has its wind: the whole cabinet says so. */
  rejoice() {
    this.solved = true;
    this.joy = 1;
    this.jolt = 1.6;
    this.surge = -1.5;
    for (const d of this.dials) d.hand.kick(5);
    this.notes.forEach((r) => this.sound('organ_note', this.point(0, this.D.y1, 0.1), { vol: 0.62, rate: r, range: 40 }));
    this.sound('organ_note', this.point(0, this.D.y1, 0.1), { vol: 0.5, rate: 0.3969, range: 40 });
    this.sound('coupler_break', this.point(0, 0, 0), { vol: 0.3, rate: 0.7, range: 20 });
    this.pipes.forEach((p, k) => {
      this.G.fx?.steam?.(this.pipeTop(k), { x: 0, y: 1, z: 0 }, { rate: 30, size: 0.07, sec: 1.3 });
      this.G.fx?.emitter?.('notes', this.pipeTop(k), { x: 0, y: 1, z: 0 }, { rate: 5, size: 0.05, sec: 1.4 });
    });
    this.frog.pleased = 1.5;
  }
  /** Somebody has put a finger on the drain. */
  tickle() {
    const f = this.frog;
    f.hop.kick(2.2);
    f.asked = (f.asked || 0) + 1;
    this.sound('frog_croak', this.point(...f.at), { vol: 0.6, rate: 0.95 + this.rng() * 0.15, range: 12 });
    if (f.asked % 3 === 0) this._spit(1.6);
    f.lid = 1;
  }
  _spit(v = 1) {
    const f = this.frog;
    if (f.drop) return;
    f.drop = { x: f.at[0] - 0.012, y: f.at[1] + 0.049, z: f.at[2] + 0.042, vx: -0.09 * v, vy: 0.42 * v, vz: 0.16 * v };
    f.water.visible = true;
    this.sound('drip', this.point(...f.at), { vol: 0.4, range: 10 });
  }

  // ---- every frame ------------------------------------------------------------------------------------------------
  update(dt) {
    const G = this.G;
    this.t += dt;
    this.cell ||= this.L.cellAt(this.home.x, this.home.y + 1.4, this.home.z + 0.01);
    // seen from the far end of a hall it is a walnut box with a light in it
    const far = G.engine.camera.position.distanceToSquared(this.home);
    this.root.visible = !this.busy ? this.cell?.visible !== false && far < 3600 : true;
    if (!this.root.visible) return;
    const near = this.busy || far < 260;
    for (const m of this.small) m.visible = near;
    this._light(dt);
    if (this.live) this.board.update(dt);
    this._covers(dt);
    this._turnings(dt);
    this._glass(dt);
    this._needles(dt);
    this._frog(dt);
    this._ends(dt);
    // a shiver when something seats, a proper shake when it all comes right
    this.jolt = Math.max(0, this.jolt - dt * (this.jolt > 1 ? 1.1 : 3.4));
    this.joy = Math.max(0, this.joy - dt * 0.55);
    const k = this.jolt * this.jolt * 0.0022 * (G.settings.reduce ? 0.25 : 1);
    this.root.position.set(
      this.home.x + Math.sin(this.t * 83) * k,
      this.home.y + Math.sin(this.t * 71 + 1) * k,
      this.home.z + Math.sin(this.t * 97 + 2) * k * 0.5,
    );
  }
  /** The lamp along the top is its own light: it comes from above and in front, and swells with the pressure. */
  _light(dt) {
    this.relight = (this.relight ?? 0) - dt;
    if (this.relight > 0) return;
    this.relight = 0.12;
    const h = this.home;
    const a = this.root.rotation.y;
    const fx = Math.sin(a);
    const fz = Math.cos(a);
    this.L.light(this.uOut, h.x + fx * 0.6, h.y + 1.3, h.z + fz * 0.6);
    const k = this.cell?.u?.uMain?.value;
    const dim = this.o.selfLit === false && k ? Math.max(0.15, k.r) : 1;
    const v = this.uIn.uSH.value;
    const r = this.uOut.uSH.value;
    const p = (0.94 + 0.1 * this.board.pressure) * dim;
    v[0].set(0.6, 0.485, 0.335).multiplyScalar(p).addScaledVector(r[0], 0.3);
    v[2].set(0.36, 0.29, 0.2).multiplyScalar(p).addScaledVector(r[2], 0.2);
    v[1]
      .set(0.17, 0.14, 0.1)
      .multiplyScalar(p * fx)
      .addScaledVector(r[1], 0.25);
    v[3]
      .set(0.17, 0.14, 0.1)
      .multiplyScalar(p * fz)
      .addScaledVector(r[3], 0.25);
    this.uIn.uRim.value.setRGB(0.1, 0.075, 0.045);
  }
  _covers(dt) {
    const s = this.open;
    if (Math.abs(s.x - s.target) < 1e-4 && Math.abs(s.v) < 1e-3 && this.leafAt === s.x) return;
    s.step(dt);
    if (s.x < 0) {
      s.x = 0;
      s.v *= -0.2;
    }
    this.leafAt = s.x;
    for (const l of this.leaves) l.g.rotation.y = -l.s * s.x * LEAF_OPEN;
  }
  _turnings(dt) {
    const row = (y) => lerp(0.8, 1.1, clamp((y + this.D.Y) / (this.D.Y * 2)));
    for (const f of this.fits) {
      if (!f.mesh) continue;
      const s = f.spin;
      const want = f.hover ? 1 : 0;
      const moving = Math.abs(s.x - s.target) > 1e-3 || Math.abs(s.v) > 0.01 || f.shake > 0 || Math.abs(f.glow - want) > 0.01;
      if (!moving && !f.dirty) continue;
      f.dirty = moving;
      s.step(dt);
      if (!f.seated && Math.abs(s.x - s.target) < 0.17) this._seat(f);
      f.shake = Math.max(0, f.shake - dt * 2.4);
      f.glow = damp(f.glow, want, 16, dt);
      const off = Math.min(1, Math.abs(s.x - s.target) / Q);
      const z = AXIS + 0.02 * smooth(off * 1.6) + 0.0035 * f.glow;
      const wob = f.shake * f.shake * Math.sin(this.t * 62 + f.i) * 0.05;
      _q.setFromEuler(_e.set(0, 0, -s.x + wob));
      _m.compose(_p.set(f.x, f.y, z), _q, _s);
      f.mesh.setMatrixAt(f.k, _m);
      f.mesh.instanceMatrix.needsUpdate = true;
      f.mesh.setColorAt(f.k, _c.setScalar(row(f.y) * (1 + 0.24 * f.glow)));
      f.mesh.instanceColor.needsUpdate = true;
      f.glass.setMatrixAt(f.g, _m);
      f.glass.instanceMatrix.needsUpdate = true;
      if (f.tape !== undefined) {
        this.tape.setMatrixAt(f.tape, _m);
        this.tape.instanceMatrix.needsUpdate = true;
      }
      this.shade.turn(f, -s.x + wob, z);
    }
  }
  /** Hand the state of the wind to the glass. */
  _glass(dt) {
    const B = this.board;
    for (const f of this.fits) {
      if (!f.glass) continue;
      const i = f.i;
      const from = B.from[i];
      if (B.fill[i] > 0 && from >= 0) {
        // how many fittings the wind has come through, so that its ripples run on from one to the next
        const up = i === B.source.cell && from === B.source.side ? -1 : B.next(i, from);
        f.depth = up < 0 ? 0 : this.fits[up].depth + 1;
      }
      f.glass.put(f.g, B.fill[i], B.tail[i], from < 0 ? 0 : (from - B.cells[i].rot + 4) % 4, f.depth);
      this.shade.glow(i, (B.fill[i] - B.tail[i]) * (0.35 + 0.65 * B.pressure) * (1 + 0.8 * this.joy));
    }
    this.mainFill = approach(this.mainFill || 0, B.main ? 1 : 0, dt * 4);
    this.fixed.put(0, this.mainFill, 0, 0, -1);
    B.outs.forEach((q, k) => this.fixed.put(1 + k, Math.min(1, q.level * 1.6), 0, 0, this.fits[q.cell].depth + 1));
    B.leaks.forEach((q, k) => this.fixed.put(1 + B.outs.length + k, Math.min(1, q.level * 1.6), 0, 0, this.fits[q.cell].depth + 1));
    const u = this.wind.u;
    u.uPress.value = B.pressure;
    u.uGain.value = 1 + 0.5 * this.joy;
    if (this.surge !== undefined) {
      this.surge += dt * 13;
      if (this.surge > 40) this.surge = undefined;
      u.uSurge.value = this.surge ?? -9;
    }
    // the lamp, seen from where the camera is
    this.point((this.D.x0 + this.D.x1) / 2, this.D.y1 - 0.03, this.D.lamp + 0.05, u.uLamp.value).applyMatrix4(
      this.G.engine.camera.matrixWorldInverse,
    );
  }
  _needles(dt) {
    const B = this.board;
    this.dials.forEach((d, k) => {
      const full = print.FULL;
      const v = d.main ? (B.main ? lerp(0.5, 1, B.pressure) * this.mainFill : 0) : d.q.level * B.pressure;
      d.hand.target = v * full + (v > 0.02 ? Math.sin(this.t * 31 + k * 2) * 0.006 + this.joy * 0.09 : 0);
      if (dt) d.hand.step(dt);
      this._needle(k, d, 2.25 - 4.5 * clamp(d.hand.x, -0.02, 1.03));
    });
    const c = this.clock;
    if (c) this._needle(this.dials.length, c, Math.PI * 2 * c.left * (c.left >= 1 ? 0 : 1));
    this.needles.instanceMatrix.needsUpdate = true;
    for (let k = 0; k < B.leaks.length; k++) {
      const q = B.leaks[k];
      q.lid.target = q.fed ? 0.9 + Math.sin(this.t * 37 + k) * 0.18 : 0;
      if (dt) q.lid.step(dt);
      q.lid.x = Math.max(0, q.lid.x);
      const { X, Y, spill } = this.D;
      const r = P.PIPE + 0.013;
      // hinged at its left edge as the pipe sees it
      _q.setFromEuler(_e.set(0, 0, -q.side * Q + q.lid.x));
      const x = q.side === 1 ? X + spill : this.px(q.cell) - r;
      const y = q.side === 1 ? this.py(q.cell) + r : Y + spill;
      _m.compose(_p.set(x, y, AXIS), _q, _s);
      _m.multiply(HINGE.makeTranslation(r, 0, 0));
      this.lids.setMatrixAt(k, _m);
      this.lids.instanceMatrix.needsUpdate = true;
    }
    const w = this.wheel;
    if (dt) w.step(dt);
    this.wheelMesh.rotation.z = -w.x;
  }
  _needle(k, d, angle) {
    _q.setFromEuler(_e.set(0, 0, angle));
    _m.compose(_p.set(d.x, d.y, DIAL_Z + 0.002), _q, _s.set(d.r * 0.92, d.r * 0.92, 0.09));
    _s.set(1, 1, 1);
    this.needles.setMatrixAt(k, _m);
  }
  /** It is brass. It has always been brass. */
  _frog(dt) {
    const f = this.frog;
    const B = this.board;
    f.wet += dt * (0.05 + B.ends.n * 0.22) * (this.live ? 1 : 0.2);
    if (f.wet > 1.3) {
      f.wet = 0;
      this._spit();
    }
    if (f.pleased) {
      f.pleased -= dt;
      if (f.pleased <= 0) {
        f.pleased = 0;
        f.lid = 1;
        f.hop.kick(1.6);
        this.sound('frog_croak', this.point(...f.at), { vol: 0.8, rate: 0.7937, range: 16 });
      }
    }
    if ((f.blink -= dt) < 0) {
      f.blink = 3 + this.rng() * 6;
      f.lid = 1;
    }
    f.lid = Math.max(0, f.lid - dt * 5.5);
    if (dt) f.hop.step(dt);
    const sq = clamp(f.hop.x, -0.4, 0.4);
    f.body.scale.set(1 - sq * 0.3, 1 + sq * 0.6, 1 - sq * 0.3);
    f.look[0] = damp(f.look[0], f.to[0], 9, dt);
    f.look[1] = damp(f.look[1], f.to[1], 9, dt);
    const shut = Math.sin(Math.min(1, f.lid) * Math.PI);
    for (let k = 0; k < 2; k++) {
      const s = k ? 1 : -1;
      _p.set(s * 0.0172, 0.0685 * (1 + sq * 0.6), 0.0168);
      _q.setFromEuler(_e.set(-f.look[1], s * 0.5 + f.look[0], 0, 'YXZ'));
      f.eyes.setMatrixAt(k, _m.compose(_p, _q, _s));
      _q.setFromEuler(_e.set(-0.55 + shut * 1.75, s * 0.4, 0, 'YXZ'));
      f.lids.setMatrixAt(k, _m.compose(_p, _q, _s));
    }
    _e.order = 'XYZ';
    f.eyes.instanceMatrix.needsUpdate = f.lids.instanceMatrix.needsUpdate = true;
    const d = f.drop;
    if (!d) return;
    d.vy -= 3.2 * dt;
    d.x += d.vx * dt;
    d.y += d.vy * dt;
    d.z += d.vz * dt;
    f.water.position.set(d.x, d.y, d.z);
    f.water.scale.set(1, 1 + Math.abs(d.vy) * 0.6, 1);
    if (d.y > this.D.y0 + 0.004) return;
    f.drop = null;
    f.water.visible = false;
    this.sound('drip', this.point(d.x, d.y, d.z), { vol: 0.5, rate: 1.4, range: 10 });
  }
  /** Which way the frog should look: a point in the board's frame, or null for straight ahead. */
  watch(x, y) {
    const f = this.frog;
    f.to[0] = clamp((x - f.at[0]) * 0.9 - f.ry, -0.75, 0.75);
    f.to[1] = clamp((y - f.at[1] - 0.06) * 0.8, -0.3, 0.6);
  }
  /** Whatever is open whistles and steams: the worst three to look at, all of them to listen to. */
  _ends(dt) {
    const B = this.board;
    this.jets ||= [0, 1, 2].map(() => ({ key: -1, h: null }));
    this.jetIn = (this.jetIn || 0) - dt;
    if (this.jetIn > 0) return;
    this.jetIn = 0.07;
    const n = this.live ? B.ends.n : 0;
    for (const j of this.jets) {
      let still = false;
      for (let i = 0; i < n; i++) if (B.ends[i].key === j.key) still = true;
      if (still) continue;
      j.h?.stop();
      j.h = null;
      j.key = -1;
      for (let i = 0; i < n && j.key < 0; i++) {
        const e = B.ends[i];
        if (this.jets.some((q) => q.key === e.key)) continue;
        j.key = e.key;
        const f = this.fits[e.cell];
        const dx = e.side < 0 ? 0.2 : DX[e.side];
        const dy = e.side < 0 ? 0.5 : DY[e.side];
        this.point(f.x + dx * PITCH * 0.47, f.y + dy * PITCH * 0.47, AXIS + 0.012, _p);
        const dir = new THREE.Vector3(dx, dy, 0.55).normalize().transformDirection(this.face.matrixWorld);
        j.h = this.G.fx?.steam?.(_p, dir, { rate: 26, size: 0.055 }) || null;
      }
    }
    const leaks = B.leaks.reduce((s, q) => s + (q.fed ? 1 : 0), 0);
    const loud = this.live ? Math.min(1, n * 0.34 + leaks * 0.6) : 0;
    if (loud && !this.hiss)
      this.hiss = this.G.audio?.loop?.(`chest${this.seed}${this.home.x}`, 'steam', this.point(0, 0, 0.1), { vol: 0, rate: 1.5, range: 16 });
    this.hiss?.set?.({ vol: loud * 0.5, rate: 1.35 + 0.3 * (1 - B.pressure) });
    if (!loud && this.hiss) {
      this.hiss.stop(0.15);
      this.hiss = null;
    }
  }
  /** Stop making a noise; for when the mode is thrown away half way. */
  hush() {
    this.hiss?.stop(0.1);
    this.hiss = null;
    for (const j of this.jets || []) {
      j.h?.stop();
      j.h = null;
      j.key = -1;
    }
  }
  dispose() {
    if (this.gone) return;
    this.gone = true;
    this.hush();
    this.L.remove(this);
    if (this.col) this.L.phys.remove(this.col);
    this.root.traverse((m) => {
      if (m.isMesh && m.material !== this.wind.mat) m.geometry.dispose();
      if (m.isInstancedMesh) m.dispose();
    });
    this.wind.dispose();
    this.shade.dispose();
    this.paper.map?.dispose();
    for (const m of this.junk) m.dispose();
  }
}
const HINGE = new THREE.Matrix4();

/** Paint a plain geometry so that the actor material accepts it. */
function dress(g, color, mat) {
  const n = g.attributes.position.count;
  const c = new Float32Array(n * 4);
  const m = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) {
    c.set([...color.map(Math.sqrt), 1], i * 4);
    m.set(mat, i * 4);
  }
  g.setAttribute('color', new THREE.BufferAttribute(c, 4));
  g.setAttribute('aMat', new THREE.BufferAttribute(m, 4));
}
/** A flat printed disc facing +z. */
function disc(b, x, y, z, r, uv) {
  const n = 28;
  const pos = [0, 0, 0];
  const nor = [0, 0, 1];
  const uvs = [(uv[0] + uv[2]) / 2, (uv[1] + uv[3]) / 2];
  const idx = [];
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * Math.PI * 2;
    const c = Math.cos(a);
    const s = Math.sin(a);
    pos.push(c * r, s * r, 0);
    nor.push(0, 0, 1);
    uvs.push(lerp(uv[0], uv[2], 0.5 + c * 0.5), lerp(uv[1], uv[3], 0.5 + s * 0.5));
    if (i) idx.push(0, i, i + 1);
  }
  b.at({ x, y, z }, () => b.mesh('enamel', { pos, nor, uv: uvs, idx, rawUV: true, tint: 'white' }));
}
/** Case and wall bracket of a dial that is not clamped to a pipe. */
function bracket(b, d) {
  P.dialCase(b, d.r);
  b.at({ rx: Q, z: -(DIAL_Z - 0.0242) }, () =>
    b.lathe('brass', {
      seg: 20,
      crease: 0.5,
      tint: 0xb98b48,
      profile: [
        [d.r * 0.78, 0],
        [d.r * 0.78, 0.006],
        [d.r * 0.4, 0.014],
        [d.r * 0.4, 0.07],
      ],
    }),
  );
}
/** Two little gongs on the clock, because it means it. */
function bell(b, c) {
  for (const s of [-1, 1])
    b.at({ x: c.x + s * c.r * 0.62, y: c.y + c.r * 0.98, z: DIAL_Z - 0.012, rz: -s * 0.55 }, () => {
      b.lathe('brass', {
        seg: 18,
        crease: 0.9,
        tint: 0xe2b566,
        profile: [
          [0.0235, 0],
          [0.022, 0.009],
          [0.014, 0.017],
          [0, 0.02],
        ],
      });
      b.lathe('steel', {
        at: [0, 0.019, 0],
        seg: 8,
        profile: [
          [0.004, 0],
          [0.004, 0.004],
          [0, 0.005],
        ],
      });
    });
}

/**
 * Bake the chest's own lamp into the parts that never move. The colour attribute is squared by the material, so everything
 * here works in square roots.
 */
function bake(g, D, B, chest) {
  const p = g.attributes.position;
  const n = g.attributes.normal;
  const c = g.attributes.color;
  const mid = (D.x0 + D.x1) / 2;
  const half = (D.x1 - D.x0) / 2 - 0.08;
  const spots = B.cells.map((q) => [chest.px(q.i), chest.py(q.i)]);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const y = p.getY(i);
    const z = p.getZ(i);
    let e = 0;
    for (let k = -2; k <= 2; k++) {
      const lx = mid + (half * k) / 2 - x;
      const ly = D.y1 - 0.034 - y;
      const lz = D.lamp + 0.03 - z;
      const d2 = lx * lx + ly * ly + lz * lz + 0.02;
      const d = Math.sqrt(d2);
      e += Math.max(0.12, (lx * n.getX(i) + ly * n.getY(i) + lz * n.getZ(i)) / d) / d2;
    }
    let v = 0.42 + 0.1 * Math.min(7, e);
    // corners keep some dark, and so does the panel right behind a pipe
    if (z < 0.012) {
      const edge = Math.min(x - D.x0, D.x1 - x, y - D.y0, 0.16) / 0.16;
      v *= 0.55 + 0.45 * smooth(clamp(edge));
      for (const [sx, sy] of spots) {
        const r = Math.hypot(x - sx, y - sy);
        if (r < 0.1) v *= 0.86 + 0.14 * (r / 0.1);
      }
    }
    v = Math.sqrt(clamp(v, 0, 1));
    c.setXYZW(i, c.getX(i) * v, c.getY(i) * v, c.getZ(i) * v, c.getW(i));
  }
  return g;
}

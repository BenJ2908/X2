// Plot: a drawing board on the rim of the table, a pencil, and something that is moving. Here is where it was, here is where it is. And
// in the corner of your eye, at the far side of the table, a dial with a tea towel over it, counting.
import * as THREE from 'three';
import { clamp, damp } from '../../core/util.js';
import { surface } from '../../gfx/decks/front/util.js';
import { Cursor } from '../../modes/common.js';
import { MODES } from '../index.js';
import { Live, matrixOf, seat } from './live.js';
import { CLOTH } from './map.js';
import { Toy5, remark } from './toy.js';

const PX = [768, 512]; // the paper, in dots
const SIZE = [0.84, 0.56]; // and in metres
const KM = 11; // kilometres to a dot
const NEAR = 32; // dots off that still count
const TILT = 0.2;
/** Where it starts, how fast, and how it is being pulled, in dots and seconds. */
const TRACKS = [
  { p: [92, 408], v: [66, -29], a: [0, 0] },
  { p: [120, 96], v: [74, 9], a: [-3.4, 9] },
  { p: [672, 420], v: [-88, -22], a: [6, -5] },
  { p: [96, 250], v: [40, 46], a: [9, -15] },
];
const BELL = 7.4; // seconds from the first dot to the bell
const FROM = 2.3; // how much of it has gone when you are asked

export class PlotBoard extends Live {
  constructor(S, L, W) {
    super(L);
    this.S = S;
    const f = W.F.plot.chart;
    // its near edge lies on the brass ring of the battle table, which stands 64 mm over the glass; two legs hold up the far one
    this.f = { x: f.x, y: f.y + 0.158, z: f.z + 0.88, q: new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), TILT).toArray() };
    this.at = [f.x, f.y + 0.3, f.z + 0.9];
    const [w, h] = SIZE;
    this.board = this.part((b) => {
      b.box('walnut', { at: [0, -0.03, 0], size: [w + 0.08, 0.022, h + 0.08], bevel: 0.006 });
      for (const s of [-1, 1]) b.box('brass', { at: [s * (w / 2 + 0.01), -0.009, -h / 2 - 0.01], size: [0.05, 0.006, 0.05], bevel: 0.002 });
      b.box('brass', { at: [0, -0.008, h / 2 + 0.024], size: [w, 0.01, 0.008], bevel: 0.002 });
      for (const s of [-1, 1]) b.cyl('brass', { at: [s * 0.36, -0.155, -0.24], r: 0.007, h: 0.126, seg: 7 });
    }, this.f);
    this.can = document.createElement('canvas');
    [this.can.width, this.can.height] = PX;
    this.g = this.can.getContext('2d');
    this.map = new THREE.CanvasTexture(this.can);
    this.map.colorSpace = THREE.SRGBColorSpace;
    this.map.anisotropy = 4;
    this.paperMat = L.G.engine.mats.actor(this.u, { weave: false });
    this.paperMat.map = this.map;
    const g = this.geo((b) =>
      b.quad('enamel', { p: [[-w / 2, 0, h / 2], [w / 2, 0, h / 2], [w / 2, 0, -h / 2], [-w / 2, 0, -h / 2]], uv01: [0, 0, 1, 1], nu: 1, nv: 1, tint: 'white' }),
    ); // prettier-ignore
    this.paper = new THREE.Mesh(g, this.paperMat);
    this.paper.position.y = -0.0035;
    this.board.add(this.paper);
    this.pencil = this.part((b) => {
      b.cyl('enamel', { at: [0, 0.028, 0], r: 0.0046, h: 0.15, seg: 6, tint: 'oxblood' });
      b.lathe('walnut', { profile: [[0.0008, 0.004], [0.0046, 0.028]], seg: 6 });
      b.cyl('brass', { at: [0, 0.178, 0], r: 0.0049, h: 0.012, seg: 6 });
    }, null, this.board); // prettier-ignore
    this.pencil.visible = false;
    this.lastXY = [300, 250];
    this.clear();
    this.draw();
  }
  clear() {
    Object.assign(this, { track: null, t: 0, mark: null, fell: null, note: '' });
  }
  /** The board goes away under the table when there is a battle to be had on it. */
  show(on) {
    this.board.visible = on;
  }
  point(track, t) {
    const k = [0, 1].map((i) => track.p[i] + track.v[i] * t + 0.5 * track.a[i] * t * t);
    return k;
  }
  draw() {
    const { g } = this;
    const [W, H] = PX;
    g.fillStyle = '#efe5cd';
    g.fillRect(0, 0, W, H);
    g.lineWidth = 1;
    g.strokeStyle = 'rgba(60,110,110,.34)';
    g.beginPath();
    for (let x = 32; x < W; x += 32) g.rect(x, 0, 0.01, H);
    for (let y = 32; y < H; y += 32) g.rect(0, y, W, 0.01);
    g.stroke();
    g.strokeStyle = 'rgba(60,110,110,.6)';
    for (const r of [150, 300, 450, 600]) {
      g.beginPath();
      g.arc(W * 0.5, H + 190, r + 150, 0, 7);
      g.stroke();
    }
    g.fillStyle = '#5c4a38';
    g.font = '22px Federo, Georgia, serif';
    g.textAlign = 'left';
    g.fillText('PLOT. Pencil only.', 16, 28);
    g.textAlign = 'right';
    g.fillText(this.note, W - 16, 28);
    if (this.track) this.course();
    this.map.needsUpdate = true;
  }
  course() {
    const { g, track, t } = this;
    const dot = ([x, y], r, c) => {
      g.fillStyle = c;
      g.beginPath();
      g.arc(x, y, r, 0, 7);
      g.fill();
    };
    const tag = ([x, y], s, c = '#3a2a1e', up = -16) => {
      g.fillStyle = c;
      g.font = '24px Federo, Georgia, serif';
      g.textAlign = 'center';
      g.fillText(s, x, y + up);
    };
    const now = Math.min(t, BELL);
    for (let s = 0; s <= now + 1e-3; s += 0.55) dot(this.point(track, s), 3, '#7a5a44');
    const was = this.point(track, 0);
    g.strokeStyle = '#3a2a1e';
    g.lineWidth = 2.5;
    g.beginPath();
    g.arc(was[0], was[1], 9, 0, 7);
    g.stroke();
    tag(was, 'was');
    // the thing itself is under the paper, and lit
    const p = this.point(track, now);
    const glow = g.createRadialGradient(p[0], p[1], 2, p[0], p[1], 34);
    glow.addColorStop(0, 'rgba(20,150,118,.95)');
    glow.addColorStop(0.35, 'rgba(40,180,146,.4)');
    glow.addColorStop(1, 'rgba(40,180,146,0)');
    g.fillStyle = glow;
    g.fillRect(p[0] - 36, p[1] - 36, 72, 72);
    if (t < BELL) tag(p, 'is', '#0f6a55', -26);
    // how long there is, as a cake
    const left = clamp(1 - (t - FROM) / (BELL - FROM));
    g.fillStyle = 'rgba(160,52,36,.85)';
    g.beginPath();
    g.moveTo(724, 62);
    g.arc(724, 62, 20, -1.5708, -1.5708 + left * 6.2832);
    g.fill();
    g.strokeStyle = '#3a2a1e';
    g.lineWidth = 2;
    g.beginPath();
    g.arc(724, 62, 20, 0, 7);
    g.stroke();
    if (this.mark) this.cross(this.mark, clamp((t - this.markT) / 0.3));
    if (this.fell) {
      g.strokeStyle = '#0f6a55';
      g.lineWidth = 3;
      g.beginPath();
      g.arc(this.fell[0], this.fell[1], 15, 0, 7);
      g.stroke();
      if (this.mark) {
        g.setLineDash([6, 6]);
        g.beginPath();
        g.moveTo(...this.fell);
        g.lineTo(...this.mark);
        g.stroke();
        g.setLineDash([]);
      }
      tag(this.fell, this.off === null ? 'here' : `${Math.round((this.off * KM) / 10) * 10} km`, '#0f6a55', 40);
    }
  }
  cross([x, y], k) {
    const { g } = this;
    g.strokeStyle = '#a03424';
    g.lineWidth = 4.5;
    g.lineCap = 'round';
    const a = clamp(k * 2);
    const b = clamp(k * 2 - 1);
    g.beginPath();
    g.moveTo(x - 12, y - 11);
    g.lineTo(x - 12 + 24 * a, y - 11 + 23 * a);
    if (b > 0) {
      g.moveTo(x + 12, y - 12);
      g.lineTo(x + 12 - 23 * b, y - 12 + 23 * b);
    }
    g.stroke();
  }
  /** From a dot on the paper to a point over the board, in the board's own space. */
  spot([x, y], up = 0, out = new THREE.Vector3()) {
    return out.set((x / PX[0] - 0.5) * SIZE[0], up, (y / PX[1] - 0.5) * SIZE[1]);
  }
  end() {
    this.map.dispose();
    this.paperMat.dispose();
  }
}

/** The cloth. It has a stripe, and a corner that will not lie flat, and it jumps a little every time the needle does. */
export class Cloth extends Live {
  constructor(S, L, W) {
    super(L);
    this.S = S;
    const f = W.cloth;
    const drape = (u, v) => {
      const a = u * 6.2832;
      const p = Math.min(v / 0.52, 1) * 1.62;
      const fall = Math.max(0, v - 0.52) / 0.48;
      const fold = 1 + fall * (0.13 * Math.sin(a * 6 + 0.6) + 0.07 * Math.sin(a * 11 + 2)) + 0.012 * Math.sin(a * 9);
      const long = 0.21 + 0.055 * Math.sin(a * 2 + 0.8) + 0.02 * Math.sin(a * 5);
      return [Math.sin(p) * Math.cos(a) * 0.205 * fold, Math.cos(p) * 0.2 - fall * long, -Math.sin(p) * Math.sin(a) * 0.15 * fold];
    };
    this.cloth = this.part((b) => {
      surface(b, 'cloth', 44, 15, drape, { wrapU: true, both: true, tint: 0xe9dfc8, us: 1, vs: 0.6 });
      surface(b, 'cloth', 44, 2, (u, v) => drape(u, 0.83 + v * 0.07).map((c, i) => c * (i === 1 ? 1 : 1.012)), { wrapU: true, both: true, tint: 0x9c3a2c, us: 1, vs: 0.1 });
    }, { x: f.x, y: f.y + 0.035, z: f.z, ry: 0.72 }); // prettier-ignore
    this.jump = 0;
    this.next = 1;
    this.t = 0;
  }
  /** One, all at once: something, a long way off, has stopped answering. */
  jolt() {
    this.jump = 2.6;
    this.next = this.t + 5;
    this.S.sound('counter_topple', this.cloth.position, { vol: 0.9, range: 16 });
  }
  move(dt) {
    this.t += dt;
    if (this.t > this.next) {
      this.next = this.t + 0.7 + Math.random() * 1.1;
      const P = this.G.player;
      if (P && Math.hypot(P.pos.x - CLOTH[0], P.pos.z - CLOTH[2]) < 7) {
        this.jump = 1;
        this.S.sound('table_notch', this.cloth.position, { vol: 0.9, range: 9 });
      }
    }
    this.jump = damp(this.jump, 0, 9, dt);
    this.cloth.scale.set(1 + this.jump * 0.012, 1 + this.jump * 0.035, 1 + this.jump * 0.02);
  }
}

class Plotting extends Toy5 {
  constructor(G, L, o) {
    super(G, L, o);
    this.B = this.W.plot;
    this.say = o.miss ? remark(this.S, o.miss, 3) : () => false;
    this.B.show(true);
    const f = { ...this.B.f, q: undefined, ry: 0 };
    this.f = f;
    this.look(f, [0, 0.8, 0.62], [0, 0, -0.1], 50, 50, 1.1);
    this.cur = new Cursor(G, { cursor: 'crosshair' });
    this.B.pencil.visible = true;
    const m = matrixOf(this.B.f);
    this.inv = m.clone().invert();
    const n = new THREE.Vector3(0, 1, 0).transformDirection(m);
    this.plane = new THREE.Plane().setFromNormalAndCoplanarPoint(n, new THREE.Vector3(this.B.f.x, this.B.f.y, this.B.f.z));
    this.n = 0;
    this.at = [...this.B.lastXY];
    this.begin(0, 1);
  }
  async begin(i, wait = 0) {
    const { B, S } = this;
    B.clear();
    B.note = this.best === undefined ? '' : `best: ${this.best} km`;
    this.state = 'wait';
    if (wait) await S.wait(wait);
    if (this.leaving) return;
    B.track = TRACKS[i % TRACKS.length];
    B.t = 0;
    this.state = 'go';
    this.G.hud.prompt('Put a cross where it is going to be when the bell goes');
  }
  work(dt) {
    const { cur, B } = this;
    cur.update(dt);
    const I = this.G.input;
    if (I.device !== 'pad' && (I.move.x || I.move.y)) {
      // the arrow keys, for whoever has no mouse
      cur.x = clamp(cur.x + I.move.x * innerHeight * 0.5 * dt, 0, innerWidth);
      cur.y = clamp(cur.y - I.move.y * innerHeight * 0.5 * dt, 0, innerHeight);
      cur.steered = true;
    }
    const p = cur.on(this.plane, _p);
    if (p) {
      p.applyMatrix4(this.inv);
      this.at = [clamp((p.x / SIZE[0] + 0.5) * PX[0], 6, PX[0] - 6), clamp((p.z / SIZE[1] + 0.5) * PX[1], 6, PX[1] - 6)];
    }
    const press = this.G.input.hit('fire') || cur.pressed;
    if (this.state === 'go' && press && B.t > FROM * 0.8 && !B.mark) this.cross();
    const lift = B.mark && B.t - B.markT < 0.34 ? 0 : 0.012;
    this.up = damp(this.up ?? 0.02, lift, 18, dt);
    B.pencil.position.copy(B.spot(this.at, this.up));
    B.pencil.rotation.set(0.5, 0, -0.62);
    if (B.track) {
      // the part that has gone already goes by quickly
      B.t += dt * (B.t < FROM ? 2.2 : 1);
      if (this.state === 'go' && B.t >= BELL) this.bell();
      this.dirty = (this.dirty || 0) + dt;
      if (this.dirty > 0.04) {
        this.dirty = 0;
        B.draw();
      }
    }
  }
  cross() {
    const { B, S } = this;
    B.mark = [...this.at];
    B.markT = B.t;
    S.sound('pen', B.f, { vol: 0.8, rate: 1.1 });
    this.G.hud.prompt(null);
  }
  async bell() {
    const { B, S } = this;
    this.state = 'over';
    B.fell = B.point(B.track, BELL);
    B.off = B.mark ? Math.hypot(B.mark[0] - B.fell[0], B.mark[1] - B.fell[1]) : null;
    B.draw();
    S.sound('button_ting', B.f, { rate: 0.7 });
    const good = B.off !== null && B.off < NEAR;
    if (B.off !== null) this.best = Math.min(this.best ?? 1e9, Math.round((B.off * KM) / 10) * 10);
    this.n++;
    B.draw();
    if (this.free || this.o.free) {
      if (good) S.sound('goal_done', null, { vol: 0.4 });
      await S.wait(2.2);
      return void (this.leaving || this.begin(this.n));
    }
    if (good) {
      this.hits = (this.hits || 0) + 1;
      await S.wait(1.5);
      if (this.hits >= 2) return void this.leave({ win: true, off: B.off * KM }, 1.2);
      return void (this.leaving || this.begin(1, 0.2));
    }
    this.say(B.off !== null && B.off < NEAR * 3 ? 1 : 0);
    await S.wait(2.4);
    if (!this.leaving) this.begin(this.hits ? this.n + 1 : this.n, 0.2);
  }
  auto() {
    const { B } = this;
    if (this.o.free && this.t > 7) return void this.leave({});
    if (this.state !== 'go' || B.mark || B.t < FROM + 1.4) return;
    const e = B.point(B.track, BELL);
    this.at = [e[0] + (Math.random() - 0.5) * 24, e[1] + (Math.random() - 0.5) * 24];
    this.cross();
  }
  letGo() {
    this.cur?.dispose();
    this.cur = null;
    this.B.pencil.visible = false;
    this.B.lastXY = this.at;
  }
}
const _p = new THREE.Vector3();
MODES.plot5 ??= async () => ({ create: (G, L, o) => new Plotting(G, L, o) });
export { seat };

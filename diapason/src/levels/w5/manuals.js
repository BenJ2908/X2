// Ambry's organ, the part of it that moves: two keyboards of sixty-one, the lid of the bench, and his hands. The keys go down for every
// note of his evening voluntary while it sounds, and for anybody else who sits down at it.
import * as THREE from 'three';
import { clamp, damp } from '../../core/util.js';
import { organBenchLid } from '../../gfx/decks/front/organ.js';
import { ARM, C as POSE } from '../../actors/body/pose.js';
import { turnTo } from '../../actors/body/skeleton.js';
import { Cursor } from '../../modes/common.js';
import { MODES } from '../index.js';
import { Live, matrixOf, seat } from './live.js';
import { Toy5 } from './toy.js';

const SEMI = [0, 2, 4, 5, 7, 9, 11];
const SHARP = [1, 1, 0, 1, 1, 1, 0];
const LOW = 36; // the C at the bottom
const DIP = 0.05; // radians
const PIPES = ['principal', 'flute', 'reed', 'vox'];

export class Manuals extends Live {
  constructor(S, L, W) {
    super(L);
    this.S = S;
    const F = (this.F = W.F.organ);
    const { keys: n, kw, d, curve } = F.decks[0];
    this.at = [F.manuals.x, F.manuals.y + 0.35, F.manuals.z];
    this.keys = []; // { midi, deck, black, rest: Matrix4 of its hinge }
    F.decks.forEach((f, deck) => {
      const m = matrixOf(f);
      for (let i = 0; i < n; i++) {
        const x = (i - (n - 1) / 2) * kw;
        const midi = LOW + 12 * Math.floor(i / 7) + SEMI[i % 7];
        this.keys.push({ midi, deck, black: false, rest: hinge(m, x, curve, d) });
        if (i < n - 1 && SHARP[i % 7]) this.keys.push({ midi: midi + 1, deck, black: true, rest: hinge(m, x + kw / 2, curve, d) });
      }
    });
    this.find = new Map(this.keys.map((k, i) => [k.deck * 200 + k.midi, i]));
    this.down = this.keys.map(() => 0);
    this.want = this.keys.map(() => 0);
    this.until = new Map();
    const white = (b) => b.box('enamel', { at: [0, -0.02, d / 2], size: [kw - 0.0022, 0.02, d], tint: 'ivory', gloss: 0.55, bevel: 0.002, skip: 'y- z-' });
    const black = (b) => b.box('enamel', { at: [0, -0.004, d * 0.34], size: [kw * 0.52, 0.0155, d * 0.66], tint: 'ink', gloss: 0.5, bevel: 0.003, skip: 'y- z-' });
    this.sets = [white, black].map((build, q) => {
      const list = this.keys.map((k, i) => (!!k.black === !!q ? i : -1)).filter((i) => i >= 0);
      return { list, mesh: this.many(build, list.length) };
    });
    this.stale = true;
    this.t = 0;
    this.off = this.G.events.on('music-note', (e) => this.heard(e));
    this.lid = this.part((b) => organBenchLid(b), F.bench);
    this.lid0 = this.lid.quaternion.clone();
    this.open = this.openTo = 0;
    this.q = new THREE.Quaternion();
  }
  /** A note of the voluntary is sounding: his own part is on the upper keyboard, the pedals nobody sees. */
  heard(e) {
    if (e.part === 'bass' || !this.playing) return;
    const deck = e.part === 'his part' ? 1 : 0;
    this.press(deck, e.midi, Math.max(0.12, (e.dur || 0.4) * 0.94));
    this.organist?.note(deck, e.midi, e.dur || 0.4, e.part);
  }
  press(deck, midi, sec = 1e9) {
    const i = this.find.get(deck * 200 + midi);
    if (i === undefined) return -1;
    this.want[i] = 1;
    this.until.set(i, this.t + sec);
    return i;
  }
  release(deck, midi) {
    const i = this.find.get(deck * 200 + midi);
    if (i !== undefined) {
      this.want[i] = 0;
      this.until.delete(i);
    }
  }
  /** Where a finger goes on a key: `back` metres from its front edge. */
  spot(deck, midi, up = 0, back = 0.03, out = new THREE.Vector3()) {
    const k = this.keys[this.find.get(deck * 200 + clamp(midi, LOW, LOW + 60))];
    return out.set(0, up + (k.black ? 0.012 : 0), this.F.decks[0].d - (k.black ? 0.055 : 0) - back).applyMatrix4(k.rest);
  }
  move(dt) {
    this.t += dt;
    for (const [i, t] of this.until)
      if (this.t > t) {
        this.want[i] = 0;
        this.until.delete(i);
      }
    let moved = this.stale;
    for (let i = 0; i < this.down.length; i++) {
      if (this.down[i] === this.want[i]) continue;
      const v = damp(this.down[i], this.want[i], 32, dt);
      this.down[i] = Math.abs(v - this.want[i]) < 0.004 ? this.want[i] : v;
      moved = true;
    }
    if (moved) {
      this.stale = false;
      for (const { list, mesh } of this.sets) {
        list.forEach((i, n) => mesh.setMatrixAt(n, _m.makeRotationX(this.down[i] * DIP).premultiply(this.keys[i].rest)));
        mesh.instanceMatrix.needsUpdate = true;
      }
    }
    if (this.open !== this.openTo) {
      this.open = Math.abs(this.open - this.openTo) < 0.003 ? this.openTo : damp(this.open, this.openTo, 5, dt);
      this.lid.quaternion.copy(this.lid0).multiply(this.q.setFromAxisAngle(X, -1.2 * this.open));
    }
  }
  end() {
    this.off?.();
    this.organist?.dispose();
  }
}
const X = new THREE.Vector3(1, 0, 0);
const _m = new THREE.Matrix4();
/** The hinge of a key: at the back of it, on the bow of the keyboard. */
function hinge(deck, x, R, d) {
  const a = x / R;
  const m = new THREE.Matrix4().makeRotationY(-a).setPosition(Math.sin(a) * R, 0, R - Math.cos(a) * R);
  return m.multiply(new THREE.Matrix4().makeTranslation(0, 0, -d)).premultiply(deck);
}

/**
 * Two hands on two keyboards, on a body that is sitting down. The body thinks it is holding something, and that both hands belong on it; what it
 * is holding is the tune. k: how much (0 its own hands, 1 the keys).
 */
export class Organist {
  constructor(body, manuals) {
    this.b = body;
    this.M = manuals;
    this.k = this.to = 0;
    manuals.organist = this;
    this.hands = [
      { s: -1, x: new THREE.Vector3(), notes: [], dip: 0, deck: 0 },
      { s: 1, x: new THREE.Vector3(), notes: [], dip: 0, deck: 0 },
    ];
    this.hands[0].x.copy(manuals.spot(0, 55));
    this.hands[1].x.copy(manuals.spot(0, 72));
    const me = this;
    const grip = () => ({ w: 0, R: new Float32Array(9) });
    this.held = { gun: true, tL: new Float32Array(3), tR: new Float32Array(3), gripL: grip(), gripR: grip(), place: () => me.place(), settle() {} };
    this.solve = body.solve;
    body.solve = function (P) {
      if (me.k < 0.01) return me.solve.call(this, P);
      const { held } = this;
      const [a, b] = this.claimed;
      this.claimed[0] = this.claimed[1] = 1 - me.k;
      this.held = me.held;
      me.solve.call(this, P);
      this.held = held;
      this.claimed[0] = a;
      this.claimed[1] = b;
    };
  }
  play(on = true) {
    this.to = on ? 1 : 0;
    this.M.playing = on;
  }
  note(deck, midi, dur, part) {
    const h = this.hands[part === 'tenor' || part === 'his part' ? 0 : 1];
    h.notes.push({ deck, midi, end: this.M.t + dur });
    h.dip = 1;
  }
  update(dt) {
    this.k = damp(this.k, this.to, 3, dt);
    for (const h of this.hands) {
      h.notes = h.notes.filter((n) => n.end > this.M.t);
      h.dip = damp(h.dip, 0, 8, dt);
      const n = h.notes;
      if (n.length) {
        const top = n[n.length - 1];
        const mean = n.filter((q) => q.deck === top.deck).reduce((s, q, _, l) => s + q.midi / l.length, 0);
        h.deck = top.deck;
        h.want = this.M.spot(top.deck, Math.round(mean), 0, 0.035, h.want || new THREE.Vector3());
      }
      if (h.want) h.x.lerp(h.want, 1 - Math.exp(-13 * dt));
    }
  }
  place() {
    const { b, held, M } = this;
    b.root.updateMatrixWorld();
    _inv.copy(b.root.matrixWorld).invert();
    const f = matrixOf(M.F.decks[0], _d);
    // fingers into the organ and a little down; palms at the keys
    for (const h of this.hands) {
      const S = h.s < 0 ? b.limbs.L : b.limbs.R;
      _y.set(h.s * -0.16, -0.36, -0.92).transformDirection(f);
      _x.set(h.s * -0.1, -0.93, 0.36).transformDirection(f);
      _x.addScaledVector(_y, -_x.dot(_y)).normalize();
      _w.copy(h.x).addScaledVector(_y, -0.165);
      _w.y += 0.022 - 0.012 * h.dip;
      _w.applyMatrix4(_inv);
      _y.transformDirection(_inv);
      _x.transformDirection(_inv);
      const t = h.s < 0 ? held.tL : held.tR;
      t[0] = _w.x;
      t[1] = _w.y;
      t[2] = _w.z;
      const g = h.s < 0 ? held.gripL : held.gripR;
      turnTo(g.R, 0, _y.x, _y.y, _y.z, _x.x, _x.y, _x.z, S.handRest);
      g.w = this.k;
      const o = h.s > 0 ? ARM : 0;
      const { P } = b;
      P[POSE.curlL + o] += (0.42 + 0.2 * h.dip - P[POSE.curlL + o]) * this.k;
      P[POSE.indexL + o] += (0.3 + 0.26 * h.dip - P[POSE.indexL + o]) * this.k;
      P[POSE.thumbL + o] += (0.25 - P[POSE.thumbL + o]) * this.k;
    }
  }
  dispose() {
    if (this.b.solve !== this.solve) this.b.solve = this.solve;
  }
}
const _inv = new THREE.Matrix4();
const _d = new THREE.Matrix4();
const _x = new THREE.Vector3();
const _y = new THREE.Vector3();
const _w = new THREE.Vector3();

/** Sitting down at it yourself. Anything at all. */
class Playing5 extends Toy5 {
  constructor(G, L, o) {
    super(G, L, o);
    const M = (this.M = this.W.organ);
    this.view.sway = 0.3;
    this.look(M.F.manuals, [0, 0.66, 0.56], [0, 0.02, -0.12], 56, 74, 1.1);
    this.cur = new Cursor(G);
    this.cur.targets = M.keys.map((k, i) => ({ i, at: M.spot(k.deck, k.midi, 0, k.black ? 0.012 : 0.02), r: k.black ? 0.009 : 0.0125, px: 9 }));
    this.pipe = 0;
    this.on = -1;
    G.music?.prepare?.(...PIPES.map((p) => `stop/${p}`));
    this.was = G.music?.name;
    this.S.music('silence');
    this.tell();
  }
  tell() {
    const { G } = this;
    const how = { touch: 'Touch the keys', pad: 'Stick and A to play' }[G.input.device] || 'Play. Hold and slide';
    G.hud.prompt(`${how}. Upper row: ${PIPES[(this.pipe + 1) % 4]}`);
  }
  work(dt) {
    const { cur, G } = this;
    cur.update(dt);
    if (G.input.hit('reload') || G.input.hit('ring')) {
      this.pipe = (this.pipe + 1) % 4;
      this.S.sound('stop', this.M.F.manuals);
      this.tell();
    }
    const i = cur.down && cur.over ? cur.over.i : -1;
    if (i !== this.on && (i >= 0 || !cur.down)) this.key(i);
  }
  key(i) {
    const { M, G } = this;
    if (this.on >= 0) {
      const k = M.keys[this.on];
      M.release(k.deck, k.midi);
      G.music?.noteOff?.(k.midi, this.sung);
    }
    this.on = i;
    if (i < 0) return;
    const k = M.keys[i];
    this.sung = PIPES[(this.pipe + k.deck) % 4];
    M.press(k.deck, k.midi);
    G.music?.noteOn?.(k.midi, this.sung, 0.8);
    this.played = (this.played || 0) + 1;
    if (this.played === 4) G.hud.prompt(null); // it lies across the lowest row
  }
  auto(dt) {
    this.bt = (this.bt || 0) + dt;
    const n = Math.floor(this.bt / 0.4);
    if (n === this.bn || this.leaving) return;
    this.bn = n;
    if (n > 9) return void this.leave({});
    this.key(this.M.find.get(200 * (n % 2) + 60 + [0, 4, 7, 12, 7, 4, 0, 5, 9, 12][n]) ?? -1);
  }
  letGo() {
    this.key(-1);
    this.cur?.dispose();
    this.cur = null;
    if (this.was && !this.left) this.S.music(this.was);
    this.left = true;
  }
}
MODES.organ5 ??= async () => ({ create: (G, L, o) => new Playing5(G, L, o) });
export { seat };

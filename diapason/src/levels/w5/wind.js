// The wind desk: twelve stops and a card. Every one of them is a sound, and only five of them belong together today. When the desk
// looks like the card, the lung underneath turns over, and from then on the floor breathes.
import * as THREE from 'three';
import { clamp, damp } from '../../core/util.js';
import { needle, stopKnob } from '../../gfx/decks/front/desks.js';
import { Cursor } from '../../modes/common.js';
import { MODES } from '../index.js';
import { Live, matrixOf, pointOf } from './live.js';
import { Toy5, remark } from './toy.js';

// name: [note, pipe, loudness, feet, inches, which remark if it is out and should not be]
const VOICE = [
  ['Lark', 88, 'flute', 0.3, 0.1, 0.05],
  ['Gale', 58, 'reed', 0.26, 0.2, 0.3, 2],
  ['Draught', 63, 'flute', 0.4, 0.1, 0.2, 1],
  ['Sigh', 64, 'flute', 0.5, 0.12, 0.06],
  ['Kettle', 76, 'principal', 0.22, 0.16, 0.12],
  ['Gust', 70, 'reed', 0.2, 0.14, 0.24, 1],
  ['Yawn', 41, 'pedal', 0.55, 0.3, 0.1, 0],
  ['Bellow', 44, 'pedal', 0.6, 0.34, 0.3, 0],
  ['Breeze', 69, 'flute', 0.42, 0.12, 0.08],
  ['Squall', 82, 'reed', 0.18, 0.1, 0.3, 2],
  ['Puff', 57, 'principal', 0.34, 0.12, 0.1],
  ['Lull', 51, 'pedal', 0.5, 0.2, 0.06, 0],
];
const CARD = [0, 3, 4, 8, 10];
const MUDDLE = [1, 4, 6, 8, 9]; // as the last person left it
const BREATH = 9; // seconds, in and out
const IN = 0.02;
const OUT = 0.072;

export class WindDesk extends Live {
  constructor(S, L, W) {
    super(L);
    this.S = S;
    const F = (this.F = W.F.wind);
    const f0 = F.stops[2];
    this.at = [f0.x, f0.y + 0.1, f0.z];
    this.out = F.stops.map((_, i) => MUDDLE.includes(i));
    this.k = this.out.map((o) => (o ? 1 : 0));
    this.knobs = this.many((b) => stopKnob(b, { out: 0.05 }), 12);
    this.m = F.stops.map((f) => matrixOf(f));
    // a coloured hand on each gauge: it wants to lie on the black one
    const mid = F.stops[2];
    this.hands = [-1, 1].map((s) => this.part((b) => needle(b, { r: 0.092, tint: 0xc8452c }), { ...mid, ...xyz(pointOf(F.stops[s < 0 ? 0 : 5], s < 0 ? -0.255 : 0.255, -0.05, 0.016)) }));
    this.h0 = this.hands[0].quaternion.clone();
    this.g = [0, 0];
    this.breath = 0; // how much of the lung there is
    this.t = 0;
    this.q = new THREE.Quaternion();
    this.stale = true;
    this.lamp = 1;
    this.level = this.levelTo = 1;
    this.levelBy = 1e9;
  }
  get right() {
    return this.out.every((o, i) => o === CARD.includes(i));
  }
  set(i, out) {
    if (this.out[i] === out) return;
    this.out[i] = out;
    this.S.sound(out ? 'stop' : 'stop_push', this.F.stops[i], { rate: 0.94 + (i % 6) * 0.03 });
    if (this.sounding) this.voice(i, out);
  }
  asCard() {
    this.out = this.out.map((_, i) => CARD.includes(i));
    this.breath = 1;
  }
  voice(i, on) {
    const [, midi, pipe, vel] = VOICE[i];
    if (on) this.G.music?.noteOn?.(midi, pipe, vel);
    else this.G.music?.noteOff?.(midi, pipe);
  }
  sound(on) {
    if (this.sounding === on) return;
    this.sounding = on;
    this.out.forEach((o, i) => o && this.voice(i, on));
  }
  move(dt) {
    this.t += dt;
    let moved = this.stale;
    for (let i = 0; i < 12; i++) {
      const v = damp(this.k[i], this.out[i] ? 1 : 0, 16, dt);
      if (Math.abs(v - this.k[i]) > 1e-4) moved = true;
      this.k[i] = v;
    }
    if (moved) {
      this.stale = false;
      this.m.forEach((m, i) => this.knobs.setMatrixAt(i, _m.makeTranslation(0, 0, IN - 0.05 + (OUT - IN) * this.k[i]).premultiply(m)));
      this.knobs.instanceMatrix.needsUpdate = true;
    }
    // the gauges read what is out; the black hands show what the card would make them
    const g = [0, 0];
    this.out.forEach((o, i) => o && ((g[0] += VOICE[i][4]), (g[1] += VOICE[i][5])));
    const puff = Math.sin((this.t / BREATH) * 6.283) * 0.02 * this.breath;
    this.g[0] = damp(this.g[0], clamp(g[0]), 2.6, dt);
    this.g[1] = damp(this.g[1], clamp(g[1]), 2.1, dt);
    this.hands.forEach((h, i) => {
      const flutter = this.right ? 0 : Math.sin(this.t * (17 + i * 5)) * 0.008;
      h.quaternion.copy(this.h0).multiply(this.q.setFromAxisAngle(Z, 2.25 - 4.5 * clamp(this.g[i] + puff + flutter)));
    });
    this.lung(dt);
  }
  /** Bring the lamps on the bridge to k of what they are, over so many seconds. Everything that dims this room goes through here. */
  dim(k, sec = 0) {
    // the lower the lamps, the more of what is left is the window
    const q = clamp((1 - k) * 1.5);
    this.L.W5.mood.to(1 - 0.12 * q, 1 + 0.12 * q, 1 + 0.75 * q, sec);
    this.levelTo = k;
    this.levelBy = sec ? Math.abs(k - this.level) / sec : 1e9;
  }
  /** Nine seconds, in and out: the lamps on the bridge go with it, a very little, and so does whatever you are standing on. */
  lung(dt) {
    const step = this.levelBy * dt;
    this.level += clamp(this.levelTo - this.level, -step, step);
    const a = (this.t % BREATH) / BREATH;
    const k = this.level * (1 + Math.sin(a * 6.283) * 0.035 * this.breath * (this.G.settings.reduce ? 0.3 : 1));
    if (Math.abs(k - this.lamp) > 0.004) {
      this.lamp = k;
      this.L.setPower('bridge', k);
    }
    const side = a < 0.5 ? 0 : 1;
    if (side !== this.side) {
      this.side = side;
      if (this.breath > 0.01) this.S.sound('lung_far', { x: 0, y: -4, z: 0 }, { rate: side ? 0.86 : 1, range: 90, vol: 0.8 });
    }
  }
}
const Z = new THREE.Vector3(0, 0, 1);
const _m = new THREE.Matrix4();
const xyz = ([x, y, z]) => ({ x, y, z });

class Drawing extends Toy5 {
  constructor(G, L, o) {
    super(G, L, o);
    const D = (this.D = this.W.wind);
    this.say = o.miss ? remark(this.S, o.miss, 5) : () => false;
    this.look(D.F.stand, [0, 1.56, -0.16], [0, 1.22, -1.3], 52, 66, 1.1);
    this.cur = new Cursor(G);
    this.cur.targets = D.F.stops.map((f, i) => ({ i, at: pointOf(f, 0, 0, 0.05), r: 0.06, px: 24 }));
    G.music?.prepare?.('stop/flute', 'stop/reed', 'stop/principal', 'stop/pedal');
    this.was = G.music?.name;
    this.S.music('silence');
    this.S.wait(0.5).then(() => !this.leaving && D.sound(true));
    // it is on the desk, under the stops; on a small screen it is too small to read there
    if (innerWidth < 900) this.S.hint(`The card: ${CARD.map((i) => VOICE[i][0]).join(', ')}`, 9);
  }
  work(dt) {
    const { cur, D, G } = this;
    cur.update(dt);
    const i = cur.over?.i;
    if (i !== this.over) {
      this.over = i;
      G.hud.prompt(i === undefined ? 'Make the desk look like the card' : `${D.out[i] ? 'Push in' : 'Draw'} ${VOICE[i][0]}`);
    }
    if (cur.hit?.i !== undefined && !this.ok) this.pull(cur.hit.i);
  }
  pull(i) {
    const { D } = this;
    D.set(i, !D.out[i]);
    this.over = -1;
    this.G.input.rumble?.(0.15, 0.2, 60);
    if (D.out[i] && !CARD.includes(i)) this.say(VOICE[i][6] ?? 2);
    if (!D.right) return void (D.breath = 0);
    if (this.o.free) return void (D.breath = 1);
    this.ok = true;
    this.turnOver();
  }
  /** It groans, which is good, and then she turns over. */
  async turnOver() {
    const { S, D } = this;
    this.G.hud.prompt(null);
    S.sound('hull_lean', { x: 0, y: -2, z: 2 }, { rate: 0.8 });
    await S.wait(1.3);
    S.sound('lung_far', { x: 0, y: -4, z: 0 }, { range: 90 });
    S.shake(0.16);
    D.t = 0;
    D.breath = 1;
    if (this.leaving) return;
    this.look(D.F.stand, [0, 1.74, 0.2], [-0.6, 2.2, -8], 58, 0, 1.6);
    await S.wait(2.4);
    this.leave({ win: true }, 1.1);
  }
  auto(dt) {
    this.bt = (this.bt || 0) + dt;
    if (this.bt < 0.5 || this.t < 1.6 || this.ok || this.leaving) return;
    this.bt = 0;
    const { D } = this;
    const i = D.out.findIndex((o, k) => o !== CARD.includes(k));
    if (i >= 0) this.pull(i);
    else if (this.o.free) this.leave({});
  }
  letGo() {
    this.D.sound(false);
    this.cur?.dispose();
    this.cur = null;
    if (this.was && !this.left) this.S.music(this.was);
    this.left = true;
  }
}
MODES.wind5 ??= async () => ({ create: (G, L, o) => new Drawing(G, L, o) });

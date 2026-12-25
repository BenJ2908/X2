// Signals: three lamps and three wide keys. They say something; you say it back, out of politeness; and somewhere far down the left
// tine, where Battery Nine has been on its own since breakfast, a light says it too.
import * as THREE from 'three';
import { damp } from '../../core/util.js';
import { lens, signalKey } from '../../gfx/decks/front/desks.js';
import { Cursor } from '../../modes/common.js';
import { MODES } from '../index.js';
import { Live, pointOf } from './live.js';
import { Toy5, remark } from './toy.js';

const TINT = [0xff5a3c, 0xffb648, 0x6fe0a8];
const NOTE = [69, 73, 76];
const WORDS = [
  [0, 1, 2],
  [2, 0, 1, 1],
  [0, 2, 1, 2, 0],
];
const PAD = ['prev', 'up', 'next'];

/** A lamp on the inner face of the left tine, twenty kilometres off. It lives in the view outside. */
class Far {
  constructor(L) {
    const bd = L.backdrop;
    if (!bd?.scene) return;
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const g = c.getContext('2d');
    const r = g.createRadialGradient(32, 32, 1, 32, 32, 32);
    r.addColorStop(0, 'rgba(255,255,255,1)');
    r.addColorStop(0.18, 'rgba(255,236,200,.75)');
    r.addColorStop(0.5, 'rgba(255,190,110,.16)');
    r.addColorStop(1, 'rgba(255,170,90,0)');
    g.fillStyle = r;
    g.fillRect(0, 0, 64, 64);
    this.map = new THREE.CanvasTexture(c);
    this.mat = new THREE.SpriteMaterial({ map: this.map, blending: THREE.AdditiveBlending, depthTest: false, depthWrite: false, transparent: true, fog: false });
    this.mat.toneMapped = false;
    this.s = new THREE.Sprite(this.mat);
    this.s.position.set(-17.5, 4.5, -168);
    this.s.renderOrder = 50;
    this.s.visible = false;
    bd.scene.add(this.s);
    this.k = 0;
    this.want = 0;
  }
  update(dt) {
    if (!this.s) return;
    this.k = damp(this.k, this.want, this.want > this.k ? 26 : 9, dt);
    this.s.visible = this.k > 0.01;
    this.mat.color.setRGB(9 * this.k, 6.4 * this.k, 3.4 * this.k);
    this.s.scale.setScalar(5 + 7 * this.k);
  }
  dispose() {
    this.s?.removeFromParent();
    this.mat?.dispose();
    this.map?.dispose();
  }
}

export class Signals extends Live {
  constructor(S, L, W) {
    super(L);
    this.S = S;
    const F = (this.F = W.F.signals);
    this.lit = F.lamps.map((f, i) => this.part((b) => lens(b, { r: f.r, tint: TINT[i], power: 5 }), f));
    this.dark = F.lamps.map((f, i) => this.part((b) => lens(b, { r: f.r, tint: dim(TINT[i]), on: false }), f));
    this.keys = F.keys.map((f, i) => this.part((b) => signalKey(b, { tint: TINT[i] }), f));
    this.base = this.keys.map((m) => m.quaternion.clone());
    this.down = [0, 0, 0];
    this.want = [0, 0, 0];
    this.on = [0, 0, 0];
    this.far = new Far(L);
    this.q = new THREE.Quaternion();
    this.X = new THREE.Vector3(1, 0, 0);
    this.idleAt = 3;
    this.t = 0;
  }
  lamp(i, on) {
    this.on[i] = on ? 1 : 0;
    if (on) {
      const f = this.F.lamps[i];
      this.S.sound('switch', f, { vol: 0.35, rate: 1 + i * 0.12, range: 14 });
      this.G.music?.noteOn?.(NOTE[i], 'flute', 0.5);
    } else this.G.music?.noteOff?.(NOTE[i], 'flute');
  }
  move(dt) {
    this.t += dt;
    this.far.update(dt);
    // when nobody is at it, it talks to itself, very quietly
    if (!this.busy && this.t > this.idleAt) {
      this.idleAt = this.t + 0.25 + Math.random() * (this.quietOn ? 0.3 : 2.4);
      this.quietOn = !this.quietOn;
      if (this.quietOn) this.on[Math.floor(Math.random() * 3)] = 1;
      else this.on.fill(0);
    }
    for (let i = 0; i < 3; i++) {
      this.lit[i].visible = this.on[i] > 0;
      this.dark[i].visible = !this.lit[i].visible;
      this.down[i] = damp(this.down[i], this.want[i], 30, dt);
      this.keys[i].quaternion.copy(this.base[i]).multiply(this.q.setFromAxisAngle(this.X, this.down[i] * 0.1));
    }
  }
  allOff() {
    for (let i = 0; i < 3; i++) {
      if (this.on[i]) this.lamp(i, false);
      this.want[i] = 0;
    }
  }
  end() {
    this.far.dispose();
  }
}
const dim = (c) => new THREE.Color(c).multiplyScalar(0.34).getHex();

class Answering extends Toy5 {
  constructor(G, L, o) {
    super(G, L, o);
    this.D = this.W.signals;
    this.D.busy = true;
    this.D.allOff();
    G.music?.prepare?.('stop/flute');
    this.say = o.miss ? remark(this.S, o.miss, 5) : () => false;
    this.look(this.D.F.stand, [0, 1.7, 0.28], [0.28, 1.02, -1.6], 58, 46, 1.1);
    this.cur = new Cursor(G);
    // the lamp or its key: anybody who has just seen a red light come on will want to touch the red light
    const keys = this.D.F.keys.map((f, i) => ({ i, at: pointOf(f, 0, 0.01, 0.02), r: 0.085, px: 36 }));
    this.cur.targets = [...this.D.F.lamps.map((f, i) => ({ i, at: pointOf(f, 0, 0, 0.05), r: 0.13, px: 44 })), ...keys];
    this.word = 0;
    this.said = [];
    this.pressed = -1;
    this.free = !!o.free;
    if (this.free) {
      this.turn = true;
      this.G.hud.prompt('Send something');
    } else this.tell(0.9);
  }
  /** They go first. */
  async tell(wait = 0.6) {
    const { S, D, G } = this;
    this.turn = false;
    this.said.length = 0;
    G.hud.prompt('Watch the lamps');
    await S.wait(wait);
    await this.play(WORDS[this.word], (i, on) => D.lamp(i, on), 0.44 - this.word * 0.04);
    if (this.leaving) return;
    this.turn = true;
    G.hud.prompt(`Send the same back. ${WORDS[this.word].length} to send`);
  }
  async play(word, fn, len) {
    for (const i of word) {
      if (this.leaving) return;
      fn(i, true);
      await this.S.wait(len);
      fn(i, false);
      await this.S.wait(len * 0.42);
    }
  }
  work(dt) {
    const { cur, G } = this;
    cur.update(dt);
    const I = G.input;
    let p = -1;
    if (cur.held?.i !== undefined && cur.down) p = cur.held.i;
    if (I.device === 'pad') PAD.forEach((k, i) => I.down(k) && (p = i));
    if (this.bot !== undefined) p = this.bot;
    if (p !== this.pressed) {
      if (this.pressed >= 0) this.up(this.pressed);
      this.pressed = p;
      if (p >= 0) this.key(p);
    }
    if (this.free && this.said.length && this.t > this.lastAt + 1.3 && this.pressed < 0) this.reply();
  }
  up(i) {
    this.D.want[i] = 0;
    this.D.lamp(i, false);
  }
  key(i) {
    const { D, S } = this;
    if (!this.turn) return;
    D.want[i] = 1;
    D.lamp(i, true);
    this.lastAt = this.t;
    this.said.push(i);
    if (this.free) return void (this.said.length > 9 && this.said.shift());
    const w = WORDS[this.word];
    const n = this.said.length - 1;
    if (w[n] !== i) {
      this.turn = false;
      S.sound('denied', D.F.lamps[1]);
      this.misses = (this.misses || 0) + 1;
      if (!this.say(Math.min(2, this.misses - 1))) this.say(2);
      return void S.wait(1.1).then(() => !this.leaving && this.tell(0.9));
    }
    this.G.hud.prompt(n + 1 < w.length ? `Send the same back. ${w.length - n - 1} to send` : null);
    if (n + 1 === w.length) this.sent(w);
  }
  /** Far away, somebody has been waiting for that. */
  async sent(w) {
    const { S, D } = this;
    this.turn = false;
    await S.wait(0.75);
    await this.answer(w);
    if (this.leaving) return;
    this.word++;
    if (this.word >= WORDS.length) return void this.leave({ win: true }, 1.2);
    D.allOff();
    this.tell(0.5);
  }
  async answer(w) {
    const { S, D } = this;
    this.G.hud.prompt('Look: down the left tine');
    this.look(D.F.stand, [0, 1.74, 0.2], [2.6, 2.4, -9], 40, 40, 0.7);
    await S.wait(0.6);
    await this.play(w, (i, on) => {
      D.far.want = on ? 1 : 0;
      if (on) this.G.music?.noteOn?.(NOTE[i] + 12, 'flute', 0.16);
      else this.G.music?.noteOff?.(NOTE[i] + 12, 'flute');
    }, 0.3);
    if (this.leaving) return;
    await S.wait(0.3);
    this.look(D.F.stand, [0, 1.7, 0.28], [0.28, 1.02, -1.6], 58, 46, 0.7);
  }
  async reply() {
    const w = [...this.said];
    this.said.length = 0;
    this.turn = false;
    await this.answer(w);
    this.turn = true;
    if (!this.leaving) this.G.hud.prompt('Send something');
  }
  auto(dt) {
    this.bt = (this.bt || 0) + dt;
    if (!this.turn || this.leaving) return void ((this.bot = -1), (this.bt = 0));
    if (this.free && this.t > 9) return void this.leave({});
    const w = this.free ? [0, 1, 2] : WORDS[this.word];
    const n = Math.floor(this.bt / 0.42);
    this.bot = n < w.length && this.bt % 0.42 < 0.22 ? w[n] : -1;
  }
  letGo() {
    this.D.allOff();
    this.D.far.want = 0;
    for (const n of NOTE) this.G.music?.noteOff?.(n + 12, 'flute');
    this.D.busy = false;
    this.cur?.dispose();
    this.cur = null;
  }
}
MODES.signals5 ??= async () => ({ create: (G, L, o) => new Answering(G, L, o) });

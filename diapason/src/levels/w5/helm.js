// The helm: a brass wheel, two bubbles, and sixty kilometres that do what the wheel says about two seconds later.
// Turn toward the bubble. First the little one, which is her nose, then the large one, which is everything.
import * as THREE from 'three';
import { clamp, damp } from '../../core/util.js';
import { bubble, helmWheel } from '../../gfx/decks/front/desks.js';
import { MODES } from '../index.js';
import { Live, pointOf } from './live.js';
import { Toy5, remark } from './toy.js';

const GAIN = 0.021; // lean for each radian of wheel
const FULL = { large: 0.095, little: 0.075 }; // lean at which a bubble is at the end of its glass
export const ASTRAY = { roll: 0.078, pitch: -0.055 }; // how they have let her drift, for you

export class Helm extends Live {
  constructor(S, L, W) {
    super(L);
    this.F = W.F.helm;
    this.trim = W.trim;
    const f = this.F.wheel;
    this.wheel = this.part((b) => helmWheel(b), f);
    this.at = [f.x, f.y + 0.3, f.z];
    this.rest = this.wheel.quaternion.clone();
    this.large = this.part((b) => bubble(b), this.F.bubble);
    this.small = this.part((b) => bubble(b), W.little);
    // fatter than a real one, so that it can be read from behind the wheel
    this.large.scale.set(1.9, 1.16, 1.16);
    this.small.scale.set(1.5, 1.16, 1.16);
    this.ranges = [this.F.bubble.range, W.little.range];
    this.a = 0; // how far the wheel has been turned, clockwise
    this.v = 0;
    this.x = [0, 0];
    this.spin = new THREE.Quaternion();
    this.Z = new THREE.Vector3(0, 0, 1);
  }
  move(dt) {
    this.wheel.quaternion.copy(this.rest).multiply(this.spin.setFromAxisAngle(this.Z, -this.a));
    // a bubble goes to the high side, and is in more of a hurry than the station
    const T = this.trim;
    const to = [-T.roll / FULL.large, -T.pitch / FULL.little];
    [this.large, this.small].forEach((m, i) => {
      this.x[i] = damp(this.x[i], clamp(to[i], -1, 1), 7, dt);
      const f = i ? this.W_little : this.F.bubble;
      const p = pointOf(f || (this.W_little = this.L.W5.little), this.x[i] * this.ranges[i], 0, 0);
      m.position.set(...p);
    });
  }
}

class Trimming extends Toy5 {
  constructor(G, L, o) {
    super(G, L, o);
    const H = (this.H = this.W.helm);
    this.T = this.W.trim;
    this.say = o.miss ? remark(this.S, o.miss) : () => false;
    // over the top of the wheel, with the large level lying along its rim and the view above that
    this.look(H.F.stand, [0, 1.9, 0.1], [0.3, 0.98, -3], 62, 58, 1.1);
    this.hub = pointOf(H.F.wheel, 0, 0, 0);
    this.vel = 0;
    this.on(o.which || (o.free ? 'large' : 'little'));
    this.loop = G.audio?.loop?.('w5:wheel', 'crank_run', H.F.wheel, { vol: 0, range: 12 });
  }
  /** The wheel takes hold of one bubble. Whatever it is at, that is where the wheel starts from. */
  on(which) {
    const { T, H } = this;
    this.which = which;
    this.a0 = H.a;
    this.off = which === 'large' ? T.wantRoll : T.wantPitch;
    this.first = Math.abs(this.off);
    this.side = Math.sign(this.off) || 1;
    this.calm = 0;
    this.w = undefined;
    this.S.sound('latch', H.F.wheel, { vol: 0.6 });
    this.tell();
  }
  tell() {
    const { G, which } = this;
    const how = { touch: 'Turn the wheel with a finger', pad: 'Turn the wheel: left stick' }[G.input.device] || 'Turn the wheel: drag it, or A and D';
    G.hud.prompt(`${how}. ${which === 'large' ? 'Large' : 'Little'} bubble`);
  }
  get error() {
    return this.which === 'large' ? this.T.roll : this.T.pitch;
  }
  /** Clockwise from a hand on the rim: how far the pointer has gone round the hub since the last frame. */
  hand() {
    const I = this.G.input;
    if (!I.down('fire')) return void (this.last = null);
    const cam = this.G.engine.camera;
    const v = _v.set(...this.hub).project(cam);
    const x = I.pointer.x - (v.x * 0.5 + 0.5) * innerWidth;
    const y = I.pointer.y - (0.5 - v.y * 0.5) * innerHeight;
    const r = Math.hypot(x, y);
    const a = Math.atan2(y, x);
    let d = 0;
    if (this.last !== null && this.last !== undefined && r > 14) {
      d = a - this.last;
      d -= Math.round(d / 6.2832) * 6.2832;
      // near the hub a small movement would be half a turn: nobody's hand does that
      d = clamp(d, -0.5, 0.5) * clamp(r / 60, 0.2, 1);
    }
    this.last = a;
    return d;
  }
  work(dt) {
    const { H, T, G } = this;
    const I = G.input;
    const d = this.hand();
    const turn = clamp((I.move?.x || 0) + (I.down('next') && I.device === 'pad' ? 1 : 0), -1, 1);
    if (d !== undefined && d !== null && !this.auto_) this.vel = damp(this.vel, d / Math.max(dt, 1e-3), 26, dt);
    else {
      // a tap is a little, and holding on is a lot
      this.lean = turn ? (this.lean || 0) + dt : 0;
      this.vel = damp(this.vel, turn * Math.min(3, 1.2 + this.lean * 1.7), turn ? 6 : 9, dt);
    }
    if (d) this.held = this.t;
    H.a += this.vel * dt;
    const w = clamp(this.off + (H.a - this.a0) * GAIN, -0.12, 0.12);
    // against the stop the wheel does not go on turning
    if (Math.abs(w) >= 0.12) H.a = this.a0 + (w - this.off) / GAIN;
    this.notch(w, !d);
    if (this.which === 'large') T.want(w, T.wantPitch);
    else T.want(T.wantRoll, w);
    this.loop?.set?.({ vol: clamp(Math.abs(this.vel) * 0.22, 0, 0.8), rate: 0.8 + Math.min(0.6, Math.abs(this.vel) * 0.12) });
    this.judge(dt, w);
  }
  /** There is a notch in the wheel where she is level. You can feel that two seconds before you can see it. */
  notch(w, slow) {
    const over = this.w !== undefined && this.w * w <= 0 && this.w !== w;
    this.w = w;
    if (!over || this.t - (this.notched ?? -1) < 0.25) return;
    this.notched = this.t;
    this.S.sound('table_notch', this.H.F.wheel, { vol: 0.6, rate: 1.25 });
    this.G.input.rumble?.(0.2, 0.45, 60);
    if (slow) this.vel *= 0.2;
  }
  judge(dt, w) {
    const e = this.error;
    const v = this.which === 'large' ? this.T.vr : this.T.vp;
    if (Math.abs(v) > 0.058) this.say(0); // soup
    else if (this.first && Math.abs(w) > this.first * 1.22 && Math.sign(w) === this.side) this.say(1);
    else if (Math.abs(this.vel) > 8) this.say(2);
    const good = Math.abs(e) < 0.0052 && Math.abs(v) < 0.006 && Math.abs(w) < 0.007;
    this.calm = good ? this.calm + dt : 0;
    if (this.calm < 0.7 || this.o.free) {
      if (this.o.free && this.calm > 0.7 && !this.rang) this.ring();
      if (!good) this.rang = false;
      return;
    }
    this.ring();
    if (this.which === 'large') this.T.want(0, this.T.wantPitch);
    else this.T.want(this.T.wantRoll, 0);
    if (this.which === 'little') return void this.on('large');
    this.leave({ win: true }, 1.4);
  }
  ring() {
    this.rang = true;
    this.S.sound('button_ting', this.H.F.bubble, { rate: this.which === 'large' ? 0.8 : 1.1 });
    this.G.input.rumble?.(0.1, 0.3, 90);
  }
  /** The test pilot turns it the right way, a bit too far, and back. */
  auto(dt) {
    if (this.leaving || this.t < 1.2) return;
    this.auto_ = true;
    const to = this.a0 - this.off / GAIN;
    const e = to - this.H.a;
    if (this.o.free && this.t > 6) return void this.leave({});
    this.H.a += clamp(e * 1.6, -3, 3) * dt;
  }
  letGo() {
    this.loop?.stop?.(0.3);
    this.loop = null;
  }
}
const _v = new THREE.Vector3();
MODES.helm5 ??= async () => ({ create: (G, L, o) => new Trimming(G, L, o) });

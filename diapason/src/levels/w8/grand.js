// The organ on the bridge. Until he is asked not to, he plays it sitting down. Then it gets up, walks over the desks to the stage in front of
// the window, and is the Grand. The last movement is the tune itself: he plays a line, and in the gap at the end of it there is a silence with
// its last lung open, where the answer belongs.
import { Grand } from '../../actors/brains/grand.js';
import { disband } from '../../actors/brains/squad.js';
import { KINDS } from '../../actors/enemies.js';
import { TUNE, ANSWER } from '../../audio/score.js';
import { clamp, smooth } from '../../core/util.js';
import { DESK } from './map.js';

/** The way down from the top tier: between the desks, round the strike desk, to the stage. */
const WAY = [[-8.6, 18.6], [-6.6, 9.4], [-4.6, -1], [-6.6, -8], [-6.4, -15.5], [0, -20.4]]; // prettier-ignore
const STRIDE = 4.4; // metres a second, over everything
/** Where it goes when it has nothing left to breathe with: to one side, out of the way of the window, and it is an organ again. */
const ASIDE = [[-4.6, -18.6], [-9.3, -18.9]]; // prettier-ignore
const ASIDE_YAW = -2.05; // he faces the desk
const BEAT = 0.4; // seconds a beat of the tune lasts when he plays it at you
const GAP = 4.2; // seconds of silence at the end of a line
const FLANK = [-1.38, 0, 1.38]; // which way each of its lungs looks: right side, belly, left side
const SHOULDER = 0.88; // how far it turns aside to breathe with a lung that is on its side

export class Console extends Grand {
  constructor(G, m, o) {
    super(G, 'grand', m, o, KINDS.grand);
    this.folded = true;
    this.immortal = true;
    this.ghost = true; // it is an organ. Nobody shoots at an organ
    this.phrase = 0;
    this.shoulder = -1;
    this.answered = 0;
    this.solid = true;
    this.body.setPose('organ');
  }
  think(dt) {
    if (this.beaten) {
      this.t += dt;
      return void this.job.step(dt);
    }
    if (!this.folded) return super.think(dt);
    this.t += dt;
    if (!this.job.step(dt) && this.folded) this.job.start('organ', this.sit());
  }
  _steer(dt) {
    if (this.marching) return this._advance(dt);
    super._steer(dt);
  }
  /** With its belly gone it has to turn a shoulder to whoever it is playing at, or it has nothing to breathe with. */
  face(p) {
    super.face(p);
    if (this.shoulder >= 0) this.wantYaw -= Math.sign(FLANK[this.shoulder]) * SHOULDER;
  }
  /** Which side it turns: the lung that needs the least turning. -1 while the belly still works. */
  sideways() {
    this.shoulder = this.chest[1] > 0 ? -1 : this._nearest(this.G.player.pos);
  }
  weakPoint(out) {
    if (this.open) this.mark = this._nearest(this.G.player.pos);
    return super.weakPoint(out);
  }
  *breathe() {
    this.sideways();
    try {
      yield* super.breathe();
    } finally {
      this.shoulder = -1;
    }
  }
  *sit() {
    while (!this.called) yield 0;
    yield* this.rise();
    yield* this.march(WAY);
    this.ready();
  }
  /** It has got legs. */
  *rise() {
    const { G } = this;
    const at = { x: this.pos.x, y: this.pos.y + 0.4, z: this.pos.z };
    this.body.setPose('stand');
    this.sound('grand_rise', { range: 120 });
    this.sound('steam_burst', { range: 80 });
    G.player.shake(0.7);
    G.fx.quake?.(0.8);
    for (const [x, z] of [[-1, 0], [1, 0], [0, 1], [0, -1]]) G.fx.steam(at, { x, y: 0.3, z }, { sec: 2.2, size: 1.8 }); // prettier-ignore
    yield 3.4;
    this.up = true;
  }
  /** Over the desks and down the tiers, in long steps, looking where it is going. */
  *march(way, stride = STRIDE) {
    this.marching = this.fly = true;
    this.watch = false;
    let i = 1;
    yield (dt) => {
      if (dt <= 0) return false;
      const [x, z] = way[i];
      const dx = x - this.pos.x;
      const dz = z - this.pos.z;
      const d = Math.hypot(dx, dz);
      const v = stride * (i === way.length - 1 ? clamp(d / 2.5, 0.25, 1) : 1);
      this.vel.set((dx / d) * v, 0, (dz / d) * v);
      const f = this.L.phys.floor(this.pos.x, this.pos.z, this.pos.y + 1.6, 6) ?? this.pos.y;
      this.vel.y = clamp((f - this.pos.y) * 3.2, -3.4, 3.4);
      this.wantYaw = Math.atan2(-dx, -dz);
      this.yaw += clamp(Math.atan2(Math.sin(this.wantYaw - this.yaw), Math.cos(this.wantYaw - this.yaw)), -1.5 * dt, 1.5 * dt);
      const P = this.G.player;
      const near = Math.hypot(P.pos.x - this.pos.x, P.pos.z - this.pos.z);
      if (near < 2.6 && Math.abs(P.pos.y - this.pos.y) < 3) {
        P.vel.x += ((P.pos.x - this.pos.x) / near) * 40 * dt;
        P.vel.z += ((P.pos.z - this.pos.z) / near) * 40 * dt;
      }
      this.L.screens?.topple(this.pos, 2.4);
      if (d < (i === way.length - 1 ? 0.3 : 0.9)) i++;
      return i >= way.length;
    };
    this.vel.set(0, 0, 0);
    this.marching = this.fly = false;
  }
  *stamp(foot) {
    yield* super.stamp(foot);
    this.L.screens?.topple(this.pos, 5);
  }
  /** On the stage, on its feet, and at work. */
  ready() {
    const [x, z] = WAY.at(-1);
    Object.assign(this.post, { x, z, y: 0, yaw: Math.PI });
    this.folded = this.ghost = this.immortal = false;
    this.up = true;
    this.setTarget(this.G.player);
    this.spot?.();
  }
  /** For a checkpoint: standing there already, with n of its lungs gone. */
  wake(n) {
    const [x, z] = WAY.at(-1);
    this.job.stop();
    this.pos.set(x, 0, z);
    this.yaw = this.wantYaw = Math.PI;
    this.body.setPose('stand');
    this.body.k.sit = 0;
    for (let i = 0; i < n; i++) {
      const c = [1, 0, 2][i];
      this.chest[c] = 0;
      this.body.breakChest(c);
    }
    this.movement = n;
    this.hp = this.chest.reduce((a, c) => a + c, 0);
    this.ready();
  }

  // ---- when it is over ------------------------------------------------------------------------------------------------------
  /** It has no breath left. It does not fall, and it does not burst. It goes and sits down. */
  fall() {
    if (!this.beaten) this.finale();
  }
  finale() {
    const { G } = this;
    this.beaten = this.ghost = this.immortal = true;
    this.hp = 0;
    G.save.data.stats.kills++;
    this.watch = this.aiming = this.open = false;
    this.shoulder = -1;
    for (const n of TUNE.flat()) this.hush(n.midi);
    G.player.wind.set(0, 0, 0);
    G.combat.shots.forEach((s) => s.by === this && (s.life = 0));
    G.hud?.boss?.(null);
    disband(this.band);
    this.tell('down');
    this.job.start('bow', this.bow());
  }
  *bow() {
    this.body.setPose('kneel');
    yield 3.4;
    this.body.setPose('stand');
    this.sound('grand_lift', { range: 90, vol: 0.6, rate: 0.8 });
    yield 2;
    yield* this.march([[this.pos.x, this.pos.z], ...ASIDE], 1.7);
    this.wantYaw = ASIDE_YAW;
    yield 1.6;
    this.body.setPose('organ');
    this.sound('grand_fall', { range: 90, vol: 0.3, rate: 0.8 });
    yield 2.8;
    // he is still playing, softly. One line. And where the answer goes, he stops
    const t0 = this.t;
    for (const n of TUNE[0]) {
      if (n.at >= 6) break;
      yield () => this.t - t0 >= n.at * 0.62;
      this.G.music.noteOn?.(n.midi, 'flute', 0.5);
      this.later(n.beats * 0.58, () => this.G.music.noteOff?.(n.midi, 'flute'));
    }
    yield 3.4;
    this.body.hands?.(0);
    this.settled = true;
    for (;;) yield 1;
  }
  /** For a shift that begins again at the desk: sitting there already. */
  settle() {
    const [x, z] = ASIDE.at(-1);
    this.job.stop();
    this.beaten = this.ghost = this.immortal = this.settled = this.folded = true;
    this.pos.set(x, 0, z);
    this.yaw = this.wantYaw = ASIDE_YAW;
    this.chest.fill(0);
    for (let i = 0; i < 3; i++) this.body.breakChest(i);
    this.body.setPose('organ');
    this.body.k.sit = 1;
  }

  // ---- the last movement -------------------------------------------------------------------------------------------------
  *fight() {
    if (this.fresh !== null) {
      this.fresh = null;
      this.bar();
      this.tell('start');
      this.watch = true;
      this.sound('grand_chord', { range: 120 });
      yield 1.2;
    }
    while (this.movement < 2) yield* this.round();
    yield* this.approach();
    for (;;) {
      if (!this.foe) yield 0.5;
      else yield* this.line();
    }
  }
  /** One round of the first two movements: some pieces, then it has to breathe. */
  *round() {
    if (!this.foe) return void (yield 0.5);
    const n = 2 + (this.G.save.data.difficulty === 2 ? 1 : 0);
    for (let i = 0; i < n; i++) {
      yield* this.approach();
      yield* this[this.choose()]();
      yield (0.5 + Math.random() * 0.4) * this.mind.skill.rest;
    }
    yield* this.breathe();
  }
  /** One line of the tune, a note at a time, and then the gap. */
  *line() {
    const { G } = this;
    const notes = TUNE[this.phrase % TUNE.length];
    const beat = BEAT / Math.sqrt(this.mind.skill.speed ?? 1);
    this.tell('line', { phrase: this.phrase % TUNE.length });
    this.watch = true;
    this.sideways(); // it plays this movement in profile: the lung it has left is on your side of it, shut, until the gap
    yield* this.cue([4, 5, 3, 6], 0.7);
    const t0 = this.t;
    for (const n of notes) {
      if (n.at >= 6) break;
      yield () => this.t - t0 >= n.at * beat;
      this.sing(n, n.beats * beat);
    }
    yield () => this.t - t0 >= 6 * beat;
    this.body.setPose('inhale');
    yield 0.25;
    yield* this.gap();
    this.phrase++;
  }
  /** A note of it: heard, seen on the pipes, and coming at you in a little fan. */
  sing(n, sec) {
    const { G } = this;
    const at = this.bearing(this.mind.skill.lead * 0.6);
    const pipe = clamp(Math.round((n.midi - 62) / 1.9), 0, 9);
    this.body.setPose('play');
    G.music.noteOn?.(n.midi, 'principal', 0.95);
    G.music.noteOn?.(n.midi - 12, 'principal', 0.7);
    this.later(sec * 0.92, () => this.hush(n.midi));
    const k = n.beats >= 1.5 ? 2 : n.beats >= 1 ? 1 : 0;
    for (let i = -k; i <= k; i++) this.note(clamp(pipe + i, 0, 9), at.yaw + i * 0.085, at.d, { speed: 13 + (n.beats < 1 ? 3 : 0) });
  }
  hush(m) {
    this.G.music.noteOff?.(m, 'principal');
    this.G.music.noteOff?.(m - 12, 'principal');
  }
  *gap() {
    this.open = true;
    this.tell('inhale');
    this.sound('grand_breath', { range: 90, vol: 0.7 });
    let t = 0;
    try {
      yield (dt) => {
        t += dt;
        const k = smooth(clamp(t / 0.4));
        for (let i = 0; i < 3; i++) if (this.chest[i] > 0) this.body.setChest(i, k);
        if (t > 0.4 && !this.told) {
          this.told = true;
          this.tell('open');
        }
        return t >= GAP;
      };
    } finally {
      this.open = false;
      this.told = false;
      for (let i = 0; i < 3; i++) if (this.chest[i] > 0) this.body.setChest(i, 0);
    }
    this.sound('grand_shut', { range: 80 });
    this.tell('shut');
    yield 0.35;
  }
  /** Whoever hits it in the gap is, note by note, playing what belongs there. */
  onHurt(hit, d) {
    super.onHurt(hit, d);
    if (this.movement < 2 || this.hp <= 0) return;
    const now = this.G.time;
    if (now - (this.rang || 0) < 0.16) return;
    this.rang = now;
    const list = ANSWER[this.phrase % ANSWER.length];
    const m = list[this.answered++ % list.length].midi;
    this.G.music.noteOn?.(m, 'flute', 0.8);
    this.later(0.3, () => this.G.music.noteOff?.(m, 'flute'));
  }
}
/** How far from the desk somebody is. */
export const fromDesk = (p) => Math.hypot(p.x - DESK[0], p.z - DESK[2]);

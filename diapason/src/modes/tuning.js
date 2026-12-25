// TUNING. The player's trade: a pitch key on a peg, a strobe drum in front of you, a cable as thick as a tree behind it.
//
//   const r = await S.mode('tuning', { string: 4, at: 'string4', lesson: true });
//
// WHAT HAPPENS
//   The strobe is a slotted brass disc lit by the string's own movement. Flat, the pattern runs to the left; sharp, it runs to
//   the right; true, it stands still. The player turns the key (mouse, A and D, wheel, either stick, a thumb) until the outer
//   rings stand still and holds them while a ring of small brass louvres claps shut round them, then does the same again,
//   finer, for the inner rings. Then the cable sings: a wave runs up it, dust jumps off the railings, the hall answers.
//
// OPTIONS
//   string    what the plate says: 4 -> STRING 4, 'BOURDON' -> as it stands. Also picks the note.
//   at        where the player stands: a mark whose yaw looks at the string, or { at: [x, y, z], ry }, or what placeStrobe()
//             returned. Without it, where the player is.
//   reach     metres from the mark to the middle of the string, straight ahead (1.9, the same as tuningStand)
//   cable     the thing that moves: what placeString() returned, or anything with sing(k, dt). Without one the mode takes the
//             placeString() it finds at `reach`; if there is none either, it puts a sheath that can move over the building's
//             own string: r and up say how big that is (0.34, up to the roof).
//   strobe    what placeStrobe() returned. Without it the mode takes the one that stands on the mark, or brings one.
//   kind      'string' (default) or 'pipe'
//   frame     for a pipe: what tuningPipe(b, { ..., live: true }) returned. The mode brings the collar and a small strobe.
//   lesson    teach it: one short hint at a time, a slower string
//   partials  1 or 2 (default 2): rough, then fine
//   drift     how hard it tries to creep away while you hold it (1)
//   clamped   true, or the point [x, y, z] where something is holding the string. It will not come true. See RESULT.
//   clock     seconds. When they run out the string slips and you start again, with a little longer each time.
//   note      hertz, or a name such as 'A2' or 'F#3'
//   helper    who offers to finish it after three slips or 70 seconds ('Dunnock')
//   quick     a short finish (1 s instead of 3.7 s, and nobody looks up), for one of many
//   stay      the view stays at the instrument afterwards, because another tuning follows at once
//   on        fn(what, info): the moments a level may want to talk over. See MOMENTS.
//
// RESULT
//   { cents, time, perfect, misses, helped }   cents: how far out it was left, time: seconds of work, perfect: never past it,
//                                              never let go of, never slipped. misses: how often it slipped.
//   { clamped: true, time }                    once it is clear that it will not come. The player is left looking at the clamp.
//
// MOMENTS (o.on)
//   'start'                the key is on the peg                  'near'   the pattern has all but stopped, first time
//   'over'  { n }          turned past it                         'stage'  { n } a ring has closed
//   'slip'  { n, why }     the string slipped ('clock', 'tight', 'clamp')
//   'offer'                somebody offers to finish it           'true'   (the result) it is true; the cable starts to sing
//
// ROOM. A stand the size of an engine-room telegraph, on the mark, and 1.2 m clear behind the player. A pipe wants 1.1 m clear in
// front of it. The best looking stand is stand() in build() with placeString() and placeStrobe() in setup(). It also works at a
// tuningStand() with an ordinary string(): then it needs nothing from you but the mark.
//
// EXPORTS
//   create(G, L, o)              the mode
//   stand(b, { at, ry })         build(): the iron step the strobe stands on. at and ry are the numbers of the mark.
//   stringHole(b, { at, r, up })          build(): the collar in the roof and the solid middle of a string that setup() will place
//   placeString(L, { at, r, up, n, ry, waves })  setup(): a whole string that can move. at: where it goes through the floor. up:
//                                         metres to the roof. ry: which way its number faces. waves: how many bellies it swings in
//                                         (by length). Returns it: sing(0..1), run(top), rest (how much it hums by itself, 0.03)
//   placeStrobe(L, { at, ry, string })    setup(): the instrument, there from the start. at: the mark. Returns it.
//   stringRound(S, L, mark, { seconds })  the duty-board job (tuning/round.js): strings on a carousel until the kettle boils
//   placeRound(L, mark)                   setup(): the carousel, there from the start. It is 1.9 to 4.8 m ahead of the mark, 3.4 m wide.
import * as THREE from 'three';
import { View, promise } from './common.js';
import { PipeRig, StringRig, handsOf, ready, standStrobe } from './tuning/rigs.js';
import { Cable } from './tuning/cable.js';
import { roofCollar } from '../gfx/decks/works/strings.js';
import { Peg } from './tuning/peg.js';
import { Voice, hertz, noteFor } from './tuning/voice.js';
import { clamp, damp, lerp, makeRng, noise1, TAU } from '../core/util.js';

/** The whole cable sings its own note, in the octave that is about its size. */
const deep = (hz) => 2 ** (((Math.log2(hz / 110) + 0.55) % 1) - 0.55);
/** Cents at which each ring, from the outside in, can first be seen to move. */
const RINGS = [6.2, 4.4, 1.9, 1.3];
/**
 * gain: cents to a notch. tol: near enough, either way. hold: seconds to hold it there. from: how far out it starts.
 * creep: cents a second it slides while you hold it. fans: which shutters close. ear: hertz of beating for each cent.
 */
const ROUGH = { gain: 2.2, tol: 10, hold: 1.1, from: [38, 52], creep: 3, fans: [0], ear: 0.16, wide: 1 };
const FINE = { gain: 0.7, tol: 3, hold: 1.5, from: [12, 16.5], creep: 1.2, fans: [1], ear: 0.38, wide: 1 };
const ONLY = { gain: 1.7, tol: 6.5, hold: 1.25, from: [30, 46], creep: 2, fans: [0, 1], ear: 0.18, wide: 1.7 };
const EASE = [1.35, 1, 0.75]; // how near is near enough, by difficulty
const STUCK = 70; // seconds of trying before somebody offers to help

const drift = (c, t) => {
  const u = Math.abs(c) / t - 0.4;
  return u <= 0 ? 0 : Math.sign(c) * Math.min(26, 0.5 * Math.pow(u, 1.9));
};
/** The same lesson in two trades. */
const WORDS = {
  tee: {
    it: 'string',
    turn: 'Turn the key to the right',
    drag: 'Drag to the right to turn the key.',
    fine: 'Now the inner rings. Smaller turns.',
    high: 'It runs right: too high. Turn to the left.',
    past: 'Too far: it runs right. Ease the key back to the left.',
    low: 'Too far back: it runs left. Turn to the right again.',
    tight: 'Too tight: it slipped. Start again from the left.',
  },
  tap: {
    it: 'pipe',
    turn: 'Tap the collar down',
    drag: 'Drag to the right to tap the collar down.',
    fine: 'Now the inner rings. Lighter taps.',
    high: 'It runs right: too high. Tap the collar back up.',
    past: 'Too far: it runs right. Tap the collar back up.',
    low: 'Too far back: it runs left. Tap it down again.',
    tight: 'Too far: the collar slipped. Start again.',
  },
};
/** Old dust in lamplight. It is lit by the room, and up under the roof there is not much of that, so it is paler than pale. */
const DUST = [2.2, 1.8, 1.2];
/** Worth saying even to somebody who has had the lesson. */
const ALWAYS = new Set(['turn', 'slipclock', 'sliptight', 'clamp']);
const v = new THREE.Vector3();

class Tuning {
  constructor(G, L, o, finish) {
    this.G = G;
    this.L = L;
    this.o = o;
    this.finish = finish;
    this.view = new View(G);
    this.view.sway = 0.4;
    this.level = clamp(G.save?.data?.difficulty ?? 1, 0, 2);
    this.drift = (o.drift ?? 1) * (o.lesson ? 0.55 : 1) * [0.7, 1, 1.35][this.level];
    this.rng = makeRng(`${o.string ?? 'x'}${Math.round(G.time * 10)}`);
    this.sec = 0; // seconds of work
    this.t = 0;
    this.st = 0; // seconds in this state
    this.misses = 0;
    this.over = 0;
    this.clean = true;
    this.held = 0;
    this.beat = 0;
    this.wob = 1;
    this.lamp = 0.4;
    this.away = 1;
    this.push = 0;
    this.askT = 0;
    this.told = new Set();
    this.stages = o.clamped ? [ROUGH] : (o.partials ?? 2) > 1 ? [ROUGH, FINE] : [ONLY];
    this.stage = 0;
    this.peg = new Peg(this.stages[0].gain, o.kind === 'pipe' ? 8 : 5.5);
    this.state = 'come';
  }
  begin(rig) {
    this.rig = rig;
    this.words = WORDS[rig.how];
    rig.begin();
    const def = this.o.kind === 'pipe' ? 185 : typeof this.o.string === 'number' ? noteFor(this.o.string) : 110;
    this.hz = hertz(this.o.note, def);
    this.voice = new Voice(this.G, this.hz);
    this._detune(-1);
    this.peg.cents = this.peg.goal;
    this._stand();
    this._look(this.o.stay ? 0.5 : 1.15);
    this.G.hud.prompt?.(null);
    this.G.touch?.layout?.('turret', { buttons: ['use'] });
    this.G.audio.need?.(['crank', 'tick', 'tuned', 'string_fray', 'impact_felt', 'string_pluck', 'key_turn', 'lever', 'switch', 'string_sing', 'strobe_shut', 'louvre', 'pawl_lift', 'pawl']);
    this.G.audio.play?.('key_turn', { vol: 0.7 });
  }
  /** The thing itself: plucked, or blown. */
  _ring(vol, k = 1) {
    this.G.audio.at?.(this.rig.tone, this.rig.spot, { vol, rate: (this.hz / this.rig.base) * k, range: 80 });
  }
  get s() {
    return this.stages[this.stage];
  }
  get tol() {
    return this.s.tol * EASE[this.level] * (this.o.lesson ? 1.15 : 1) * (1 + 0.14 * this.misses);
  }
  get cents() {
    return this.peg.cents;
  }
  say(what, info) {
    this.o.on?.(what, info);
  }
  to(state) {
    this.state = state;
    this.st = 0;
  }
  /** Put the string out of tune. way: -1 flat, 1 sharp. */
  _detune(way) {
    const [a, b] = this.s.from;
    this.way = way;
    this.peg.gain = this.s.gain;
    this.peg.base = way * lerp(a, b, this.rng()) - this.peg.pull;
    this.held = 0;
    this.inside = false;
    this.lurch = 0.3 + 0.35 * this.rng();
  }
  /** The person stands where the instrument can be reached, so that when it is over they are in front of it, not in it. */
  _stand() {
    const { player } = this.G;
    const p = this.rig.stand();
    const floor = this.L.phys?.ray?.(p.x, p.y + 1.2, p.z, 0, -1, 0, 2.5);
    player.spawn?.({ x: p.x, y: floor ? floor.y : p.y, z: p.z, yaw: this.rig.yaw, pitch: 0.06 });
  }
  _look(sec) {
    this.wide = innerWidth / innerHeight;
    const s = this.rig.shot(this.wide < 0.95);
    return this.view.to(s.pos, s.look, s.fov, sec);
  }

  // ---- once a frame ---------------------------------------------------------------------------------------------
  update(dt) {
    if (this.gone) return;
    this.t += dt;
    this.was = this.st;
    this.st += dt;
    const p = this.peg;
    const work = this.state === 'work';
    p.step(dt, work ? (this.helper ? this._helping(dt) : this._ask(dt)) : 0);
    this[this.state](dt);
    if (this.gone) return;
    if (work && Math.abs(this.wide - innerWidth / innerHeight) > 0.05) this._look(0.3);
    this._hear(dt);
    this._show(dt);
    this.view.update(dt);
  }
  _ask(dt) {
    if (this.numb > 0) return (this.numb -= dt), 0;
    const d = this.peg.ask(this.G.input, dt, this.rig.lift);
    if (Math.abs(d) > 1e-4) this.lastAsk = this.t;
    // there is a stop at the slack end
    return d < 0 && this.peg.goal < -66 ? 0 : d;
  }

  /** Walking up to it: the view settles and the key goes on. */
  come(dt) {
    this.away = damp(this.away, 0, 5, dt);
    this.lamp = damp(this.lamp, 1, 3, dt);
    if (this.st < (this.o.stay ? 0.45 : 1.05)) return;
    this.G.audio.play?.('switch', { vol: 0.6 });
    this._ring(0.5);
    this.G.input.rumble?.(0.2, 0.4, 90);
    this.rig.grip.jolt = 0.7;
    this.lastAsk = this.t;
    this.clock = this.o.clock || 0;
    if (this.o.round) this.o.round.going = true;
    this.say('start');
    this.to('work');
  }
  work(dt) {
    const p = this.peg;
    const s = this.s;
    this.away = damp(this.away, 0, 8, dt);
    this.sec += dt;
    const c = p.cents;
    const inside = Math.abs(c) <= this.tol;
    // it creeps, mostly the way slack goes, and harder while it is being held
    const n = noise1(this.t * 0.8, 3) * 0.7;
    p.base -= this.drift * s.creep * (inside ? 1 : 0.2) * (0.8 + n) * (this.helper ? 0.2 : 1) * Math.pow(0.85, this.misses) * dt;
    if (this.o.clamped) return this._fight(dt, c);
    if (this.o.round?.over) return this.to('boiled');
    if (inside !== this.inside) this._edge(inside, c);
    if (inside) {
      const good = Math.abs(c) < this.tol * 0.45 ? 1.3 : 1;
      // only while it is as good as still: sweeping through it closes nothing
      const calm = clamp(1.6 - Math.abs(p.v) / this.tol);
      this.held = Math.min(1, this.held + (dt / s.hold) * good * calm);
      if (this.held > this.lurch && this.drift > 0.65 && !this.helper) this._lurches();
      if (this.held >= 1) return this._closed();
    } else if (this.held > 0) {
      this.held = Math.max(0, this.held - (dt / s.hold) * 1.5);
      if (this.held < this.best - 0.12) this.clean = false;
    }
    this.best = this.held > 0 ? Math.max(this.best || 0, this.held) : 0;
    // past it altogether
    if (c * this.way < -this.tol && !inside) this._past(c);
    if (c > (this.stage ? 40 : 58)) return this._slip('tight');
    if (this.o.clock) {
      this.clock -= dt;
      this.G.hud.timer?.(this.o.plate, this.clock);
      if (this.clock <= 0) {
        this._slip('clock');
        this.clock = this.o.clock * (1 + 0.2 * this.misses);
      }
    }
    this._offer(dt);
    this._teach(c, inside);
  }
  _edge(inside, c) {
    this.inside = inside;
    this.G.audio.play?.('tick', { vol: inside ? 0.5 : 0.3, rate: inside ? 1.5 : 0.8 });
    if (inside && !this.told.has('near')) {
      this.told.add('near');
      this.say('near', { cents: c });
    }
  }
  /** Just when you think you have it, it gives a little. */
  _lurches() {
    this.lurch = 9;
    this.peg.base -= this.s.tol * (0.42 + 0.3 * this.rng()) * this.drift;
    this.G.audio.at?.('string_fray', this.rig.spot, { vol: 0.28, rate: 1.3 });
    this.rig.grip.jolt = 0.6;
    this.G.input.rumble?.(0.25, 0.3, 80);
  }
  _past(c) {
    this.way = Math.sign(c);
    this.over++;
    this.clean = false;
    this.held *= 0.4;
    this.G.audio.at?.('string_fray', this.rig.spot, { vol: 0.4, rate: 0.9 });
    this.say('over', { n: this.over });
    this._hint('past', c > 0 ? this.words.past : this.words.low, 6);
  }
  /** It gets away from you. Try again at once, and it is a little kinder. */
  _slip(why) {
    this.misses++;
    this.clean = false;
    const { audio, input, fx } = this.G;
    audio.at?.('string_fray', this.rig.spot, { vol: 0.9, rate: 0.8 });
    audio.play?.('impact_felt', { vol: 0.8, rate: 0.7 });
    input.rumble?.(0.8, 0.5, 200);
    fx?.quake?.(0.12);
    this.peg.kick(4);
    this._detune(-1);
    this.dip = 1;
    this.rig.grip.jolt = 1.6;
    this.say('slip', { n: this.misses, why });
    this._hint(`slip${why}`, why === 'clock' ? 'It got away. Again, and quicker.' : this.words.tight, 5);
  }
  _closed() {
    const { audio, input } = this.G;
    this.held = 1;
    audio.play?.('strobe_shut', { vol: 1 });
    audio.play?.('ring_ready', { vol: 0.35, rate: this.stage ? 1.5 : 1.12 });
    input.rumble?.(0.4, 0.6, 130);
    this.rig.grip.jolt = 1;
    this.say('stage', { n: this.stage + 1 });
    if (this.stage < this.stages.length - 1) return this.to('change');
    this._true();
  }
  /** One ring shut: the key goes in for the fine thread, and the string settles somewhere near. */
  change(dt) {
    if (!this.was) {
      this.stage++;
      this._detune(this.o.lesson || this.rng() < 0.7 ? -1 : 1);
      this.push = 0;
      this.G.audio.play?.('click', { vol: 0.8, rate: 0.7 });
      this._hint('fine', this.words.fine, 5);
    }
    this.push = damp(this.push, 1, 9, dt);
    if (this.st > 0.85) {
      this.best = 0;
      this.to('work');
    }
  }

  // ---- something is holding it -------------------------------------------------------------------------------------
  /** It very nearly comes, then it fights, groans, holds, and throws the key back. Each time sooner. */
  _fight(dt, c) {
    const p = this.peg;
    const n = this.slips || 0;
    const from = [-16, -23, -30][n] ?? -36;
    const push = clamp((c - from) / 10);
    p.heavy = 1.15 + push * 2.8 + n * 0.3;
    this.shudder = push * (0.6 + 0.4 * n);
    if (push > 0 && p.moving) p.base -= push * 5 * dt;
    this.strain = push > 0.3 ? (this.strain || 0) + dt : Math.max(0, (this.strain || 0) - dt);
    if (this.strain > 0.15 && !this.groaned) {
      this.groaned = true;
      this.G.audio.at?.('string_fray', this.rig.spot, { vol: 0.5, rate: 0.62 });
    }
    if (this.strain > 1.15) {
      const { audio, input, fx } = this.G;
      this.slips = n + 1;
      this.strain = 0;
      this.groaned = false;
      this.clean = false;
      audio.play?.('impact_felt', { vol: 1, rate: 0.62 });
      audio.play?.('ring_dull', { vol: 0.8, rate: 0.6 });
      input.rumble?.(1, 0.3, 240);
      fx?.quake?.(0.08);
      p.kick(5);
      p.base = -(46 + 5 * n) - p.pull;
      this.numb = 0.6; // it has jumped out of their hands
      this.dip = 1;
      this.rig.grip.jolt = 2;
      this.say('slip', { n: this.slips, why: 'clamp' });
      if (this.slips === 1) this._hint('clamp', 'It slipped. Try it again.', 4);
      if (this.slips >= 3) {
        this.shudder = 0;
        return this.to('dead');
      }
    }
    if (this.sec > 50) return this.to('dead');
    this._teach(c, false);
  }
  /** Nobody tuned this badly. Look up: the wave runs to the thing that is holding it, and stops. */
  dead(dt) {
    const o = this.o;
    const p = this.peg;
    const first = !this.was;
    const spot = Array.isArray(o.clamped) ? o.clamped : null;
    const high = spot ? Math.max(2, this.rig.height(spot)) : 7.5;
    if (first) {
      this._hint('off');
      p.heavy = 1;
      this.mute = true;
    }
    if (this.crossed(0.55)) {
      const u = this.rig.up(high, this.wide < 0.95, spot);
      this.view.to(u.pos, u.look, u.fov * 0.8, 1.3);
      this.rig.song(high);
      this.G.audio.at?.('string_pluck', this.rig.spot, { vol: 0.9, rate: 0.75 });
    }
    if (this.st > 0.55) this.sung = this.thud ? damp(this.sung, 0, 5, dt) : 0.5;
    if (!this.thud && this.st > 0.8 && this.rig.level >= high - 0.05) {
      this.thud = true;
      v.copy(this.rig.spot);
      if (spot) v.fromArray(spot);
      else v.y = this.rig.strobe.root.position.y + high;
      this.G.audio.at?.('impact_felt', v, { vol: 1.4, rate: 0.6, range: 60 });
      this.G.audio.at?.('tick_clamp', v, { vol: 0.9, rate: 0.7, range: 60 });
      this.G.fx?.smoke?.(v, { n: 5, size: 0.35, life: 2.2, rise: -0.25, soft: true, alpha: 0.3 });
    }
    this.away = damp(this.away, this.st > 0.6 ? 1 : 0, 3, dt);
    if (this.st > 3.1) {
      if (spot) this._face(v.fromArray(spot));
      this._leave({ clamped: true, time: Math.round(this.sec * 10) / 10 }, 0.9);
    }
  }
  /** Leave the player looking at a point. */
  _face(p) {
    const P = this.G.player;
    P.yaw = Math.atan2(P.eye.x - p.x, P.eye.z - p.z);
    P.pitch = Math.atan2(p.y - P.eye.y, Math.hypot(p.x - P.eye.x, p.z - P.eye.z));
  }

  // ---- it is true ---------------------------------------------------------------------------------------------------
  _true() {
    const { audio, input, fx, hud } = this.G;
    this.perfect = this.clean && !this.helper && !this.misses && !this.over;
    this.result = {
      cents: Math.round(this.peg.cents * 100) / 100,
      time: Math.round(this.sec * 10) / 10,
      perfect: this.perfect,
      misses: this.misses,
      helped: !!this.helper,
    };
    this.say('true', this.result);
    this.o.round?.scored(this.result);
    this._hint('off');
    if (this.o.clock) hud.timer?.(null);
    hud.prompt?.(null);
    audio.play?.(this.rig.how === 'tap' || this.o.quick ? 'tuned' : 'string_sing', { vol: 1, rate: this.rig.how === 'tap' ? 1 : deep(this.hz) });
    this._ring(1.2);
    if (this.perfect) audio.play?.('ring', { vol: 0.5, rate: 1.5 });
    input.rumble?.(0.5, 0.8, 260);
    fx?.quake?.(0.3);
    this.rig.song();
    this.sung = 1;
    this.puffs = 0;
    this.to('sing');
  }
  sing(dt) {
    const quick = this.o.quick;
    this.push = damp(this.push, 1, 9, dt);
    // the shutters fly open again on rings that stand still
    this.held = damp(this.held, 0, 7, dt);
    this.peg.base = damp(this.peg.base, -this.peg.pull, 4, dt);
    if (!quick && this.crossed(0.5)) {
      const u = this.rig.up(Math.min(6.5, (this.rig.cable?.up || 6) * 0.5), this.wide < 0.95);
      this.view.to(u.pos, u.look, u.fov, 1.5);
    }
    this.away = damp(this.away, this.st > 0.6 && !this.o.stay && !this.o.round ? 1 : 0, 3, dt);
    this._answer();
    this.sung = this.st < 1.6 ? 1 : damp(this.sung, 0.45, 0.8, dt);
    if (this.st < (quick ? 0.95 : 3.7)) return;
    if (this.o.round) this.to(this.o.round.over ? 'boiled' : 'next');
    else this._leave(this.result, 1);
  }

  // ---- a round of them ----------------------------------------------------------------------------------------------
  /** The next string comes along on the carousel. Each is a little livelier than the last. */
  next(dt) {
    const c = this.o.round;
    if (!this.was) {
      c.next();
      this.sung = undefined;
      this.rig.cable.sing(0);
      this.rig.cable.rest = 0.12;
      this.rig.cable = c.now.cable;
      this.rig.strobe.print(this.o.plate, c.now.n);
      this.hz = this.voice.hz = c.now.hz;
    }
    this.held = damp(this.held, 0, 9, dt);
    this.peg.base = damp(this.peg.base, -30 - this.peg.pull, 3, dt);
    if (this.st < 0.5 || !c.still) return;
    const n = c.score;
    this.sec = 0;
    this.misses = this.over = 0;
    this.clean = true;
    this.best = 0;
    this.drift = (0.7 + n * 0.1) * [0.7, 1, 1.35][this.level];
    this.peg.follow = 5.5 + n * 0.25;
    this._detune(n > 2 && this.rng() < 0.3 ? 1 : -1);
    this._ring(0.4);
    this.lastAsk = this.t;
    this.to('work');
  }
  /** That is the kettle. */
  boiled(dt) {
    const c = this.o.round;
    this.away = damp(this.away, 1, 4, dt);
    if (!this.was) {
      this.mute = true;
      this.sung = 0;
      const p = c.spout(new THREE.Vector3());
      const s = this.rig.shot(this.wide < 0.95);
      this.view.to(s.pos.lerp(p, 0.16), p, s.fov * 0.8, 0.9);
      this._hint('off');
    }
    if (this.st > 2.3) this._leave({ ...this.result, count: c.score }, 0.9);
  }
  /** The hall answers: dust off the railings as the wave goes by, then the other strings, each with its own note. */
  _answer() {
    const h = this.rig.level;
    for (const r of this.rails || []) {
      if (r.done || h < 1 + r.d * 0.7) continue;
      r.done = true;
      this.G.fx?.smoke?.(r, { n: 2, size: 0.12 + 0.06 * this.rng(), life: 1.6, rise: -0.16, soft: true, alpha: 0.3, color: DUST });
    }
    // and off the string itself, where the wave goes by and where it meets the roof
    const c = this.rig.cable;
    const up = c?.up || 0;
    const next = [2.6, 5, 8, up - 0.4][this.puffs];
    if (up < 4) {
      // a practice string: one small puff will do
      if (c?.point && !this.puffs++)
        this.G.fx?.smoke?.(c.point(up - 0.2, v), { n: 3, size: 0.07, life: 1, rise: -0.3, soft: true, alpha: 0.3, color: DUST });
    } else if (c.point && next !== undefined && h < 900 && h >= Math.min(next, up - 0.4)) {
      this._dust(c, Math.min(next, up - 0.4), ++this.puffs > 3);
    }
    if (this.o.quick) return;
    const NOTES = [2, 1.5, 3, 1.122, 2.67];
    for (let i = 0; i < NOTES.length; i++)
      if (this.crossed(0.75 + i * 0.33)) {
        const all = this.others;
        const far = all.length ? all[i % all.length] : null;
        if (far) (far.rest = Math.max(far.rest, 0.4)), (far.calm = this.t + 3 + i * 0.3);
        v.copy(this.rig.spot);
        if (far) v.copy(far.foot).setY(v.y + 2);
        else v.x += (i % 2 ? 1 : -1) * (3 + i);
        this.G.audio.at?.(this.rig.tone, v, { vol: 0.5 - i * 0.05, rate: (this.hz / this.rig.base) * NOTES[i], range: 70 });
      }
  }
  /** It jumps off all round, not out of the middle where nobody would see it. top: where the string meets the roof. */
  _dust(c, y, top) {
    const n = top ? 7 : 5;
    const r = (c.r || 0.3) + (top ? 0.4 : 0.08);
    const o = { n: 1, size: top ? 0.6 : 0.2, life: top ? 3 : 1.8, rise: top ? -0.8 : -0.4, soft: true, alpha: 0.5, color: DUST };
    for (let i = 0; i < n; i++) {
      const a = (TAU * (i + this.rng())) / n;
      c.point(y, v);
      v.x += Math.cos(a) * r;
      v.z += Math.sin(a) * r;
      this.G.fx?.smoke?.(v, o);
    }
  }
  _leave(result, sec) {
    this.result = result;
    this.to('go');
    this.goSec = this.o.stay ? 0.01 : sec;
    if (!this.o.stay) this.view.back(sec);
  }
  go(dt) {
    this.away = damp(this.away, this.o.stay ? 0 : 1, 5, dt);
    this.held = damp(this.held, 0, 7, dt);
    this.sung = damp(this.sung || 0, 0.12, 2, dt);
    if (this.st < this.goSec) return;
    this.gone = true;
    this.view.update(dt);
    this.finish(this.result);
  }
  /** True in the one frame in which this state has lasted this long. */
  crossed(t) {
    return this.st >= t && this.was < t;
  }

  // ---- help ---------------------------------------------------------------------------------------------------------
  _offer(dt) {
    if (this.helper) return;
    if (!this.offered && !this.o.round && (this.misses >= 3 || this.sec > STUCK)) {
      this.offered = true;
      this.say('offer');
      this.G.audio.play?.('hint', { vol: 0.5 });
    }
    if (!this.offered) return;
    this.askT = this.G.input.down('use') ? this.askT + dt / 0.7 : Math.max(0, this.askT - dt * 3);
    this.G.hud.prompt?.(`Let ${this.o.helper || 'Dunnock'} finish it`, this.askT > 0 ? Math.min(1, this.askT) : -1);
    if (this.askT < 1) return;
    this.helper = true;
    this.clock = 0;
    this.o.clock = 0;
    this.G.hud.timer?.(null);
    this.G.hud.prompt?.(null);
    this.G.audio.play?.('goal_done', { vol: 0.5 });
    this._hint('off');
  }
  /** Somebody who has done this for thirty years puts a hand on the key. */
  _helping(dt) {
    const e = -this.peg.goal / this.s.gain;
    return Math.abs(e) < 0.6 ? 0 : clamp(e * 0.45, -1, 1) * 7 * dt;
  }

  // ---- words ---------------------------------------------------------------------------------------------------------
  /** Each thing is said once, when it is wanted. 'off' clears whatever is up. */
  _hint(id, text, sec = 6) {
    if (id === 'off') return this.hinted && this.G.hud.hint?.('');
    if (this.told.has(id) || (!this.o.lesson && !ALWAYS.has(id))) return;
    this.told.add(id);
    this.hinted = true;
    this.G.hud.hint?.(text, sec);
  }
  _teach(c, inside) {
    const d = this.G.input.device;
    const w = this.words;
    const how = d === 'touch' ? w.drag : `${w.turn}: ${d === 'pad' ? '{move}' : '{look} or {sr}'}`;
    if (this.o.lesson) {
      if (this.sec < 0.2) this._hint('turn', `The pattern runs left: the ${w.it} is flat. ${how}`, 14);
      const close = this.sec > 0.5 && this.way < 0 && c < 0 && c > -this.tol * 2.1;
      if (close && !this.stage) this._hint('slow', 'Slowing down. Gently now, until it stands still.', 5);
      if (inside && this.held > 0.12) this._hint('hold', 'There. Hold it still until the ring closes.', 5);
      if (!inside && this.held > 0.1 && this.told.has('hold')) this._hint('creep', 'It creeps. Follow it.', 4);
      if (this.stage && c > this.tol && !this.over) this._hint('sharp', w.high, 6);
    } else if (this.t - this.lastAsk > 3.5 && this.sec > 3.5 && !this.o.clamped) this._hint('turn', how, 8);
  }

  // ---- what can be heard and seen ---------------------------------------------------------------------------------------
  _hear(dt) {
    const p = this.peg;
    const { audio, input } = this.G;
    if (p.clicks) {
      const up = p.clicks > 0;
      const load = clamp(0.5 + p.cents / 120);
      if (this.rig.how === 'tap') {
        audio.play?.('collar_tap', { vol: 0.9, rate: 0.94 + 0.12 * this.rng() });
        this.tapT = up ? 1 : -1;
      } else audio.play?.('crank', { vol: up ? 0.5 : 0.36, rate: (up ? 0.94 + load * 0.22 : 0.8) * (this.stage ? 1.25 : 1) });
      input.rumble?.(0.05 + 0.1 * (p.heavy - 1), 0.28, 26);
    }
    if (p.lifted && this.rig.how === 'tee') audio.play?.('pawl_lift', { vol: 1 });
    if (p.swung && this.rig.how === 'tee') audio.play?.('pawl', { vol: 0.4, rate: 1.1 });
    // the leaves of the shutter, each a little higher than the last
    const n = this.s.fans.reduce((a, i) => a + this.rig.strobe.out(i), 0);
    if (n !== this.leaves) {
      if (this.state === 'work' && Math.abs(n - this.leaves) < 4) audio.play?.('louvre', { vol: n > this.leaves ? 1 : 0.6, rate: 1 + n * 0.028 });
      this.leaves = n;
    }
    // the two notes, slower and slower as they come together
    const apart = clamp(p.cents * this.s.ear, -7.5, 7.5);
    this.beat = (this.beat + Math.abs(apart) * dt) % 1;
    this.wob = Math.cos(this.beat * TAU) / (1 + Math.abs(apart) * 0.16);
    const loud = this.mute || this.state === 'next' ? 0 : this.state === 'sing' ? 0.2 : this.state === 'go' ? 0 : 0.13;
    const rough = this.o.clamped ? 1 + 0.1 * this.rng() * (this.shudder || 0) : 1;
    this.voice.set(apart * rough, loud, this.stage || this.state === 'sing' ? 0.75 : 0.3);
  }
  _show(dt) {
    const S = this.rig.strobe;
    const p = this.peg;
    const { s } = this;
    const reduce = this.G.settings.reduce;
    const work = this.state === 'work';
    const done = this.state === 'sing' || (this.state === 'go' && !this.result?.clamped);
    const shake = (this.shudder || 0) * noise1(this.t * 17, 5);
    const c = done ? 0 : p.cents + shake * 9;
    for (let i = 0; i < 4; i++) {
      const mine = done || s.fans.includes(i >> 1);
      S.speed[i] = drift(c, RINGS[i] * s.wide);
      S.still[i] = damp(S.still[i], done || (mine && work && this.inside) ? 1 : 0, 8, dt);
      S.lit[i] = damp(S.lit[i], mine ? 1 : 0.42, 5, dt);
    }
    this.dip = damp(this.dip || 0, 0, 3.2, dt);
    const flick = this.wob * (reduce ? 0.05 : 0.15) + shake * (reduce ? 0.1 : 0.35);
    this.lamp = damp(this.lamp, this.state === 'dead' ? 0.12 : done ? 1.5 : 1, 4, dt);
    S.lamp = Math.max(0.05, this.lamp * (1 + flick) - this.dip * 0.8);
    // both globes when it is true
    const near = done || (work && this.inside);
    const dim = this.state === 'dead' || this.state === 'come' ? 0 : 1;
    S.flat = damp(S.flat, (near || c < 0 ? 1 : 0) * dim, 12, dt);
    S.sharp = damp(S.sharp, (near || c > 0 ? 1 : 0) * dim, 12, dt);
    const h = this.held;
    if (s.fans.length > 1) {
      S.shut[0] = clamp(h * 2);
      S.shut[1] = clamp(h * 2 - 1);
    } else {
      S.shut[s.fans[0]] = h;
      if (this.stage) S.shut[0] = done ? h : 1;
    }
    this.tapT = damp(this.tapT || 0, 0, 14, dt);
    const F = (this.frame ||= {});
    F.k = this.sung !== undefined ? this.sung : 0.1 + 0.07 * this.wob + (p.moving ? 0.05 : 0) + this.dip * 0.2;
    F.pull = p.pull;
    F.angle = p.angle + shake * 0.05;
    F.push = this.push;
    F.away = this.away;
    F.lamp = S.lamp;
    F.tap = this.tapT;
    this.rig.move(dt, F);
    for (const o of this.others) if (o.calm && this.t > o.calm) (o.calm = 0), (o.rest = 0.06);
    if (this.dip > 0.02 && !reduce) this.view.nudge.set(0, -this.dip * 0.012);
    else this.view.nudge.set(p.lean * -0.0016, 0);
  }

  // ---- the test pilot --------------------------------------------------------------------------------------------------
  /** Turns the key the way a person would: by what the pattern does, a little late and not quite steadily. */
  auto(dt, bot) {
    const I = this.G.input;
    const skill = bot?.o?.aim ?? 0.8;
    if (this.state !== 'work') return;
    if (this.offered && !this.helper && bot?.o?.help !== false) return I.press('use', true, 'bot');
    if ((this.think = (this.think || 0) - dt) <= 0) {
      this.think = 0.1 + 0.16 * (1 - skill) + 0.08 * this.rng();
      const p = this.peg;
      const seen = p.cents + (p.goal - p.cents) * (0.35 + 0.6 * skill);
      const n = -(seen + (this.rng() - 0.5) * this.tol * (1.1 - skill)) / this.s.gain;
      this.push_ = Math.abs(n) < (this.inside ? 1.6 : 0.7) ? 0 : clamp(n * 0.16, -1, 1);
      if (bot?.o?.wild) this.push_ = 1;
    }
    I.vmove.x = this.push_;
  }
}

/** Railings near by: the dust has to come off something. */
function railings(L, m) {
  const out = [];
  if (!L.phys?.ray) return out;
  for (let i = 0; i < 20; i++) {
    const a = (TAU * i) / 20;
    for (let r = 1.4; r < 8; r += 0.22) {
      const x = m.x + Math.cos(a) * r;
      const z = m.z + Math.sin(a) * r;
      const h = L.phys.ray(x, m.y + 1.6, z, 0, -1, 0, 1.2, 255);
      if (!h || h.y - m.y < 0.75 || h.y - m.y > 1.35) continue;
      out.push({ x, y: h.y, z, d: r });
      break;
    }
  }
  return out;
}
const markOf = (L, at) => {
  if (typeof at === 'string') return L.marks.get(at);
  if (at?.root) return { x: at.root.position.x, y: at.root.position.y, z: at.root.position.z, yaw: at.root.rotation.y };
  if (Array.isArray(at?.at)) return { x: at.at[0], y: at.at[1], z: at.at[2], yaw: at.ry || 0 };
  return at || null;
};
/** What the options mean once the short forms are written out. */
function read(o) {
  const q = { ...o };
  if (q.string && typeof q.string === 'object') {
    q.cable ??= q.string;
    q.string = q.cable.n;
  }
  const s = q.string ?? q.cable?.n;
  q.string = s;
  q.plate = q.kind === 'pipe' ? (s === undefined ? 'PIPE' : typeof s === 'number' ? `PIPE ${s}` : String(s)) : s === undefined ? 'STRING' : typeof s === 'number' ? `STRING ${s}` : String(s); // prettier-ignore
  q.number = typeof s === 'number' || String(s ?? '').length < 3 ? s : undefined;
  if (q.round) (q.plate = 'STRING ROUND'), (q.cable = q.round.now.cable), (q.strobe = q.round.strobe);
  if (q.at?.speed) q.strobe ??= q.at;
  return q;
}

/** No frame given: a pipe a metre in front of the mark, with its collar at eye level. */
const frameAt = (m) => ({ x: m.x - Math.sin(m.yaw), y: m.y + 1.9, z: m.z - Math.cos(m.yaw), ry: m.yaw, r: 0.075 });

export async function create(G, L, opts = {}) {
  const [done, finish] = promise();
  const o = read(opts);
  const m = markOf(L, o.at) || { x: G.player.pos.x, y: G.player.pos.y, z: G.player.pos.z, yaw: G.player.yaw };
  const T = new Tuning(G, L, o, finish);
  const rig = o.kind === 'pipe' ? new PipeRig(L, o.frame || frameAt(m), o) : new StringRig(L, m, o);
  T.others = (L.cables || []).filter((c) => c !== rig.cable);
  T.rails = o.kind === 'pipe' ? [] : railings(L, m);
  T.begin(rig);
  return {
    done,
    lock: true,
    plain: true, // no compass: the instrument is what there is to look at
    hideHands: true,
    tune: T,
    update: (dt) => T.update(dt),
    auto: (dt, bot) => T.auto(dt, bot),
    dispose() {
      T.voice.dispose();
      rig.end(T.result && !T.result.clamped ? 0.06 : undefined);
      G.hud.prompt?.(null);
      if (o.clock || o.round) G.hud.timer?.(null);
      if (o.round) G.hud.gauge?.('strings', null);
      T._hint('off');
      G.touch?.layout?.('walk');
      for (const c of T.others) c.rest = Math.min(c.rest, 0.06);
    },
  };
}

// ---- for the people who build the levels -----------------------------------------------------------------------------
/** In build(): the step a strobe stands on. o: { at, ry }: the same numbers as the mark. Its string is reach (1.9) m ahead. */
export function stand(b, o) {
  b.at({ x: o.at[0], y: o.at[1], z: o.at[2], ry: o.ry || 0 }, () => {
    b.lathe('tread', { at: [0.06, 0, 0], profile: [[1.02, 0], [1.02, 0.11], [0.985, 0.13], [0, 0.13]], seg: 30, crease: 0.4 }); // prettier-ignore
    b.lathe('brass', { at: [0.06, 0, 0], profile: [[1.03, 0.085], [1.05, 0.1], [1.05, 0.12], [1.0, 0.1355]], seg: 30 }); // prettier-ignore
    b.wall({ at: [0.06, 0, 0], size: [1.74, 0.13, 1.74], surf: 'metal' });
    b.wall({ at: [0.2, 0.13, -0.385], size: [0.46, 1.5, 0.53], noBake: true }); // up to the drum: footing() in rigs.js looks for it
  });
}
/**
 * In build(): what the building keeps of a string that will be put there with placeString(): the collar in the roof and the thing
 * you bump into. o: { at, r, up }
 */
export function stringHole(b, o) {
  const [x, y, z] = o.at;
  const r = o.r || 0.3;
  const up = o.up || 20;
  roofCollar(b, { at: [x, y + up, z], r, halo: o.halo });
  b.wall({ at: [x, y - 3, z], size: [r * 1.72, up + 3, r * 1.72] });
}
/** In setup(): a string that can move. o: { at: [x, y, z] at floor height, r, up, n, ry }. See tuning/cable.js. Returns it: sing(0..1), run(). */
export function placeString(L, o) {
  const c = L.add(new Cable(L, o));
  c.rest = o.rest ?? 0.03;
  ready(L, c.root);
  return c;
}
/** In setup(): a strobe, standing there from the start. o: { at: a mark or [x, y, z], ry, string: what the plate says } */
export function placeStrobe(L, o) {
  const q = read({ ...o, string: o.string ?? o.n });
  const m = markOf(L, Array.isArray(o.at) ? o : o.at);
  const s = standStrobe(L, { ...o, at: [m.x, m.y, m.z], ry: m.yaw, plate: q.plate, number: q.number });
  const g = handsOf(L);
  s.peg.add(g.root);
  ready(L, s.root);
  g.leave();
  return s;
}
export { placeRound, stringRound } from './tuning/round.js';

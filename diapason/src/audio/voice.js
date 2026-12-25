// Speech without words. A line is read into notes (speech/phrase.js), a person is an instrument (speech/people.js), and this file
// plays one on the other, a little way ahead of the subtitle so that a pause in the game is a pause in the sentence.
import { WAVES, SCALE, noiseBuffer } from './synth.js';
import { phrase, formants } from './speech/phrase.js';
import { whistle } from './speech/whistle.js';
import { person } from './speech/people.js';
import { quiet, hold } from './strips.js';
import { makeRng, clamp } from '../core/util.js';

const AHEAD = 0.22; // seconds of the line that are already on their way to the loudspeaker
const SHUT = Object.freeze({ dur: 0, stop() {} });
const plans = new Map();

/** Semitones above A of the nearest note this person would sing. */
function scale(semi, p) {
  const x = semi - (p.shift || 0);
  const oct = Math.floor(x / 12) * 12;
  let best = 0;
  let bd = 99;
  for (const s of p.extra ? [...SCALE, 4] : SCALE)
    for (const o of [-12, 0, 12]) {
      const d = Math.abs(x - oct - o - s);
      if (d < bd) [bd, best] = [d, oct + o + s];
    }
  return best + (p.shift || 0);
}
/** Keys cannot slide, so where a voice would, they play the notes in between. Returns the pitches after the first. */
function run(n, home, p) {
  const a = home + n.a;
  const b = home + n.b;
  const k = Math.min(4, Math.round(Math.abs(b - a) / 2.4));
  const out = [];
  let was = scale(a, p);
  for (let i = 1; i <= k; i++) {
    const s = scale(a + ((b - a) * i) / k, p);
    if (s !== was) out.push(55 * Math.pow(2, s / 12));
    was = s;
  }
  return out.length ? out : null;
}
/** The whole performance of a line, worked out once. */
export function plan(who, text, bark) {
  const key = `${who}|${bark ? 1 : 0}|${text}`;
  let r = plans.get(key);
  if (r) return r;
  const p = person(who);
  const rng = makeRng(key);
  r = p.signs ? whistle(text, rng) : phrase(text, p, rng, { bark });
  const home = 12 * Math.log2(p.base / 55);
  const to = (semi, firm) => {
    const s = home + semi;
    return 55 * Math.pow(2, (s + (scale(s, p) - s) * p.snap * firm) / 12);
  };
  for (const n of r.notes) {
    n.from = to(n.a, 1);
    n.to = n.b === n.a ? n.from : to(n.b, p.keys ? 1 : 0.6);
    if (p.keys) n.run = run(n, home, p);
  }
  if (plans.size > 240) plans.clear();
  plans.set(key, r);
  return r;
}

export class Speech {
  constructor(A) {
    this.A = A;
    this.lines = [];
    this.floor = 0; // how much room the mix should make for talking, 0..1
  }
  open(mix, strips) {
    this.mix = mix;
    this.strips = strips;
  }
  /** o: { at (actor or vector), radio, bark, vol } */
  say(who, text, o = {}) {
    text = String(text || '');
    if (!text.trim()) return SHUT;
    const r = plan(who, text, o.bark);
    if (!r.notes.length) return SHUT;
    if (!o.bark) for (const l of this.lines) if (!l.bark) l.stop(0.06);
    const l = new Line(this, person(who), r, o);
    if (this.A.live) this.lines.push(l);
    if (this.lines.length > 3) this.lines[0].stop(0.05);
    return l;
  }
  stop(sec = 0.08) {
    for (const l of [...this.lines]) l.stop(sec);
  }
  /** Lines run on the game's clock: they wait while the game is paused. */
  clock(dt) {
    if (this.A.G?.state === 'pause') return;
    for (const l of this.lines) l.t += dt;
  }
  update() {
    let f = 0;
    for (let i = this.lines.length - 1; i >= 0; i--) {
      const l = this.lines[i];
      l.play();
      if (l.over) this.lines.splice(i, 1);
      else f = Math.max(f, l.bark ? 0.3 : 1);
    }
    this.floor = f;
  }
}

class Line {
  constructor(sp, p, r, o) {
    this.sp = sp;
    this.p = p;
    this.r = r;
    this.o = o;
    this.bark = !!o.bark;
    const lead = o.radio ? 0.17 : 0.02; // the click of the key, then the voice
    this.dur = r.dur + lead;
    this.t = -lead;
    this.i = 0;
    this.over = false;
    this.built = false;
    this.live = []; // sources to stop
  }
  /** Lay the cables: reeds and breath -> mouth -> body -> strip or radio. */
  _build() {
    const { mix, strips, A } = this.sp;
    const c = mix.ctx;
    const p = this.p;
    const o = this.o;
    this.c = c;
    this.built = true;
    this.out = c.createGain();
    this.out.gain.value = p.gain * (o.vol ?? 1) * (this.bark ? 1.5 : 1);
    if (o.radio) this._radio(mix);
    else {
      const here = o.at && !p.everywhere;
      const s = strips.take('air', this.bark ? 40 : 80);
      if (!s) {
        this.over = true;
        return;
      }
      strips.fit(s, {
        name: 'voice',
        vol: 1,
        pos: here ? o.at : null,
        follow: here ? o.at : null,
        ref: this.bark ? 4 : 5,
        range: this.bark ? 60 : 90,
        walls: 0.7,
        least: this.bark ? 0.16 : 0.7, // a story is told to you, wherever its teller has got to
        wet: (p.send ?? 1) * 0.8,
        worth: this.bark ? 40 : 80,
        until: Infinity,
      });
      s.loop = true;
      this.out.connect(s.lp);
      this.strip = s;
      s.onLost = () => {
        this.strip = null;
        this._end(0.01);
      };
    }
    let to = this.out;
    to = this._filter('highpass', p.floor || 60, 0.7, 0, to); // the reeds are lopsided and lean on the zero line; this straightens them
    if (p.drive) {
      const d = c.createWaveShaper();
      d.curve = warm(p.drive);
      d.connect(to);
      to = d;
    }
    for (const [type, f, q, db] of [...(p.body || [])].reverse()) to = this._filter(type, f, q, db, to);
    if (p.trem) to = this.shake = this._gain(1 - p.trem / 2, to);
    this.amp = this._gain(0, to);
    if (p.struck) return;
    this.pitch = c.createConstantSource();
    this.pitch.offset.value = 0;
    this._run(this.pitch);
    const mouth = this._mouth(to);
    for (const r of p.reeds) this._reed(r.wave, r.ratio, r.det || 0, this._gain(r.g, mouth));
    if (p.chord) {
      this.chord = this._gain(0, mouth);
      this._reed(p.chord.wave, p.chord.ratio, 4, this.chord);
    }
    if (p.vib[1]) {
      this.vib = this._lfo(p.vib[0], this.pitch.offset);
      if (p.trem) this._lfo(p.vib[0], this.shake.gain, p.trem / 2);
    }
    this._breath(mouth, to);
  }
  _gain(v, to) {
    const n = this.c.createGain();
    n.gain.value = v;
    n.connect(to);
    return n;
  }
  _filter(type, f, q = 0.7, db = 0, to) {
    const n = this.c.createBiquadFilter();
    n.type = type;
    n.frequency.value = f;
    n.Q.value = q;
    n.gain.value = db;
    n.connect(to);
    return n;
  }
  _run(s) {
    s.start();
    this.live.push(s);
    return s;
  }
  _reed(wave, ratio, det, to) {
    const o = this.c.createOscillator();
    o.setPeriodicWave(waveFor(this.c, wave));
    o.frequency.value = this.p.base * ratio;
    o.detune.value = det;
    this.pitch.connect(o.detune);
    o.connect(to);
    return this._run(o);
  }
  _lfo(rate, param, depth = 0) {
    const o = this.c.createOscillator();
    const g = this.c.createGain();
    o.frequency.value = rate;
    g.gain.value = depth;
    o.connect(g).connect(param);
    this._run(o);
    return g;
  }
  /** Two resonances that the vowels move, beside the plain sound of the instrument. */
  _mouth(to) {
    const p = this.p;
    const inn = this._gain(1, this.amp);
    if (!p.mouth) return inn;
    inn.disconnect();
    inn.connect(this._gain(1 - p.mouth * 0.62, this.amp));
    this.f1 = this._filter('bandpass', 500 * p.size, 2.6, 0, this._gain(p.mouth * 1.5, this.amp));
    this.f2 = this._filter('bandpass', 1500 * p.size, 4.2, 0, this._gain(p.mouth * 1.25, this.amp));
    inn.connect(this.f1);
    inn.connect(this.f2);
    this.nose = to;
    return inn;
  }
  /** Breath that follows the note, and the consonants, which do not. */
  _breath(mouth, to) {
    const p = this.p;
    const c = this.c;
    const n = c.createBufferSource();
    n.buffer = noiseBuffer('white', c.sampleRate);
    n.loop = true;
    this._run(n);
    for (const a of p.air) {
      const f = this._filter('bandpass', p.base * a.ratio, a.q, 0, this._gain(a.g, mouth));
      this.pitch.connect(f.detune);
      n.connect(f);
    }
    if (p.cork) {
      // a bow on cork: it catches and lets go
      const g = this._gain(0.4, this._filter('bandpass', 1250, 3.2, 0, this._gain(p.cork, mouth)));
      this._lfo(37, g.gain, 0.4);
      this._lfo(53.7, g.gain, 0.3);
      this._reed('free', 3, -20, g);
    }
    this.spit = this._gain(0, to);
    this.lips = this._filter('bandpass', 3000, 1.1, 0, this.spit);
    n.connect(this.lips);
  }
  _radio(mix) {
    const c = this.c || mix.ctx;
    const g = this._gain(0.27, mix.radio);
    let to = this._filter('lowpass', 2900, 0.9, 0, this._filter('highpass', 380, 0.8, 0, g));
    const d = c.createWaveShaper();
    d.curve = warm(2.4);
    d.connect(to);
    to = this._filter('peaking', 1500, 1, 6, d);
    to = this._filter('highpass', 520, 0.9, 0, to);
    this.out.connect(to);
    const n = c.createBufferSource();
    n.buffer = noiseBuffer('pink', c.sampleRate);
    n.loop = true;
    this.hiss = this._gain(0, this._filter('bandpass', 1900, 0.5, 0, g));
    this.hiss.gain.setTargetAtTime(0.03, c.currentTime, 0.02);
    n.connect(this.hiss);
    this._run(n);
    this.sp.A.play('radio_on', { vol: 0.9 });
  }

  /** Send every note that is due soon. */
  play() {
    if (this.over) return;
    const { notes, dur } = this.r;
    if (!this.built) {
      this._build();
      if (this.over) return;
    }
    const now = this.c.currentTime;
    while (this.i < notes.length && notes[this.i].t < this.t + AHEAD) {
      const n = notes[this.i];
      const at = Math.max(now + 0.004, now + n.t - this.t);
      if (n.gasp) this._gasp(n, at);
      else if (this.p.struck) this._strike(n, at);
      else this._note(n, at, notes[this.i + 1]);
      this.i++;
    }
    if (this.i >= notes.length && this.t > dur + (this.p.struck ? 1 : 0.1)) this._end(0.05);
  }
  _note(n, t, next) {
    const p = this.p;
    const d = n.d;
    const cents = (f) => 1200 * Math.log2(f / p.base);
    const f0 = cents(n.from);
    const f1 = cents(n.to);
    const P = this.pitch.offset;
    const soft = n.slur || n.c === 'slur' || (n.c === 'open' && p.legato);
    const gl = Math.min(d * 0.5, p.glide * (soft ? 1.4 : 1));
    const was = this.last ?? f0 - (n.c === 'hum' ? 0 : 60);
    P.setValueAtTime(this.sounding ? was : f0 - (p.scoop || 45), t);
    P.linearRampToValueAtTime(f0, t + gl + 0.004);
    if (n.run) this._scale(P, n, t, cents);
    else if (Math.abs(f1 - f0) > 4) {
      // stay, slide, arrive: a fall lands and sits there, a question is still going up when it stops
      P.setValueAtTime(f0, t + Math.max(gl + 0.006, d * 0.24));
      const over = p.scoop && Math.abs(f1 - f0) > 300 ? Math.sign(f1 - f0) * 90 : 0; // too eager to stop in time
      P.linearRampToValueAtTime(f1 + over, t + d * (over ? 0.7 : f1 > f0 ? 0.9 : 0.68));
      if (over) P.linearRampToValueAtTime(f1, t + d * 0.84);
    }
    if (n.trill) this._trill(P, f0, f1, t, d);
    this.last = n.run ? cents(n.run[n.run.length - 1]) : f1;
    this._level(n, t, next, soft);
    this._shape(n, t);
    if (this.vib) {
      const V = this.vib.gain;
      V.setValueAtTime(p.trem ? p.vib[1] : 0, t);
      const from = Math.min(p.vib[2], d * 0.6);
      if (!p.trem && d > p.vib[2] * 0.6) V.linearRampToValueAtTime(p.vib[1] * clamp((d - from) / 0.25), t + d);
    }
    if (this.chord) this.chord.gain.setTargetAtTime(n.final && p.chord.on === 'final' ? p.chord.g : 0, t, 0.02);
    if (p.chime && n.weight >= 1) this._bell(n.from * 2, t, p.chime * n.g, 0.7);
    if (p.button) this._tick(t, p.button * n.g);
  }
  /** Loudness of one note: how it is tongued, whether it leans on, whether it runs into the next. */
  _level(n, t, next, soft) {
    const p = this.p;
    const E = this.amp.gain;
    const g = n.g;
    const on = !!this.sounding;
    const a = Math.min(n.d * 0.4, p.a * (n.c === 'hum' || n.hum ? 2.2 : n.c === 'tap' ? 0.7 : 1));
    const join = next && !next.gasp && next.t - (n.t + n.d) < 0.03 && (next.slur || next.c === 'slur' || (p.legato && next.c !== 'tap'));
    const swell = p.swell || 0;
    const bell = p.bellows ? 1 + p.bellows * (this.side ? n.t % 1.3 : 1.3 - (n.t % 1.3)) * 0.4 : 1;
    if (n.end) this.side = !this.side;
    E.setValueAtTime(on ? (this.level || 0) * (soft ? 0.8 : 0.4) : 0, t);
    E.linearRampToValueAtTime(g * bell * (1 - swell * 0.4), t + a);
    const end = t + n.d;
    const r = Math.min(n.d * 0.35, p.r * (n.final ? 1.8 : 1));
    const held = g * bell * (n.fade ? 0.15 : swell ? 1 + swell * 0.3 : 0.84);
    E.linearRampToValueAtTime(held, Math.max(t + a + 0.002, end - r));
    if (join) this.level = held;
    else {
      E.linearRampToValueAtTime(0, end);
      this.level = 0;
    }
    this.sounding = join;
  }
  /** Vowel and consonant. */
  _shape(n, t) {
    const p = this.p;
    if (this.f1) {
      const [a, b] = formants(n.v);
      this.f1.frequency.setTargetAtTime(a * p.size, t, 0.022);
      this.f2.frequency.setTargetAtTime(b * p.size, t, 0.026);
    }
    const [hz, q, sec, g] = LIPS[n.squeak ? 'tap' : n.c] || LIPS.slur;
    if (!g || !p.spit) return;
    const S = this.spit.gain;
    this.lips.frequency.setValueAtTime(hz, t - 0.002);
    this.lips.Q.setValueAtTime(q, t - 0.002);
    const from = Math.max(this.c.currentTime, t - sec * 0.35);
    S.setValueAtTime(0, from);
    S.linearRampToValueAtTime(g * p.spit * n.g, from + sec * 0.35);
    S.linearRampToValueAtTime(0, from + sec);
  }
  _scale(P, n, t, cents) {
    n.run.forEach((f, i) => {
      const at = t + n.d * (0.26 + (0.5 * i) / n.run.length);
      P.setValueAtTime(cents(f), at);
      if (this.p.button) this._tick(at, this.p.button * n.g * 0.8);
      if (this.p.chime) this._bell(f * 2, at, this.p.chime * n.g * 0.6, 0.5);
    });
  }
  _trill(P, f0, f1, t, d) {
    const k = Math.floor(d / 0.055);
    for (let i = 1; i < k; i++) P.setValueAtTime(f0 + ((f1 - f0) * i) / k + (i % 2 ? 200 : 0), t + (i * d) / k);
  }
  _gasp(n, t) {
    if (!this.spit) return;
    const S = this.spit.gain;
    this.lips.frequency.setValueAtTime(1500, t);
    this.lips.frequency.linearRampToValueAtTime(2300, t + n.d);
    this.lips.Q.setValueAtTime(1.4, t);
    S.setValueAtTime(0, t);
    S.linearRampToValueAtTime(0.16 * this.p.spit, t + n.d * 0.8);
    S.linearRampToValueAtTime(0, t + n.d);
  }
  /** A glass, a spoon. */
  _strike(n, t) {
    this.amp.gain.value = 1;
    const at = t + (n.weight >= 1 ? 0 : 0.012);
    for (const [r, g, sec] of this.p.struck) {
      const f = n.from * r;
      if (f > 12000) continue;
      this._ping(
        f,
        at,
        g * n.g * (n.weight >= 1 ? 1 : 0.7),
        sec * (n.final ? 1.7 : 1) * Math.pow(784 / n.from, 0.3),
        n.to !== n.from ? (n.to / n.from) * r : 0,
      );
    }
  }
  _ping(f, t, g, sec, bend) {
    const o = this.c.createOscillator();
    const e = this.c.createGain();
    o.frequency.setValueAtTime(f, t);
    if (bend) o.frequency.linearRampToValueAtTime(f * (1 + (bend - 1) * 0.12), t + sec * 0.5); // glass can only lean, not slide
    e.gain.setValueAtTime(0, t);
    e.gain.linearRampToValueAtTime(g, t + this.p.a);
    e.gain.exponentialRampToValueAtTime(Math.max(1e-5, g * 0.002), t + sec);
    o.connect(e).connect(this.amp);
    o.start(t);
    o.stop(t + sec + 0.02);
  }
  _bell(f, t, g, sec) {
    for (const [r, k, s] of [
      [1, 1, 1],
      [2, 0.5, 0.6],
      [3.01, 0.24, 0.35],
    ]) {
      // prettier-ignore
      const o = this.c.createOscillator();
      const e = this.c.createGain();
      o.frequency.value = f * r;
      e.gain.setValueAtTime(0, t);
      e.gain.linearRampToValueAtTime(g * k, t + 0.003);
      e.gain.exponentialRampToValueAtTime(1e-4, t + sec * s);
      o.connect(e).connect(this.nose || this.out);
      o.start(t);
      o.stop(t + sec * s + 0.02);
    }
  }
  _tick(t, g) {
    const o = this.c.createOscillator();
    const e = this.c.createGain();
    o.frequency.setValueAtTime(900, t);
    o.frequency.exponentialRampToValueAtTime(300, t + 0.012);
    e.gain.setValueAtTime(g * 0.5, t);
    e.gain.exponentialRampToValueAtTime(1e-4, t + 0.02);
    o.connect(e).connect(this.out);
    o.start(t);
    o.stop(t + 0.03);
  }
  _end(sec) {
    if (this.over) return;
    this.over = true;
    if (!this.built) return;
    const t = this.c.currentTime;
    hold(this.out.gain, t);
    this.out.gain.linearRampToValueAtTime(0, t + sec);
    this.hiss?.gain.setTargetAtTime(0, t, 0.02);
    for (const s of this.live) quiet(s, t + sec + 0.08);
    if (this.strip) {
      this.strip.onLost = null;
      this.strip.loop = false;
      this.strip.until = t + sec + (this.p.struck ? 0.5 : 0.1);
    }
    if (this.o.radio) this.sp.A.play('radio_off', { vol: 0.8 });
  }
  stop(sec = 0.09) {
    this._end(sec);
  }
}

// consonants: [Hz, Q, seconds, loudness]
const LIPS = {
  hiss: [5200, 1.2, 0.1, 0.34],
  hush: [2900, 1.4, 0.09, 0.36],
  air: [1900, 0.8, 0.07, 0.16],
  tap: [3300, 1, 0.022, 0.55],
  thud: [950, 0.9, 0.024, 0.6],
  hum: [400, 1, 0.03, 0],
  open: [1500, 1, 0.03, 0.04],
  slur: [1200, 1, 0.03, 0],
};
const waves = new WeakMap();
function waveFor(c, name) {
  let m = waves.get(c);
  if (!m) waves.set(c, (m = new Map()));
  let w = m.get(name);
  if (!w) {
    const h = WAVES[name];
    const im = new Float32Array(h.length + 1);
    im.set(h, 1);
    m.set(name, (w = c.createPeriodicWave(new Float32Array(im.length), im)));
  }
  return w;
}
const curves = new Map();
function warm(k) {
  let c = curves.get(k);
  if (!c) {
    c = new Float32Array(1025);
    for (let i = 0; i < c.length; i++) c[i] = Math.tanh(((i - 512) / 512) * k) / Math.tanh(k);
    curves.set(k, c);
  }
  return c;
}

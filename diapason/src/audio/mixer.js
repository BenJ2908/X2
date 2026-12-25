// The desk: buses, scenes, ducking and the last line of defence before the loudspeaker.
//
//   far  (things in the world) ─ scene filter ─┐
//   own  (your boots, your gun) ─ scene filter ─┼─ glue ─ sfx ─┐
//   rooms (reverb) ─────────── scene filter ─ squeeze ───────┤
//   bed  (ambience) ─ duck ─── scene filter ────────── sfx ─┤
//   air  (voices here) ─────── scene filter ─┬─ voice ──────┼─ master ─ limiter ─ soft clip ─ out
//   radio (voices in your ear) ──────────────┘               │
//   music ─ duck ───────────── scene filter ─ music ─────────┤
//   ui, inner (what you hear in your own head) ──────────────┘
import { Space } from './space.js';
import { startRendering } from './bank.js';

const OPEN = 20500;
const dB = (v) => Math.pow(10, v / 20);

/** What each scene does to each bus: [low-pass Hz, gain]. `sec` is how long it takes to get there. */
export const SCENES = {
  play: { sec: 0.35 },
  pause: { sec: 0.12, far: [430, 0.3], own: [430, 0.3], room: [430, 0.25], bed: [430, 0.35], air: [700, 0.25], music: [900, 0.6] },
  // knocked out, or dazzled: pressure in the ears
  muffled: { sec: 0.06, far: [330, 0.75], own: [420, 0.8], room: [300, 0.8], bed: [260, 0.6], air: [420, 0.8], music: [520, 0.5] },
  // outside there is nothing to carry a sound: it comes up through your boots or down the radio
  suit: { sec: 0.5, far: [280, 0.7], own: [1500, 0.8], room: [260, 0.5], bed: [1200, 1], air: [420, 0.3], music: [OPEN, 0.85] },
  // inside a damper's field
  silence: { sec: 0.16, far: [620, 0.13], own: [900, 0.36], room: [200, 0], bed: [180, 0.06], air: [2600, 0.5], music: [200, 0] },
  // reading the pay slip
  slip: { sec: 0.8, far: [600, 0.2], own: [600, 0.2], room: [600, 0.2], bed: [700, 0.4], air: [900, 0.2] },
};
const BUSES = ['far', 'own', 'room', 'bed', 'air', 'music'];

export class Mixer {
  constructor(ctx) {
    this.ctx = ctx;
    const g = (v, to) => {
      const n = ctx.createGain();
      n.gain.value = v;
      if (to) n.connect(to);
      return n;
    };
    this.g = g;
    this.out = g(1, ctx.destination);
    this.clip = ctx.createWaveShaper();
    this.clip.curve = ceiling();
    this.clip.connect(this.out);
    this.limitTrim = g(1, this.clip);
    this.limit = this._squeeze(this.limitTrim, { threshold: -5, knee: 3, ratio: 20, attack: 0.001, release: 0.11 });
    this.master = g(1, this.limit);

    this.sfx = g(1, this.master);
    this.ride = g(1, this.master); // voices are lifted over a noise, as people lift them
    this.voice = g(1, this.ride);
    this.musicVol = g(1, this.master);
    this.bedVol = g(1, this.master);
    this.glueTrim = g(1, this.sfx);
    this.glue = this._squeeze(this.glueTrim, { threshold: -15, knee: 12, ratio: 3, attack: 0.003, release: 0.16 });

    // a hall may bloom after one shot; after twenty it has to give way
    this.backTrim = g(1, this.sfx);
    this.back = this._squeeze(this.backTrim, { threshold: -30, knee: 12, ratio: 5, attack: 0.02, release: 0.3 });

    this.bus = {};
    this.scene = {};
    const into = { far: this.glue, own: this.glue, room: this.back, bed: this.bedVol, air: this.voice, music: this.musicVol };
    for (const b of BUSES) {
      const v = g(1, into[b]);
      const f = ctx.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.value = OPEN;
      f.Q.value = 0.5;
      f.connect(v);
      this.scene[b] = { f, v, hz: OPEN, gain: 1 };
      this.bus[b] = b === 'bed' || b === 'music' ? g(1, f) : g(1);
      if (b !== 'bed' && b !== 'music') this.bus[b].connect(f);
    }
    this.ui = g(1, this.master);
    this.inner = g(1, this.sfx);
    this.radio = g(1, this.voice);
    this.music = g(1, this.bus.music); // what the score plays into
    this.send = g(1);
    this.space = new Space(ctx, this.send, this.bus.room);

    this.dip = { voice: 0, blast: 0 };
    this.held = { music: 1, bed: 1, far: 1, own: 1, room: 1, ride: 1 };
    this.din = 0; // decibels the glue is holding back: how loud it is in here
    this.name = '';
    this.fitted = this._fit();
  }
  _squeeze(to, o) {
    const c = this.ctx.createDynamicsCompressor();
    for (const k in o) c[k].value = o[k];
    c.settings = o;
    c.connect(to);
    return c;
  }
  /** Browsers add make-up gain to a compressor and do not say how much. Measure it on something quiet and take it off again. */
  async _fit() {
    for (const [c, trim] of [
      [this.limit, this.limitTrim],
      [this.glue, this.glueTrim],
      [this.back, this.backTrim],
    ]) {
      // prettier-ignore
      try {
        trim.gain.value = 1 / (await makeup(c.settings, this.ctx.sampleRate));
      } catch {
        trim.gain.value = 0.7;
      }
    }
  }

  // ---- faders --------------------------------------------------------------------------------------------------
  /** s: the player's settings, 0..1 each. Every bus is at unity when they are left alone. */
  levels(s) {
    const v = (x, normal) => (x <= 0.001 ? 0 : Math.pow(x / normal, 1.7));
    const t = this.ctx.currentTime;
    const set = (n, x) => n.gain.setTargetAtTime(x, t, 0.02);
    set(this.master, v(s.master ?? 0.8, 0.8));
    set(this.sfx, v(s.sfx ?? 1, 1));
    set(this.ui, v(s.sfx ?? 1, 1));
    set(this.bedVol, v(s.sfx ?? 1, 1));
    set(this.voice, v(s.voice ?? 0.9, 0.9));
    set(this.musicVol, v(s.music ?? 0.7, 0.7));
  }
  /** Ease every bus to a scene. */
  to(name, sec) {
    const s = SCENES[name] || SCENES.play;
    if (this.name === name) return;
    // coming back is as slow as the slower of the two, so that ears seem to open
    const was = SCENES[this.name];
    const k = sec ?? (name === 'play' && was ? Math.max(0.12, Math.min(0.45, was.sec * 2)) : s.sec);
    this.name = name;
    const t = this.ctx.currentTime;
    for (const b of BUSES) {
      const [hz, gain] = s[b] || [OPEN, 1];
      const n = this.scene[b];
      if (n.hz !== hz) glide(n.f.frequency, n.hz, (n.hz = hz), t, k);
      if (n.gain !== gain) n.v.gain.setTargetAtTime((n.gain = gain), t, k / 3);
    }
  }

  // ---- making room ---------------------------------------------------------------------------------------------
  /** A big bang: 0..1. Everything steady steps back for a moment. */
  blast(k) {
    this.dip.blast = Math.max(this.dip.blast, Math.min(1, k));
  }
  /** Once a frame. talking: 0..1 how much the voices want the floor. */
  update(dt, talking) {
    const d = this.dip;
    d.voice += (talking - d.voice) * Math.min(1, dt * (talking > d.voice ? 9 : 2.2));
    d.blast = Math.max(0, d.blast - dt * 1.7);
    this._hold('music', this.bus.music, dB(-7 * d.voice - 9 * d.blast));
    this._hold('bed', this.bus.bed, dB(-4 * d.voice - 10 * d.blast));
    // and a fight takes half a step back while somebody has something to say
    this._hold('far', this.bus.far, dB(-4.5 * d.voice));
    this._hold('room', this.bus.room, dB(-4.5 * d.voice));
    this._hold('own', this.bus.own, dB(-3 * d.voice));
    const din = -(this.glue.reduction?.value ?? this.glue.reduction) || 0; // an AudioParam, once upon a time
    this.din += (din - this.din) * Math.min(1, dt * (din > this.din ? 5 : 0.9));
    this._hold('ride', this.ride, dB(Math.min(4, 0.8 * this.din)));
    if (this.space.now) this.space.sweep();
  }
  _hold(k, n, v) {
    if (Math.abs(v - this.held[k]) < 0.004) return;
    this.held[k] = v;
    n.gain.setTargetAtTime(v, this.ctx.currentTime, 0.03);
  }
}

/** Filters sound natural when they move by octaves. */
function glide(p, from, to, t, sec) {
  p.cancelScheduledValues(t);
  p.setValueAtTime(Math.max(20, p.value || from), t);
  p.exponentialRampToValueAtTime(Math.max(20, to), t + sec);
}
/** Straight up to 0.7, then leans over so that nothing ever passes 0.985. */
function ceiling() {
  const c = new Float32Array(4097);
  const knee = 0.7;
  const span = 0.985 - knee;
  for (let i = 0; i < c.length; i++) {
    const x = ((i - 2048) / 2048) * 1; // the shaper clamps beyond ±1 by itself
    const a = Math.abs(x);
    c[i] = a <= knee ? x : Math.sign(x) * (knee + span * Math.tanh((a - knee) / span));
  }
  return c;
}
const known = new Map();
async function makeup(o, sr) {
  const key = JSON.stringify(o);
  if (known.has(key)) return known.get(key);
  const Off = globalThis.OfflineAudioContext || globalThis.webkitOfflineAudioContext;
  const c = new Off(1, Math.floor(sr * 0.25), sr);
  const s = c.createOscillator();
  const g = c.createGain();
  const k = c.createDynamicsCompressor();
  for (const p in o) k[p].value = o[p];
  g.gain.value = 0.001;
  s.connect(g).connect(k).connect(c.destination);
  s.start();
  const x = (await startRendering(c)).getChannelData(0);
  let top = 0;
  for (let i = x.length >> 1; i < x.length; i++) top = Math.max(top, Math.abs(x[i]));
  const m = top > 0 ? top / 0.001 : 1;
  known.set(key, m);
  return m;
}

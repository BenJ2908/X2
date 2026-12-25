// Everything the player hears except the score. Effects are made in code (sfx/), rendered ahead of time (bank.js), placed in the
// world (strips.js) and mixed (mixer.js). Voices and ambience have their own files. Nothing here ever throws because a browser
// has no sound, has not been clicked yet, or has put the tab to sleep: calls just do nothing until there is something to do.
import { SFX, SURFACE, stand } from './sfx.js';
import { Bank, canRender, weight } from './bank.js';
import { NEEDS } from './needs.js';
import { Mixer, SCENES } from './mixer.js';
import { Ears, Strips, whereIs, quiet, hold } from './strips.js';
import { Loop } from './loops.js';
import { Ambience } from './ambience.js';
import { Speech } from './voice.js';
import { clamp } from '../core/util.js';

/** What to have ready first: the things a hand, a foot or a stranger with a gun will need in the first minute. */
const FIRST = `tick click pick use save goal hint toast step_metal step_rubber step_stone door jump land hurt ring ring_ready ring_dull
  melee_swing melee_hit shot_carbine dry reload_carbine_out reload_carbine_in vent swap ads impact_metal impact_stone impact_cloth
  impact_glass impact_wood notice noticed spotted quiet_chime ready_hush shot_hush whiz step_boot suit_down knockout
  shield_hit shield_break heartbeat blast pickup heal step_tile step_wood step_grate step_carpet card_chime tone_card lever switch valve crank string_pluck string_hum
  breach_cut breach_knock breach_fall breach_slam breach_push breach_bloom shutter_big bell_plate punch_clock string_fray
  string_snap`.split(/\s+/);
const words = (s) => s.trim().split(/\s+/);
/** Everything a place can ask for, small things before big ones. Where nobody has looked (a test level), everything there is. */
function list(id) {
  const known = id === null || NEEDS[id];
  const rest = known ? [...words(NEEDS[id] || ''), ...words(NEEDS.all)] : Object.keys(SFX);
  return [...FIRST, ...rest.filter((n) => SFX[n]).sort((a, b) => weight(SFX[a]) - weight(SFX[b]))];
}
const NOTHING = Object.freeze({ stop() {}, set() {}, dur: 0 });
/** Which effects does a script mention? Reads the source of every function it can reach, so that nobody has to keep a list. */
export function mentioned(def) {
  const found = new Set();
  const seen = new Set();
  const walk = (o, deep) => {
    if (typeof o === 'string') return void (SFX[o] && found.add(o));
    if (!o || deep > 7 || (typeof o !== 'object' && typeof o !== 'function') || seen.has(o) || seen.size > 4000) return;
    seen.add(o);
    if (typeof o === 'function') for (const m of String(o).matchAll(/['"`]([a-z]+(?:_[a-z]+)*)['"`]/g)) if (SFX[m[1]]) found.add(m[1]);
    for (const k of Object.keys(o)) walk(o[k], deep + 1);
  };
  walk(def, 0);
  return [...found];
}
const LAG = 0.018;

export class Audio {
  constructor(G) {
    this.G = G;
    this.ctx = null; // the AudioContext, once the player has touched something
    this.musicBus = null; // where the score plays into
    this.missing = []; // names that were asked for and do not exist
    this.mixed = 'play'; // the scene the game asked for last, pauses aside
    this.paused = false;
    this.bank = new Bank(SFX);
    this.ears = new Ears();
    this.loops = new Map();
    this.speech = new Speech(this);
    this.ambient = new Ambience(this);
    this.place = null; // the level on its way, or here
    this.cell = null;
    this.slow = 1;
    this.tick = 0;
    this.stood = -1;
    this.stuck = 0;
    this.at_ = { x: 0, y: 0, z: 0 };
    G?.events?.on?.('state', (e) => this._state(e));
    this._listen();
  }

  // ---- waking up ----------------------------------------------------------------------------------------------
  _listen() {
    if (typeof addEventListener !== 'function') return;
    const wake = () => this.unlock();
    for (const e of ['pointerdown', 'keydown', 'touchend', 'gamepadbuttondown']) addEventListener(e, wake, { capture: true, passive: true });
    document.addEventListener('visibilitychange', () => {
      if (!this.ctx || this.lent) return;
      if (document.hidden) this.ctx.suspend?.().catch(() => {});
      else this.unlock();
    });
    // A page can put the frame out of sight without telling it. No picture is asked for any more, and the hum would go on alone.
    let unseen = 0; // seconds without a frame
    const seen = () => {
      if (unseen > 4 && this.ctx) this.unlock();
      unseen = 0;
    };
    setInterval(() => {
      requestAnimationFrame(seen);
      if (++unseen === 5 && this.live && !this.lent) this.ctx.suspend?.().catch(() => {});
    }, 1000);
  }
  /** Call from any click or key; it is safe to call it every time. Tests may lend a context of their own. */
  unlock(ctx = null) {
    if (this.ctx) {
      if (!this.lent && this.ctx.state !== 'running' && !document.hidden) this.ctx.resume?.().catch(() => {});
      return;
    }
    const Ctx = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (this.mute || (!ctx && !Ctx) || !canRender) return;
    this.lent = !!ctx;
    try {
      ctx ??= new Ctx({ latencyHint: 'interactive', sampleRate: 44100 });
    } catch {
      try {
        ctx = new Ctx();
      } catch {
        this.mute = true; // no sound card, or too many contexts open: play on in silence
        return;
      }
    }
    try {
      this._open(ctx);
    } catch (e) {
      console.warn('No sound this time', e);
      this.mute = true;
      this.ctx = this.mix_ = this.musicBus = null;
    }
  }
  _open(ctx) {
    const m = new Mixer(ctx);
    this.ctx = ctx;
    this.mix_ = m;
    this.musicBus = m.music;
    this.strips = new Strips(m, this.ears);
    this.speech.open(m, this.strips);
    this.ambient.open(m);
    if (this.settings) m.levels(this.settings);
    this._scene();
    if (!this.lent) {
      ctx.resume?.().catch(() => {});
      this._stayAwake(ctx);
      this.ahead(this.place);
    }
    this.G?.events?.emit?.('sound-on', ctx);
  }
  /**
   * After half a minute of perfect silence (a slow loading screen will do) Chrome closes the output, and when the next sound opens
   * it again the clock may never start. So there is always a whisper, 140 dB below anything.
   */
  _stayAwake(ctx) {
    const k = ctx.createConstantSource?.();
    if (!k) return;
    k.offset.value = 1e-7;
    k.connect(ctx.destination);
    k.start();
  }
  /** A clock that stands still all the same (headphones pulled out, a laptop waking up) is stopped and started. */
  _watch(dt) {
    const t = this.ctx.currentTime;
    this.stuck = t === this.stood ? this.stuck + dt : 0;
    this.stood = t;
    if (this.stuck < 2 || this.lent) return;
    this.stuck = -6; // and give it time before trying again
    const c = this.ctx;
    c.suspend?.()
      .then(() => !document.hidden && c.resume())
      .catch(() => {});
  }
  /** Is there a clock to schedule against? */
  get live() {
    return !!this.ctx && (this.lent || this.ctx.state === 'running');
  }
  applySettings(s) {
    this.settings = s;
    this.mix_?.levels(s);
  }
  /** A place is being built: what only it can ask for is made now, and what only the last one needed is let go. */
  ahead(id) {
    this.place = id;
    if (this.mix_ && !this.lent) this.bank.fill(list(id));
  }
  /** Have these ready soon. A level can call this in setup for the big moments it knows are coming. */
  need(names) {
    if (this.mix_) this.bank.soon([names].flat().filter((n) => SFX[n]));
  }

  // ---- one sound ----------------------------------------------------------------------------------------------
  /** A sound that is nowhere in particular: your own hands, the interface. o: { vol, rate, pan, delay } (or at: a place, as in at()) */
  play(name, o = {}) {
    return this._fire(name, o, o.at || null);
  }
  /** A sound somewhere in the world. pos: a vector, a mark or a person. o: { vol, rate, range, ref, follow, lid (Hz), walls (0: ignore them) } */
  at(name, pos, o = {}) {
    return this._fire(name, o, pos || null);
  }
  /** One footfall on a kind of floor. */
  step(surface, o = {}) {
    const s = SURFACE[surface] || surface || 'metal';
    if (s === 'felt') return this._fire('step_carpet', o, o.at || null); // step_felt is what the Quiet wear, not a floor
    return this._fire(SFX['step_' + s] ? 'step_' + s : 'step_metal', o, o.at || null);
  }
  _find(name) {
    if (SFX[name]) return name;
    const [like, known] = stand(name);
    if (!known && !this.missing.includes(name)) {
      this.missing.push(name);
      console.warn(`No sound called "${name}"${like ? `, using ${like}` : ''}`);
    }
    return like;
  }
  _fire(name, o, pos) {
    name = this._find(name);
    if (!name || !this.live || (o.vol ?? o.gain) === 0) return NOTHING;
    const e = this.bank.entry(name);
    if (pos) pos = whereIs(pos, this.at_);
    if (e.takes.length) return this._start(e, o, pos);
    // not made yet: make it now, and play it if it is not embarrassingly late
    const asked = this.ctx.currentTime;
    const spot = pos ? { x: pos.x, y: pos.y, z: pos.z } : null;
    const h = { stop: () => (h.off = true), set: () => {}, dur: 0 };
    this.bank.want(name).then(
      () => {
        const late = this.ctx.currentTime - asked;
        if (!h.off && this.live && late < clamp(e.def.dur * 0.3, 0.13, 1.6)) Object.assign(h, this._start(e, o, spot));
      },
      () => {},
    );
    return h;
  }
  _start(e, o, pos) {
    const d = e.def;
    const S = this.strips;
    const now = this.ctx.currentTime;
    const vol = o.vol ?? o.gain ?? 1;
    if (now - e.at < (d.gap ?? LAG)) return NOTHING;
    const range = o.range || d.range || 40;
    const ref = o.ref || Math.min(d.ref || 3, range * 0.3);
    let size = vol;
    if (pos) {
      const p = this.ears.p;
      const r = Math.hypot(pos.x - p.x, pos.y - p.y, pos.z - p.z);
      if (r >= range) return NOTHING;
      size *= ref / Math.max(ref, r);
    }
    const [n, old] = S.same(e.name);
    if (n >= (d.max ?? 4)) S.cut(old);
    const kind = pos ? 'far' : d.bus === 'ui' ? 'ui' : 'own';
    const worth = (d.pr ?? 5) * 6 + 20 * Math.log10(size + 1e-4);
    const s = S.take(kind, worth);
    if (!s) return NOTHING;
    const buf = this._take(e, now);
    e.at = now;
    const vary = d.vary ?? 0.03;
    const rate = (o.rate || 1) * (1 + (Math.random() * 2 - 1) * vary);
    const k = kind === 'ui' ? 1 : this.slow;
    const t = Math.max(now, s.stolen || 0) + (o.delay || 0);
    S.fit(s, {
      name: e.name,
      vol,
      pos,
      pan: o.pan,
      follow: o.follow,
      ref,
      range,
      walls: o.walls ?? d.walls,
      lid: o.lid,
      wet: (d.send ?? 1) * (pos ? 1 : 0.7),
      worth,
      until: t + buf.duration / (rate * k) + 0.06,
    });
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    src.playbackRate.value = rate * k;
    src.tune = rate;
    src.connect(s.lp);
    src.start(t);
    s.src = [src];
    if (d.duck) this.mix_.blast(d.duck * Math.min(1, s.audible * 1.3));
    return new Shot(this, s, src, buf.duration / rate);
  }
  /** Which of its takes? At random but never twice running, in turn, or climbing with a burst. */
  _take(e, now) {
    const n = e.takes.length;
    const how = e.def.take;
    let i;
    if (how === 'climb') {
      e.run = now - e.at > 0.32 ? 0 : e.run + 1;
      const all = e.def.n;
      i = e.run < all ? e.run : all - 3 + ((e.run - all) % 3);
    } else if (how === 'cycle') i = e.last + 1;
    else {
      i = Math.floor(Math.random() * n);
      if (i === e.last) i++;
    }
    e.last = i % (how === 'climb' ? e.def.n : n);
    return e.takes[e.last] || e.takes[Math.min(e.last, n - 1)] || e.takes[0];
  }

  // ---- sounds that go on ----------------------------------------------------------------------------------------
  /** Start (or adjust) a loop. The same id is always the same loop. pos null: it is nowhere in particular. */
  loop(id, name, pos = null, o = {}) {
    name = this._find(name);
    if (!name) return NOTHING;
    let l = this.loops.get(id);
    if (l && l.name !== name) {
      l.stop(0.3);
      l = null;
    }
    if (!l) {
      l = new Loop(this, id, name, SFX[name], pos, o);
      l.scenery = this.G?.state === 'loading';
      this.loops.set(id, l);
    } else {
      l.wake();
      l.set({ ...o, pos });
    }
    return l;
  }
  stopLoops(sec = 0.4) {
    for (const l of this.loops.values()) l.stop(sec);
    this.speech.stop();
    this.ambient.override(null);
  }

  // ---- voices, beds, scenes ---------------------------------------------------------------------------------------
  /** Say a line. Returns { dur, stop() }; dur is right even when nothing can be heard. */
  voice(who, text, o = {}) {
    return this.speech.say(who, text, o);
  }
  /** Take over the ambience: a preset name, { layer: level }, or null to let the rooms decide again. */
  ambience(what, sec = 2) {
    this.ambient.override(what, sec);
  }
  /** 'play' 'pause' 'muffled' 'suit' 'silence'. Coming back from a pause returns to whatever was set before it. */
  mix(name) {
    if (name === 'pause') this.paused = true;
    else if (name === 'play' && this.paused) this.paused = false;
    else this.mixed = SCENES[name] ? name : 'play';
    this._scene();
  }
  _scene() {
    if (!this.mix_) return;
    const st = this.G?.state;
    let s = this.paused ? 'pause' : this.mixed;
    if (st === 'slip') s = 'slip';
    else if (s === 'play' && this.cell?.reverb === 'hull') s = 'suit'; // out on the hull there is no air
    this.scene = s;
    this.mix_.to(s);
  }
  _state({ now, was }) {
    if (now === 'loading' || now === 'title') {
      this.paused = false;
      this.mixed = 'play';
      this.speech.stop();
      // a fresh start: whatever still matters will be asked for again
      if (now === 'loading' && was !== 'loading') for (const l of this.loops.values()) l.rest();
    }
    if (now === 'play') this.paused = false;
    if (now === 'title') this.ahead(null);
    this.bank.hurry = now !== 'play';
    this._scene();
  }

  // ---- once a frame -------------------------------------------------------------------------------------------------
  update(dt) {
    this.speech.clock(dt);
    if (!this.live) return;
    this._watch(dt);
    const G = this.G;
    const L = G.level;
    const E = this.ears;
    E.follow(G.engine?.camera, L);
    if (this.tick++ % 6 === 0) this._where(L);
    this._pace(clamp(0.5 + 0.5 * (G.speed ?? 1), 0.4, 1.2) * (G.state === 'dead' ? 0.82 : 1));
    this.mix_.space.work();
    this.strips.update();
    let i = 0;
    for (const l of this.loops.values()) l.update(dt, (this.tick + i++) % 12 === 0);
    this.speech.update();
    this.ambient.update(dt, L, this.cell, this.scene);
    this.mix_.update(dt, this.speech.floor);
  }
  _where(L) {
    this.bank.calm = !L || (L.alert === 'green' && !this.G.mode);
    const p = this.ears.p;
    const c = L?.cellAt?.(p.x, p.y, p.z) || null;
    if (L !== this.level_) {
      this.level_ = L;
      this.cell = null;
      if (L?.cells) this.mix_.space.prepare([...L.cells.values()].map((x) => x.reverb));
      const id = L?.def?.id ?? L?.id ?? null;
      if (L && id !== this.place) this.ahead(id); // nobody said it was coming
      if (L?.def && !this.lent && !NEEDS[id]) this.need(mentioned(L.def));
    }
    if (c === this.cell && c) return;
    if (c || !L) this.cell = c;
    const s = this.mix_.space;
    if (L) s.enter(this.cell?.reverb || L.def?.reverb || 'room', 0.14);
    this._scene();
  }
  /** Slow motion slows what is already sounding too. */
  _pace(k) {
    if (Math.abs(k - this.slow) < 0.01) return;
    const now = this.ctx.currentTime;
    for (const s of this.strips.all) {
      if (s.free || s.kind === 'ui' || s.loop || !s.src) continue;
      for (const x of s.src) if (x.tune) x.playbackRate.setTargetAtTime(x.tune * k, now, 0.04);
      s.until = now + (s.until - now) * (this.slow / k);
    }
    this.slow = k;
  }
}

/** What play() and at() give back. Most callers drop it. */
class Shot {
  constructor(A, strip, src, dur) {
    this.A = A;
    this.strip = strip;
    this.src = src;
    this.dur = dur;
  }
  get on() {
    return !this.strip.free && this.strip.src?.[0] === this.src;
  }
  set({ vol, pos, rate } = {}) {
    if (!this.on) return;
    const s = this.strip;
    if (vol !== undefined) s.vol = vol;
    if (pos) whereIs(pos, s.pos);
    if (rate) {
      this.src.tune = rate;
      this.src.playbackRate.setTargetAtTime(rate * this.A.slow, this.A.ctx.currentTime, 0.04);
    }
    if (vol !== undefined && !s.placed) s.g.gain.setTargetAtTime(vol, this.A.ctx.currentTime, 0.02);
  }
  stop(sec = 0.05) {
    if (!this.on) return;
    const s = this.strip;
    const t = this.A.ctx.currentTime;
    for (const p of [s.g.gain, s.send?.gain]) if (p) (hold(p, t), p.linearRampToValueAtTime(0, t + sec));
    quiet(this.src, t + sec + 0.01);
    s.placed = false; // stop steering it, it is on its way out
    s.until = t + sec + 0.02;
  }
}

// Dialogue timing: one line at a time, on game time, skippable. Drawing is the HUD's job, voices are audio's.
import { CAST } from './cast.js';

export class Talk {
  constructor(G) {
    this.G = G;
    this.now = null; // the line on screen
    this.choice = null; // { prompt, options, index }
    this.fast = false; // skipping a scene: every line finishes at once
    this.recent = new Map();
  }
  reset() {
    this._end();
    this.now = null;
    this.choice = null;
    this.fast = false;
    this.G.hud.subtitle(null);
    this.G.hud.choice(null);
  }
  /** Say one line. o: { radio, hold (extra seconds), quick, bark } Resolves when it has been read. */
  line(who, text, o = {}) {
    if (this.fast) return Promise.resolve();
    this._end();
    return new Promise((ok) => {
      const c = CAST[who] || { name: who };
      const actor = this.G.level?.actors.find((a) => a.who === who && !a.down);
      const words = c.voice === 'whistle' ? text : text.replace(/\[.*?\]/g, '').trim();
      const v = words ? this.G.audio?.voice?.(who, words, { at: o.radio ? null : actor, radio: o.radio, bark: o.bark }) : null;
      const read = Math.max(1.5, 0.75 + text.length * 0.05);
      const dur = Math.max(read, v?.dur || 0) * (o.quick ? 0.8 : 1) + (o.hold || 0);
      this.now = { who, name: c.name, color: c.color, text, t: 0, dur, ok, v, actor, bark: !!o.bark, radio: !!o.radio };
      if (actor) actor.talking = true;
      this.G.hud.subtitle({ who, name: c.name, color: c.color, text, radio: !!o.radio, bark: !!o.bark });
    });
  }
  /** Something shouted in passing. Dropped if anyone is talking or if they said it a moment ago. */
  bark(who, text, o = {}) {
    if (this.now || this.fast) return false;
    const t = this.G.time;
    if ((this.recent.get(text) ?? -1e9) > t - 25) return false;
    this.recent.set(text, t);
    this.line(who, text, { ...o, bark: true, quick: true });
    return true;
  }
  /** Let the player answer. options: [{ id, text }] */
  choose(prompt, options) {
    return new Promise((ok) => {
      this._end();
      this.choice = { prompt, options, index: 0, ok };
      this.G.player.frozen = true;
      this.G.hud.choice(this.choice);
    });
  }
  pick(i) {
    const c = this.choice;
    if (!c || !c.options[i]) return;
    this.choice = null;
    this.G.player.frozen = false;
    this.G.hud.choice(null);
    this.G.audio?.play?.('pick');
    c.ok(c.options[i].id);
  }
  /** Skip what is being said now. */
  skip() {
    if (this.now) this.now.t = 1e9;
  }
  _end() {
    const n = this.now;
    if (!n) return;
    this.now = null;
    if (n.actor) n.actor.talking = false;
    n.v?.stop?.();
    this.G.hud.subtitle(null);
    n.ok();
  }
  update(dt) {
    const I = this.G.input;
    if (this.choice) {
      const c = this.choice;
      const n = c.options.length;
      for (let i = 0; i < n; i++) if (I.hit('w' + (i + 1))) return this.pick(i);
      const step = (I.hit('back') || I.hit('down') || I.scroll > 0 ? 1 : 0) - (I.hit('fwd') || I.hit('up') || I.scroll < 0 ? 1 : 0);
      if (step) {
        c.index = (c.index + step + n) % n;
        this.G.hud.choice(c);
        this.G.audio?.play?.('tick');
      }
      if (I.hit('use') || I.hit('skip') || (I.hit('fire') && I.device !== 'touch')) return this.pick(c.index);
    }
    if (this.now) {
      this.now.t += dt;
      if (I.hit('skip') && !this.now.bark && !this.G.cineCam) this.now.t = 1e9;
      if (this.now.t >= this.now.dur) this._end();
    }
  }
}

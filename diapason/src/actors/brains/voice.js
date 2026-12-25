// Shouting. One voice at a time, never the same line twice running, and the lines that warn the player come first.
// The words are in story/barks.js: BARKS[team][event] = [lines].
import { BARKS } from '../../story/barks.js';
import { rnd } from './job.js';

/** What to say instead when nobody has written a line for exactly this. */
const LIKE = {
  rush: ['push', 'spot'],
  flash: ['throw', 'grenade'],
  mortar: ['throw', 'grenade'],
  damper: ['push', 'spot'],
  present: ['order'],
  halt: ['arrest', 'spot'],
  again: ['refound', 'spot'],
  shield: ['hurt'],
  wake: ['hear'],
  last: ['back'],
};
/** chatter, news, orders, and warnings the player is owed */
export const PRIO = { chatter: 0, news: 1, order: 2, warning: 3 };
const EARSHOT = 34;

export class Voice {
  constructor(M) {
    this.M = M;
    this.quietUntil = 0;
    this.last = new Map(); // event -> line said last time
    this.waiting = null; // an order or a warning that could not get a word in
  }

  /** What e would say about it: a kind with words of its own (officers) uses those, everybody else speaks for their side. */
  linesFor(e, event) {
    // somebody with a name says what the level wrote for them (option barks), and nothing else
    if (e.o?.barks) return e.o.barks[event]?.length ? e.o.barks[event] : null;
    const b = BARKS[e.kind] || BARKS[e.team];
    if (!b) return null;
    if (b[event]?.length) return b[event];
    for (const k of LIKE[event] || []) if (b[k]?.length) return b[k];
    return null;
  }

  /** e says something about `event`. Returns true if it was said out loud now. */
  say(e, event, prio = PRIO.news) {
    const M = this.M;
    const G = M.G;
    if (!G.talk || e.silent || e.down || (M.time < this.quietUntil && prio < PRIO.warning)) return false;
    const P = G.player;
    if (P.active && e.pos.distanceTo(P.pos) > EARSHOT) return false;
    if (G.talk.now || G.talk.choice) {
      // nobody talks over the story; over another shout an order may wait its turn
      if (prio >= PRIO.order && G.talk.now?.bark) this.waiting = { e, event, prio, till: M.time + 1.2 };
      return false;
    }
    const lines = this.linesFor(e, event);
    if (!lines) return false;
    const was = this.last.get(event);
    const from = Math.floor(Math.random() * lines.length);
    for (let i = 0; i < lines.length; i++) {
      const text = lines[(from + i) % lines.length];
      if (text === was && lines.length > 1) continue;
      if (!this._speak(e, text)) continue;
      this.last.set(event, text);
      this.quietUntil = M.time + (prio >= PRIO.order ? rnd(1.2, 2) : rnd(3, 6));
      return true;
    }
    return false;
  }
  /** Say exactly this (idle conversations the level wrote). */
  line(e, text) {
    if (this.M.G.talk?.now || e.down) return false;
    return this._speak(e, text);
  }
  _speak(e, line) {
    if (this.M.hushed) return false; // inside a damper's silence nobody can hear them
    const text = Array.isArray(line) ? line[1] : line; // [who, text], as in the story's own files, or only the text
    // subtitles and the voice find their speaker by name, so wear the name for the length of the call
    const was = e.who;
    e.who = was || e.team;
    const ok = this.M.G.talk.bark(was || e.team, text);
    e.who = was;
    return ok !== false;
  }

  update() {
    const w = this.waiting;
    if (!w) return;
    if (this.M.time > w.till || w.e.down) this.waiting = null;
    else if (!this.M.G.talk?.now) {
      this.waiting = null;
      this.quietUntil = 0;
      this.say(w.e, w.event, w.prio);
    }
  }
}

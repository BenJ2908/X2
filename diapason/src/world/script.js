// Mission scripting. A level's story is a list of beats; each beat is an async function using `S`.
// Everything runs on game time, stops dead when the level is left, and can restart from any beat.
import { clamp } from '../core/util.js';

export class Script {
  constructor(G, L) {
    this.G = G;
    this.L = L;
    this.waits = new Set();
    this.dead = false;
    this.beat = null;
    this.time = 0;
    this.queue = Promise.resolve();
    this.hushed = 0;
    this.goal = null;
    this.groups = new Map();
    this.auto = null;
  }
  // ---- plumbing --------------------------------------------------------------------
  /** Resolve when test(dt) is truthy; checked every frame. dt: seconds since the last look, for whoever counts them. */
  until(test, tag = null) {
    return new Promise((ok) => {
      const w = { test, ok, tag };
      this.waits.add(w);
    });
  }
  wait(sec) {
    const t = this.time + sec;
    return this.until(() => this.time >= t);
  }
  /** Resolve after the game emits `type` (optionally matching fn). */
  event(type, fn) {
    return new Promise((ok) => {
      const off = this.G.events.on(type, (e) => {
        if (this.dead) return off();
        if (!this._over && (!fn || fn(e))) {
          off();
          ok(e);
        }
      });
    });
  }
  update(dt) {
    this.time += dt;
    for (const w of [...this.waits]) {
      let v;
      try {
        v = w.test(dt);
      } catch (e) {
        console.error('Script wait failed', e);
        v = true;
      }
      if (v) {
        this.waits.delete(w);
        w.ok(v);
      }
    }
  }
  stop() {
    this.dead = true;
    this.waits.clear();
  }
  /** Nobody is there to go on: the script has been stopped, or the player lies on the floor and will begin again. */
  get _over() {
    return this.dead || this.G.state === 'dead';
  }
  /** What ends by itself (a line, a move of the camera) must not wake a script that is over: it would go on in the next one's world. */
  _mine(p) {
    return p.then((v) => (this._over ? this.later : v));
  }
  get later() {
    return new Promise(() => {});
  }

  /** Run beats from `from` (id or index). Later beats' setup() is replayed so the world matches. */
  async run(beats, from) {
    let i = typeof from === 'string' ? beats.findIndex((b) => b.id === from) : from || 0;
    if (i < 0) i = 0;
    for (let k = 0; k < i; k++) await beats[k].skip?.(this, this.L);
    let first = true;
    for (; i < beats.length && !this.dead; i++) {
      const b = beats[i];
      this.beat = b.id;
      this.index = i;
      const m = b.at && this.L.marks.get(b.at);
      if (first && m) {
        this.G.player.spawn(m);
        this.G.snapCamera?.();
      }
      first = false;
      if (b.save !== false) this.G.checkpoint(this.L.id, b.id);
      this.G.events.emit('beat', b.id);
      await b.run(this, this.L);
      if (this._over) return this.later;
    }
    return true;
  }

  // ---- talk ----------------------------------------------------------------------------
  /** One line of dialogue. who = key in story/cast.js. Waits until it has been read. opts: { radio, hold, quick, unless } */
  say(who, text, o = {}) {
    const hush = this.hushed;
    const p = this._mine(
      this.queue.then(() => {
        if (this.dead) return this.later;
        if (hush !== this.hushed || o.unless?.()) return; // nobody wants to hear it now
        return this.G.talk.line(who, text, o);
      }),
    );
    this.queue = p.catch(() => {});
    return p;
  }
  /**
   * Several lines: [['dunnock','...'], ['forty','...']]. A conversation is kept in one piece: whoever speaks next waits for its end.
   * o.unless: a test looked at before each line; once it is true, the rest of the conversation is dropped.
   */
  talk(lines, o) {
    return Promise.all(lines.map(([who, text, l]) => this.say(who, text, o ? { ...l, ...o } : l))).then(() => {});
  }
  /** Quiet, everybody: the line being spoken stops and those still waiting are dropped. For what cannot wait its turn: S.hush(); S.talk(T.now). */
  hush() {
    this.hushed++;
    if (this.G.talk.now) this.G.talk._end();
  }
  /** Fire and forget; dropped if someone is already talking. */
  bark(who, text, o) {
    this.G.talk.bark(who, text, o);
  }
  /** Player picks an answer. options: [{ id, text }]. Resolves to the id. */
  choose(prompt, options) {
    return this.queue.then(() => (this.dead ? this.later : this.G.talk.choose(prompt, options)));
  }

  /** A choice as the script files write it, { prompt, options, replies }: ask, play the matching reply, return the id. */
  async ask(c) {
    const id = await this.choose(c.prompt, c.options);
    if (c.replies?.[id]) await this.talk(c.replies[id]);
    return id;
  }
  /** Lines to mutter one at a time while the player dawdles over the current goal. Ends by itself when the goal changes. */
  nag(lines, every = 26) {
    const goal = this.goal;
    let i = 0;
    let t = this.time + every;
    this.until(() => {
      if (this.goal !== goal || i >= lines.length) return true;
      if (this.time > t && !this.G.talk.now && !this.G.talk.choice) {
        const [who, text, o] = lines[i++];
        this.bark(who, text, o);
        t = this.time + every * (1 + i * 0.5);
      }
      return false;
    });
  }

  // ---- goals ------------------------------------------------------------------------------
  /** Show an objective. at = {x,y,z} | mark name | function returning a position (moves the marker). */
  objective(text, at = null, o = {}) {
    const p = typeof at === 'string' ? this.L.marks.get(at) : at;
    this.goal = { text, at: p, kind: o.kind || (p ? 'reach' : 'info'), ...o };
    this.G.hud.objective(text, o.note || '');
    this.G.hud.marker(
      'goal',
      p
        ? () => {
            const q = typeof p === 'function' ? p() : p;
            return q && { x: q.x, y: (q.y || 0) + (o.up ?? 1.5), z: q.z };
          }
        : null,
    );
    if (o.sound !== false) this.G.audio?.play?.('goal');
    return this.goal;
  }
  done() {
    this.goal = null;
    this.G.hud.objective(null);
    this.G.hud.marker('goal', null);
  }
  /** Walk to a mark, zone or point. */
  async reach(where, o = {}) {
    const L = this.L,
      P = this.G.player,
      zone = typeof where === 'string' && L.zones.has(where),
      p = zone ? centre(L.zones.get(where)) : typeof where === 'string' ? L.marks.get(where) : where;
    if (!p) throw new Error(`Script: no mark or zone "${where}"`);
    if (o.text) this.objective(o.text, p, o);
    else if (this.goal) this.goal.at = p;
    const r = o.r || 1.8;
    await this.until(
      () => !P.dead && (zone ? L.inZone(where, P.pos) : Math.hypot(P.pos.x - p.x, P.pos.z - p.z) < r && Math.abs(P.pos.y - (p.y || 0)) < 2.4),
      { reach: p },
    );
    if (o.text) this.done();
  }
  /** Use one thing once. o: { at:[x,y,z]|{x,y,z}, label, hold, reach, text } */
  async use(o) {
    const pos = Array.isArray(o.at) ? { x: o.at[0], y: o.at[1], z: o.at[2] } : typeof o.at === 'string' ? this.L.marks.get(o.at) : o.at;
    if (o.text) this.objective(o.text, pos, { kind: 'use', up: 0.45, ...o.goal });
    const it = await new Promise((ok) => {
      const u = addUse(this.L, {
        ...o,
        pos,
        at: undefined,
        fn: () => {
          u.remove();
          ok(u);
        },
      });
    });
    this.G.audio?.play?.(o.sound || 'use');
    if (o.text) this.done();
    return it;
  }

  /** Have the player work a control from toys.js: await S.work(lever, { text: 'Drop the shutter' }). o.until: a test of your own. */
  async work(toy, o = {}) {
    const n = toy.worked;
    if (o.text) this.objective(o.text, toy.use.pos, { kind: 'use', up: 0.4, ...o });
    await this.until(o.until || (() => toy.worked > n));
    if (o.text) this.done();
    return toy;
  }

  // ---- fighting ------------------------------------------------------------------------------
  /** Bring in enemies: list of [kind, markName|{x,y,z,yaw}, opts]. They join group `g`. */
  spawn(g, list) {
    let s = this.groups.get(g);
    if (!s) this.groups.set(g, (s = []));
    for (const [kind, at, o = {}] of list) {
      const m = typeof at === 'string' ? this.L.marks.get(at) : at;
      if (!m) throw new Error(`Script: no mark "${at}"`);
      s.push(this.G.spawnEnemy(kind, m, { group: g, ...o }));
    }
    return s;
  }
  alive(g) {
    return (this.groups.get(g) || []).filter((e) => !e.dead && !e.down).length;
  }
  /** Wait until at most `left` of the group are standing. */
  async clear(g, o = {}) {
    const gs = Array.isArray(g) ? g : [g],
      n = () => gs.reduce((s, k) => s + this.alive(k), 0),
      near = () => {
        let b = null,
          bd = 1e9;
        for (const k of gs)
          for (const e of this.groups.get(k) || [])
            if (!e.dead && !e.down) {
              const d = e.pos.distanceTo(this.G.player.pos);
              if (d < bd) {
                bd = d;
                b = e;
              }
            }
        return b?.pos;
      };
    if (o.text) this.objective(o.text, o.mark === false ? null : () => (n() <= (o.markAt ?? 3) ? near() : null), { kind: 'fight', up: 2.1, ...o });
    await this.until(() => n() <= (o.left || 0), { fight: gs });
    if (o.text) this.done();
  }

  /** Countdown on the HUD. Returns { left, stop(), out }: `out` resolves true if it runs dry, false if stopped. */
  timer(label, sec) {
    const c = { left: sec, on: true, stop: () => (c.on = false) };
    let was = this.time;
    c.out = this.until(() => {
      c.left -= this.time - was;
      was = this.time;
      this.G.hud.timer(label, Math.max(0, c.left));
      return !c.on || c.left <= 0;
    }).then(() => {
      this.G.hud.timer(null);
      return c.on;
    });
    return c;
  }

  // ---- world -----------------------------------------------------------------------------------
  door(id) {
    const d = this.L.doors.get(id);
    if (!d) throw new Error(`Script: no door "${id}"`);
    return d;
  }
  alert(a) {
    this.L.setAlert(a);
  }
  music(s) {
    this.G.music?.set?.(s);
  }
  power(cell, v) {
    this.L.setPower(cell, v);
  }
  sound(n, at, o) {
    return at ? this.G.audio?.at?.(n, typeof at === 'string' ? this.L.marks.get(at) : at, o) : this.G.audio?.play?.(n, o);
  }
  shake(v) {
    this.G.player.shake(v);
  }
  toast(t, o) {
    this.G.hud.toast(t, o);
  }
  hint(t, sec = 6) {
    this.G.hud.hint(t, sec);
  }
  give(what, n) {
    return this.G.weapons.give(what, n);
  }
  /** For `skip`: hand over something an earlier beat gave, unless they have it. */
  issue(what, n) {
    if (this.G.weapons.has?.(what) === false) this.G.weapons.give(what, n);
  }
  /** Screen fade: to 1 = covered. colour [r,g,b]. */
  async fade(to, sec = 0.6, colour) {
    const u = this.G.engine.post.u,
      from = u.fade.value;
    if (colour) u.fadeC.value.setRGB(...colour);
    const t0 = this.time;
    await this.until(() => {
      const t = clamp((this.time - t0) / (sec || 1e-3));
      u.fade.value = from + (to - from) * t;
      return t >= 1;
    });
  }
  /** Cutscene camera. keys: [{ t, pos:[x,y,z], look:[x,y,z], fov }]. Player is held until it ends; skippable. */
  async camera(keys, o = {}) {
    await this._mine(this.G.cine.play(keys, o));
    this.G.talk.fast = false;
  }
  /** Camera move with dialogue over it. lines: [[who, text, opts]] or async fn. Skipping drops both. */
  async scene(keys, lines, o = {}) {
    const talk = typeof lines === 'function' ? lines() : this.talk(lines || []);
    await this._mine(this.G.cine.play(keys, o));
    if (!this.G.talk.fast && o.wait === false) return;
    await talk;
    this.G.talk.fast = false;
  }
  /** Put a crew member in the world. */
  npc(who, at, o) {
    const m = typeof at === 'string' ? this.L.marks.get(at) : at;
    if (!m) throw new Error(`Script: no mark "${at}"`);
    return this.G.spawnNPC(who, m, o);
  }
  /** Hand control to a minigame or vehicle: modes/*.js. Resolves with its result. */
  mode(name, o = {}) {
    return this.G.runMode(name, o);
  }
  flag(k, v) {
    return this.G.save.flag(k, v);
  }
  /** End a side job with a score card (see Game.jobDone). */
  jobDone(o) {
    this.G.jobDone(o);
    return this.later;
  }
  /** End the shift: pay slip, then on to `next`. */
  end(o = {}) {
    this.G.endShift({ level: this.L.id, ...o });
    return this.later;
  }
}
const centre = (b) => ({ x: (b[0] + b[3]) / 2, y: b[1], z: (b[2] + b[5]) / 2 });

/**
 * Something the player can press Use on. o: { pos|follow, label, hold, reach, cone, when, fn, once, keep, onHold, locked, onLocked }
 * locked (true or a function) refuses with a dull sound; off = true hides it.
 */
export function addUse(L, o) {
  L.uses ||= [];
  const u = { ...o };
  if (Array.isArray(u.pos)) u.pos = { x: u.pos[0], y: u.pos[1], z: u.pos[2] };
  if (o.once) {
    const f = u.fn;
    u.fn = (x) => {
      u.remove();
      f?.(x);
    };
  }
  u.remove = () => {
    const i = L.uses.indexOf(u);
    if (i >= 0) L.uses.splice(i, 1);
  };
  L.uses.push(u);
  return u;
}

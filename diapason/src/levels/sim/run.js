// ONE GO: from the rack in the changing room to the score card. Run keeps the doors, the board and the score; drill() is the order
// of things.
import T from '../../story/lines/sim.js';
import { teller } from '../../story/say.js';
import { layGun } from '../../actors/pickups.js';
import { FlapBoard } from '../../gfx/decks/front/flaps.js';
import { CUPBOARDS, HALL, ROOMS } from './map.js';
import { Questions, TIPS } from './waves.js';
import { Bulbs, LADDER } from './tally.js';
import { Floor } from './end.js';
import { Score, count } from './score.js';
import { breath } from './trolley.js';

const { x: X, z: Z } = HALL;
export const RACK = { x: 3.4, y: 1.0, z: 14.7, up: 0.42 };
const MEDALS = {
  5: { name: 'Bronze', pay: 3, say: 'medal_5', note: 'A small medal, on a ribbon' },
  10: { name: 'Silver', pay: 6, say: 'medal_10', note: 'A medium medal' },
  20: { name: 'Gold', pay: 15, say: 'medal_20', note: 'A medal. There is only the one' },
};
/** The gun you took last time. It is still on your shoulder when you go again. */
let last = null;

export async function drill(S, L) {
  const R = new Run(S, L);
  await R.arm();
  await R.ready();
  while (!R.over) {
    const w = R.questions.get(++R.n);
    await R.ask(w);
    if (!R.over) await R.fight(w);
    if (!R.over) await R.passed(w);
    if (!R.over && R.n % 3 === 0) await breath(S, L, R);
  }
  await R.finish();
}

export class Run {
  constructor(S, L) {
    this.S = S;
    this.L = L;
    this.G = L.G;
    Object.assign(this, { n: 0, done: 0, over: false, lives: 0, tea: 0, clappers: 0, gun: null, medal: null });
    this.doors = {};
    this.questions = new Questions((this.G.save.data.chapter || 0) >= 8);
    this.score = new Score(S, L);
    this.best = { waves: this.G.save.data.best.drill || 0, points: this.G.save.data.best.drillPoints || 0 };
    this.tell = { wave: teller(S, T.wave, 40, true), booth: teller(S, T.booth, 1, true), good: teller(S, T.good, 25, true), bad: teller(S, T.bad, 25, true), rebuild: teller(S, T.rebuild, 5, true), shop: teller(S, T.shop, 0, true) };
    this.board = L.simFrames?.board ? new FlapBoard(L, L.simFrames.board.faces, {}) : null;
    this.G.player.rescue = () => this.knocked();
    this.places = placesOf(L);
    this.bulbs = new Bulbs(L);
    // whoever fires at the voice is told about it
    L.addTarget({ pos: { x: X - 0.1, y: 6.75, z: 0 }, r: 1.15, hp: 1e9, surf: 'glass', onHit: () => this.tell.booth() });
    this.n = (S.args.from || 1) - 1;
    this.done = this.n;
    this.said = 0; // seconds until the board may change again
    this.slow = 0;
    L.run = this;
    L.add(this);
    this.show(['BEST EVER', ''], this._ladder());
  }
  dispose() {
    const { G, L } = this;
    G.player.rescue = null;
    G.speed = 1;
    this.score.dispose();
    this.board?.dispose();
    this.kit?.undo();
    if (L.run === this) L.run = null;
  }

  // ---- before ----------------------------------------------------------------------------------------------------------
  /** The carbine, and one other. */
  async arm() {
    const { S, G } = this;
    const W = G.weapons;
    W.restore(null);
    W.give('carbine');
    S.music('calm');
    this.lay = {};
    const kinds = ['shutter', 'bell', 'reed'];
    const put = (kind) => {
      const i = kinds.indexOf(kind);
      const label = `Take the ${W.def(kind).label.toLowerCase()}`;
      this.lay[kind] = layGun(G, kind, { x: RACK.x, y: RACK.y + i * RACK.up, z: RACK.z, yaw: 0, pitch: 0, roll: 0 }, { label, give: false, onTake: () => take(kind) }); // prettier-ignore
    };
    const take = (kind) => {
      const was = this.gun;
      if (was) W.take(was);
      this.gun = last = kind;
      W.give(kind);
      W.select(kind);
      if (was) put(was);
      S.door('in').unlock();
    };
    for (const k of kinds) if (k !== last) put(k);
    if (last) {
      // again: straight to the door, which knows you
      take(last);
      W.select('carbine');
      const P = G.player;
      P.pos.set(0, 0, Z + 1.5);
      P.vel.set(0, 0, 0);
      S.door('in').force(true);
      return;
    }
    void S.talk(T.in);
    S.objective('Choose a second gun', { x: RACK.x, y: RACK.y + RACK.up, z: RACK.z }, { kind: 'use', up: 0.9 });
    await S.until(() => this.gun);
    S.done();
  }
  async ready() {
    const { S, L } = this;
    const there = S.reach('plate', { text: 'Stand on the plate', note: 'When you are ready', r: 0.95 });
    S.nag(T.idle, 24);
    await there;
    for (const k in this.lay) this.lay[k].remove();
    S.door('in').force(null);
    S.door('in').lock();
    S.bark(...T.start[0]);
    this.G.audio?.play?.('clamp_release', { vol: 0.8 });
    await S.wait(1.2);
  }

  // ---- a wave ----------------------------------------------------------------------------------------------------------
  /** The room becomes the next question while the question is read out. */
  async ask(w) {
    const { S, L, G } = this;
    this.score.still = true;
    S.music('work');
    const said = T.ask[w.id];
    this.show([`QUESTION ${this.n}`, ''], [...wrap(said[1]), ['', ''], ...this._tally()].slice(0, 8));
    G.hud.place(`${this.n}. ${w.name}`);
    S.bark(...said);
    if (TIPS[w.id] && this.best.waves < this.n) S.hint(TIPS[w.id], 7);
    this.tidy(w.room);
    await L.blocks.become(w.room);
    await S.wait(0.5);
  }
  async fight(w) {
    const { S, G } = this;
    const { score } = this;
    this.group = `w${this.n}`;
    S.groups.delete(`w${this.n - 1}`);
    score.scratched = false;
    score.lost = 0;
    this.shots = G.save.data.stats.shots;
    this.hits = G.save.data.stats.hits;
    if (this.clappers) G.weapons.give('clapper', this.clappers);
    S.music(w.boss ? 'boss' : 'fight');
    this.began = S.time;
    this.last = false;
    if (w.boss) await this.enter(w);
    for (let i = 0; i < w.push.length && !this.over; i++) {
      this.send(w.push[i], w);
      if (i) this.tell.wave();
      const more = i < w.push.length - 1;
      this.last = !more;
      score.still = false;
      await S.clear(this.group, { text: w.name, note: `Question ${this.n}`, left: more ? (w.left ?? 2) : 0, sound: false });
    }
  }
  /** What it was worth. */
  async passed(w) {
    const { S, L, G, score, n } = this;
    const sec = S.time - this.began;
    score.still = true;
    this.done = n;
    const quick = Math.max(0, Math.round(w.par * 1.7 - sec)) * 10;
    const whole = score.scratched ? 0 : 200 + 20 * n;
    const { shots, hits } = G.save.data.stats;
    const aim = shots > this.shots ? Math.min(1, (hits - this.hits) / (shots - this.shots)) : 0;
    const neat = Math.round(aim * 30) * 10;
    if (whole) score.clean++;
    score.add((quick + whole + neat) * score.k);
    G.audio?.play?.('goal_done');
    this.bulbs.show(n);
    const m = MEDALS[n];
    const verdict = whole ? (quick > w.par * 3 ? 'Correct' : 'Correct, in the end') : score.lost > 60 ? 'Nearly everybody gets that one' : 'Correct, with a bruise'; // prettier-ignore
    G.hud.place(verdict);
    this.show([`ANSWER ${n}`, ''], [[verdict.toUpperCase().replace(',', ''), ''], ['', ''], [`${Math.round(sec)} SECONDS`, String(quick)], [`${Math.round(aim * 100)} IN A HUNDRED ARRIVED`, String(neat)], [whole ? 'NOT A SCRATCH' : 'SOME BRUISES', String(whole)], ['', ''], ...this._tally().slice(0, 2)]); // prettier-ignore
    if (this.tea) G.player.heal(this.tea);
    if (m) {
      this.medal = m;
      G.music?.sting?.('promote');
      G.audio?.play?.('applause', { vol: 0.6 }); // it is a recording, too
      G.hud.toast(m.note, { icon: 'medal' });
      const P = G.player.pos;
      G.fx.burst('confetti', { x: P.x, y: P.y + 2.4, z: P.z }, { r: 1.6 });
      await S.wait(0.8);
      await S.talk(T[m.say]);
    } else {
      G.hud.toast(`${count(quick + whole + neat)} for the answer`);
      if (score.lost > 60) this.tell.bad();
      else if (whole) this.tell.good();
      await S.wait(1.6);
    }
  }

  // ---- cupboards ---------------------------------------------------------------------------------------------------------
  /** Everybody out. */
  send(list, w) {
    const { S, L, G } = this;
    const P = G.player.pos;
    const by = CUPBOARDS.map((c) => {
      const [x, z, nx, nz] = { n: [c.at, -Z, 0, 1], w: [-X, c.at, 1, 0], e: [X, c.at, -1, 0] }[c.wall];
      return { c, x, z, nx, nz, d: Math.hypot(x - P.x, z - P.z), n: 0 };
    }).sort((a, b) => b.d - a.d);
    const out = [];
    let turn = 0;
    for (const [kind, n, o = {}] of list)
      for (let j = 0; j < n; j++) {
        const { door, drop, up, ...rest } = o;
        if (drop && kind === 'tick') {
          const at = this.lid();
          G.fx.burst('dust', { x: at.x, y: HALL.h - 0.5, z: at.z }, { r: 0.6 });
          out.push([kind, at, { ...rest, drop: HALL.h - 0.7 - at.y }]);
          continue;
        }
        const q = by[door ?? turn++ % 3];
        const k = q.n++;
        this.open(q.c.id);
        const side = [0, -0.85, 0.85, -0.4, 0.4][k % 5];
        const deep = 1.05 + 0.55 * (k % 2) + 0.35 * Math.floor(k / 5);
        const from = { x: q.x - q.nx * (deep + 0.35) + q.nz * side, y: 0, z: q.z - q.nz * (deep + 0.35) + q.nx * side };
        from.yaw = Math.atan2(-q.nx, -q.nz);
        out.push([kind, this.spot(q, up), { ...rest, from }]);
      }
    for (const e of S.spawn(this.group, out))
      if (w.hp > 1 && !e.heavier) {
        e.heavier = true;
        e.hp *= w.hp;
        e.maxHp *= w.hp;
      }
    L.G.audio?.at?.('door_heavy', { x: by[0].x, y: 1.2, z: by[0].z }, { vol: 0.8, range: 50, ref: 7 });
  }
  /** The two who do not fit into a cupboard. */
  async enter(w) {
    const { S, L, G } = this;
    const P = G.player.pos;
    const at = { x: 0, y: 0, z: P.z > 0 ? -6.5 : 6.5 };
    at.yaw = Math.atan2(at.x - P.x, at.z - P.z);
    const from = { x: at.x, y: 4, z: at.z };
    const helpers = ['c2', 'c5'];
    for (const id of helpers) {
      this.open(id);
      this.doors[id] = 1e9;
    }
    if (w.boss === 'rest') {
      S.power('hall', 0.02);
      G.audio?.play?.('power_down');
      for (let i = 0; i < 3; i++) {
        await S.wait(0.75);
        G.audio?.at?.('rest_step', from, { vol: 1, range: 60, ref: 10 });
      }
    } else
      for (let i = 0; i < 3; i++) {
        G.audio?.at?.('stomp', from, { vol: 1, range: 60, ref: 10, rate: 0.6 });
        G.player.shake(0.3);
        for (let j = 0; j < 3; j++) G.fx.burst('dust', { x: at.x + (Math.random() - 0.5) * 5, y: HALL.h - 0.3, z: at.z + (Math.random() - 0.5) * 5 }, { r: 1.4 }); // prettier-ignore
        await S.wait(0.6);
      }
    if (this.over) return;
    const o = { hold: 9, calls: true, helpers, ...(w.boss === 'grand' ? { drop: 6.5 } : { sealHp: 200 }) };
    S.spawn(this.group, [[w.boss, at, o]]);
    await S.wait(0.5);
    S.power('hall', 1);
    if (w.boss === 'rest') G.audio?.play?.('power_up');
    else {
      G.audio?.at?.('breach_slam', from, { vol: 1, range: 70, ref: 12 });
      G.player.shake(0.8);
    }
    L.G.combat.setHostile('verger', 'player');
  }
  /** Whatever is lying about and would be of use comes to you; the rest goes down with the room. */
  tidy(room) {
    const { pickups, player } = this.G;
    if (!pickups?.all) return;
    const P = player.pos;
    let i = 0;
    for (const p of [...pickups.all]) {
      if (p.o.still && !p.simOld) continue;
      if (pickups.room(p.kind)) {
        const a = i++ * 2.4;
        p.pos.set(P.x + Math.cos(a) * 0.9, P.y + 0.9, P.z + Math.sin(a) * 0.9);
        p.age = 1;
        p.landed = false;
      } else if (this.L.blocks.covers(room, p.pos.x, p.pos.z)) pickups._drop(p);
    }
  }
  /** Somewhere to run to, a few steps out of a cupboard, or up on the gallery. */
  spot(q, up) {
    const P = this.G.player.pos;
    const { floor, top } = this.places[this.L.blocks.now] || this.places.none;
    let best = null;
    let bs = 1e9;
    const list = up && top.length ? top : floor;
    for (let i = 0; i < 60; i++) {
      const n = list[Math.floor(Math.random() * list.length)];
      const own = up ? 0 : Math.hypot(n.x - q.x - q.nx * 4.5, n.z - q.z - q.nz * 4.5);
      const d = Math.hypot(n.x - P.x, n.z - P.z);
      const s = own + Math.max(0, 9 - d) * 2 + Math.random();
      if (s < bs) {
        bs = s;
        best = n;
      }
    }
    return { x: best.x, y: best.y, z: best.z, yaw: Math.atan2(best.x - P.x, best.z - P.z) };
  }
  /** A lid in the ceiling, neither on top of you nor at the other end of the hall. */
  lid() {
    const P = this.G.player.pos;
    const { lids } = this.places[this.L.blocks.now] || this.places.none;
    let best = lids[0];
    let bs = 1e9;
    for (const n of lids) {
      const d = Math.hypot(n.x - P.x, n.z - P.z);
      const s = Math.abs(d - 7) + Math.random() * 6 + (n.used > this.S.time - 2 ? 8 : 0);
      if (s < bs) {
        bs = s;
        best = n;
      }
    }
    best.used = this.S.time;
    return { x: best.x, y: best.y, z: best.z, yaw: Math.random() * 6 };
  }
  open(id) {
    this.S.door(id).force(true);
    this.doors[id] = this.S.time + 3;
  }

  // ---- every moment ------------------------------------------------------------------------------------------------------
  update(dt) {
    const { S, L, G } = this;
    this.board?.update(dt);
    if (dt <= 0) return;
    this.score.update(dt);
    if (this.slow > 0 && (this.slow -= dt) <= 0) G.speed = 1;
    // the last one of a question goes down slowly
    if (this.last && !this.over && S.alive(this.group) === 0) {
      this.last = false;
      this.slow = 0.16;
      G.speed = 0.3;
    }
    this._write(dt);
    for (const id in this.doors) {
      if (S.time < this.doors[id]) continue;
      const box = L.cells.get(id).box;
      let busy = false;
      for (const a of L.actors) if (!a.down && a.pos.x > box[0] - 1 && a.pos.x < box[3] + 1 && a.pos.z > box[2] - 1 && a.pos.z < box[5] + 1) busy = true; // prettier-ignore
      if (busy) continue;
      const d = S.door(id);
      d.force(false);
      d.lock();
      delete this.doors[id];
    }
    // the cupboards are theirs
    const P = G.player.pos;
    if (P.z < Z + 0.2) {
      if (Math.abs(P.x) > X - 0.3) P.x = Math.sign(P.x) * (X - 0.3);
      if (P.z < -Z + 0.3) P.z = -Z + 0.3;
    }
  }
  show(head, rows) {
    this.said = 2.5;
    this.board?.set({ head, rows }, this.S.time);
  }
  /** While there is fighting: how it stands, now and then. */
  _write(dt) {
    const { score } = this;
    while (this.next === undefined || (this.next >= 0 && score.points >= LADDER[this.next].points)) {
      if (this.next === undefined) this.next = LADDER.length - 1;
      else {
        // one toast for each of them, the first time anybody gets that far today
        this.G.hud.toast(LADDER[this.next--].say);
        this.G.audio?.play?.('tuned', { vol: 0.6 });
      }
    }
    if ((this.said -= dt) > 0 || score.still) return;
    const key = `${score.points}/${score.mult}`;
    if (key === this.wrote) return;
    this.wrote = key;
    const r = LADDER[this.next];
    this.show([count(score.points), score.run > 1 ? `X${score.mult}` : ''], [['', ''], ['QUESTION', String(this.n)], ['LONGEST RUN', String(score.longest)], ['', ''], r ? [`NEXT ${r.name}`, count(r.points)] : ['NOBODY IS LEFT', '']]); // prettier-ignore
    this.said = 1.2;
  }
  _ladder() {
    const { points } = this.best;
    const rows = LADDER.map((r) => ({ ...r }));
    if (points) rows.push({ name: 'YOU', points });
    return rows.sort((a, b) => b.points - a.points).map((r) => [r.name, count(r.points)]);
  }
  _tally() {
    const { score, best } = this;
    return [
      ['POINTS', count(score.points)],
      ['LONGEST RUN', String(score.longest)],
      ['BEST EVER', best.waves ? `${best.waves} . ${count(best.points)}` : 'NOBODY YET'],
    ];
  }

  // ---- the end -------------------------------------------------------------------------------------------------------------
  /** Instead of the game's own idea of what happens when your wind runs out. */
  knocked() {
    const { S, G } = this;
    const P = G.player;
    if (S.dead) return false;
    P.hp = 1;
    if (this.over) return true;
    if (this.lives > 0) {
      this.lives--;
      P.hp = P.maxHp * 0.6;
      P.shield = P.maxShield;
      G.hud.toast('You get up again. He always did', { icon: 'medal' });
      G.audio?.play?.('suit_down');
      G.weapons.ring?.(true);
      return true;
    }
    this.over = true;
    this.out = true;
    P.frozen = true;
    G.audio?.play?.('knockout');
    void this._lights();
    return true;
  }
  async _lights() {
    const { S, L } = this;
    this.G.audio?.play?.('power_down', { vol: 0.7 });
    await S.fade(1, 0.7);
    for (const e of [...(S.groups.get(this.group) || [])]) if (!e.dead) e.remove();
    L.blocks.set(null);
  }
  async finish() {
    const { S, G, score } = this;
    score.still = true;
    S.done();
    G.hud.timer(null);
    S.music('calm');
    const { best } = G.save.data;
    const record = this.done > this.best.waves || score.points > this.best.points;
    if (this.out) {
      // on your back, with the lamps above you
      await S.wait(0.7);
      S.power('hall', 0.55);
      const floor = new Floor(S, this.L);
      G.hud.show(false);
      void S.fade(0, 0.9);
      const said = S.talk(T.out).then(() => 1);
      let over = false;
      void said.then(() => (over = true));
      await S.until(() => floor.t > 0.6 && ((over && floor.t > 5.4) || G.input.hit('skip') || G.input.hit('use') || G.input.hit('fire') || G.input.hit('jump')));
      G.talk.skip?.();
      await S.fade(1, 0.35);
      this.L.remove(floor);
      floor.dispose();
      S.power('hall', 1);
    } else await S.fade(1, 0.6);
    if (record && this.done) S.bark(...T.best[0]);
    best.drillPoints = Math.max(this.best.points, score.points);
    const pay = Math.min(30, this.done) + (this.medal?.pay || 0);
    await S.jobDone({
      key: 'drill',
      title: 'The Simulator',
      score: this.done,
      unit: 'waves',
      pay,
      medal: this.medal?.name,
      lines: [
        ['Points', count(score.points)],
        ['Longest run', `${score.longest} in a row`],
        ['Knocked over', `${score.downs}, ${score.heads} by the head`],
        ['Shots that arrived', `${Math.round(score.accuracy * 100)} in a hundred`],
        ['Waves without a scratch', String(score.clean)],
      ],
    });
  }
}

/** A sentence for a board of eight rows of twenty-seven. */
function wrap(text) {
  const out = [['']];
  for (const w of text.toUpperCase().replace(/[^A-Z0-9. ]/g, (c) => (c === '?' ? '.' : c === ',' ? '' : ' ')).split(/\s+/)) {
    const row = out[out.length - 1];
    if ((row[0] + ' ' + w).trim().length > 27) out.push([w]);
    else row[0] = (row[0] + ' ' + w).trim();
  }
  return out.slice(0, 4).map((r) => [r[0], '']);
}

/** Where people can stand in each of the rooms: on the floor, upstairs, and under a lid in the ceiling. Worked out once. */
export function placesOf(L) {
  if (L.sim.places) return L.sim.places;
  const out = (L.sim.places = {});
  const spots = Object.values(ROOMS).flatMap((r) => r.blocks.filter(([k]) => k === 'bag' || k === 'slab')).map(([, x, z]) => ({ x, z })); // prettier-ignore
  for (const [id, nav] of Object.entries(L.sim.navs)) {
    const parts = {};
    for (const n of nav.nodes) parts[n.c] = (parts[n.c] || 0) + 1;
    const main = Number(Object.keys(parts).sort((a, b) => parts[b] - parts[a])[0]);
    const all = nav.nodes.filter((n) => n.c === main && Math.abs(n.x) < X - 0.8 && Math.abs(n.z) < Z - 0.8);
    const floor = all.filter((n) => n.y < 0.5);
    const top = all.filter((n) => n.y > 2.4);
    const open = (n) => !all.some((m) => m.y > n.y + 0.5 && Math.abs(m.x - n.x) < 0.6 && Math.abs(m.z - n.z) < 0.6);
    const lids = [];
    for (const s of spots) {
      const n = all.find((m) => Math.abs(m.x - s.x) < 0.4 && Math.abs(m.z - s.z) < 0.4 && open(m));
      if (n && !lids.includes(n)) lids.push(n);
    }
    out[id] = { floor, top, lids };
  }
  return out;
}

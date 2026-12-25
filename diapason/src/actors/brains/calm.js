// The quiet life: rounds, naps and gossip, and what somebody on duty does about a noise.
// Every function here is a behaviour for job.js, written in the order it happens.
import { until, rnd, chance } from './job.js';
import { PRIO } from './voice.js';

const EAVESDROP = 15; // metres within which it is worth having a conversation

/** What it does when it knows of no trouble. */
export function* routine(e) {
  e.watch = e.aiming = false;
  e.crouch = 0;
  e.gazeTo = 0;
  if (e.asleep) yield* sleep(e);
  if (e.task) yield* errand(e);
  else if (e.o.chat) yield* gossip(e);
  else if (e.route) yield* rounds(e);
  else if (e.o.beside) yield* beside(e);
  else yield* standing(e);
}

/** Sent to see to something: the kettle, the lamps. See Enemy.send. */
function* errand(e) {
  const t = e.task;
  if (t.line) e.mind.voice.line(e, t.line);
  yield* e.go(t.to, { near: 0.5, sec: 30, run: !!t.run });
  if (t.to.yaw !== undefined) e.face(t.to.yaw);
  if (t.clip) e.pose(t.clip, { loop: true });
  t.there?.();
  yield t.wait ?? 2;
  if (t.clip) e.pose('idle');
  if (e.task === t) e.task = null;
  t.done?.();
}

// ---- on duty ------------------------------------------------------------------------------------
function* rounds(e) {
  const r = e.route;
  e.leg ??= nearest(e, r);
  e.step ??= 1;
  for (;;) {
    const p = r[e.leg];
    e.scan = true;
    const ok = yield* e.go(p, { near: 0.4, sec: 60 });
    e.scan = false;
    if (r.length === 1 || p.wait !== undefined || chance(0.75)) {
      if (p.yaw) e.face(p.yaw);
      if (p.clip) e.pose(p.clip, { loop: true });
      yield* lookAbout(e, p.wait ?? rnd(1.6, 3.4));
      if (p.clip) e.pose('idle');
    }
    if (r.length > 1) {
      if (e.o.patrolBack && (e.leg + e.step < 0 || e.leg + e.step >= r.length)) e.step = -e.step;
      e.leg = (e.leg + e.step + r.length) % r.length;
    }
    if (!ok) yield 1;
  }
}
/** Goes where a colleague goes, a step behind and on whichever side there is room. */
function* beside(e) {
  const a = e.o.beside;
  const p = { x: 0, y: 0, z: 0 };
  for (;;) {
    if (a.down || a.dead || a.state !== 'unaware') {
      yield* lookAbout(e, 2.4);
      yield 0.6;
      continue;
    }
    const s = Math.sin(a.yaw);
    const c = Math.cos(a.yaw);
    for (const k of [1, -1]) {
      Object.assign(p, { x: a.pos.x + s * 0.55 + c * 0.95 * k, y: a.pos.y, z: a.pos.z + c * 0.55 - s * 0.95 * k });
      if (e.L.phys.sees(a.pos.x, a.pos.y + 1, a.pos.z, a.pos.x + (p.x - a.pos.x) * 1.45, a.pos.y + 1, a.pos.z + (p.z - a.pos.z) * 1.45)) break;
    }
    if (e.distTo(p) > 0.6) yield* e.go(p, { near: 0.3, sec: 0.9 });
    else {
      if (a.speed < 0.2) e.face(a.yaw);
      yield 0.25;
    }
  }
}
function nearest(e, r) {
  let b = 0;
  for (let i = 1; i < r.length; i++) if (e.distTo(r[i]) < e.distTo(r[b])) b = i;
  // already standing on it: carry on to the next one
  return e.distTo(r[b]) < 1 ? (b + 1) % r.length : b;
}
function* standing(e) {
  if (e.distTo(e.post) > 0.8) yield* e.go(e.post, { near: 0.35, sec: 60 });
  e.face(e.post.yaw);
  if (e.o.clip) e.pose(e.o.clip, { loop: true });
  for (;;) {
    yield rnd(1.5, 4);
    if (!e.o.clip) yield* lookAbout(e, rnd(1.5, 3));
  }
}
/** Look one way, then the other. Guards turn their heads before they turn round, and so give you a moment. */
export function* lookAbout(e, sec) {
  const side = chance(0.5) ? 1 : -1;
  const wide = rnd(0.55, 1);
  e.gazeTo = side * wide;
  yield sec * 0.4;
  e.gazeTo = -side * wide * rnd(0.6, 1);
  yield sec * 0.45;
  e.gazeTo = 0;
  yield sec * 0.15;
}

// ---- off duty, in spirit ---------------------------------------------------------------------------
function* sleep(e) {
  e.stir = 0;
  e.pose(typeof e.o.asleep === 'string' ? e.o.asleep : 'sleep', { loop: true });
  for (;;) {
    yield rnd(3.2, 4.2);
    e.stir = Math.max(0, e.stir - 0.22);
    e.sound('snore', { range: 13, vol: 0.55, rate: 0.9 + (e.id % 5) * 0.05 });
  }
}
/** Something woke it, or somebody. */
export function* wake(e) {
  e.pose('getup');
  e.sound('wake', { range: 18 });
  yield 0.9;
  e.asleep = false;
  e.mind.voice.say(e, 'wake', PRIO.news);
  e.aware = Math.max(e.aware, 0.45);
  e.become(e.mind.alarmed ? 'searching' : 'curious');
}

/** Two or more with the same `chat` stand about and talk. The one who arrived first keeps the conversation going. */
function* gossip(e) {
  if (e.distTo(e.post) > 0.8) yield* e.go(e.post, { near: 0.35, sec: 60 });
  if (e.o.clip) e.pose(e.o.clip, { loop: true });
  for (;;) {
    const mates = e.mind.men.filter((o) => o !== e && o.o.chat === e.o.chat && o.state === 'unaware');
    if (!mates.length) {
      e.face(e.post.yaw);
      yield* lookAbout(e, 3);
      yield rnd(1, 3);
      continue;
    }
    e.face(mates[0].pos);
    if (mates.every((o) => o.id > e.id)) yield* converse(e, mates);
    else {
      yield rnd(1.5, 4);
      if (!e.talking && !e.o.clip && chance(0.4)) e.pose(chance(0.6) ? 'nod' : 'shrug');
    }
  }
}
function* converse(e, mates) {
  const M = e.mind;
  const G = e.G;
  const all = [e, ...mates];
  let lines = e.o.lines || M.voice.linesFor(e, 'chat') || [];
  if (Array.isArray(lines[0]?.[0])) lines = lines[(e.topic = (e.topic ?? -1) + 1) % lines.length]; // several conversations, in turn
  const near = () => G.player.active && e.distTo(G.player.pos) < EAVESDROP;
  yield rnd(0.5, 2);
  let i = 0;
  for (const l of lines) {
    const [k, text] = Array.isArray(l) ? l : [i, l];
    const who = all[(typeof k === 'number' ? k : i) % all.length];
    i++;
    yield until(() => near() && !G.talk?.now, 1e9);
    if (who.state !== 'unaware') return;
    M.voice.line(who, text);
    if (!who.o.clip) who.pose('talk');
    yield 0.2;
    yield until(() => !G.talk?.now, 9);
    yield rnd(0.25, 0.7);
  }
  yield rnd(18, 40);
}

// ---- something is not right ----------------------------------------------------------------------------
/** Stop, stare, then go and see. */
export function* curious(e) {
  e.gazeTo = 0;
  e.watch = e.aiming = false;
  e.crouch = 0;
  if (e.lead) e.face(e.lead);
  e.sound('notice', { range: 18, vol: 0.6 });
  e.pose('look');
  e.mind.voice.say(e, 'hear', PRIO.news);
  yield rnd(1, 1.7);
  for (let i = 0; i < 3 && e.lead; i++) {
    const n = e.leads;
    e.face(e.lead);
    yield* e.go({ ...e.lead }, { near: 1.1, sec: 24, until: () => e.leads > n + 1 });
    yield* lookAbout(e, rnd(2.4, 3.6));
    if (e.leads === n) break; // nothing new
  }
  yield until(() => e.aware < 0.4, 4);
  e.mind.voice.say(e, 'calm', PRIO.chatter);
  e.lead = null;
  e.become('unaware');
}

/** It knows somebody is about. Try the places a person would hide. */
export function* search(e) {
  const M = e.mind;
  const b = e.belief;
  e.watch = e.aiming = false;
  e.crouch = 0;
  const c = b?.known && M.time - Math.max(b.seen, b.heard) < 40 ? { x: b.pos.x, y: b.pos.y, z: b.pos.z } : { ...(e.lead || e.pos) };
  M.voice.say(e, 'look', PRIO.news);
  yield rnd(0.2, 0.7);
  const n = e.leads;
  const fresh = () => e.leads > n + 1;
  yield* e.go(c, { run: true, near: 1.6, sec: 14, until: fresh });
  yield* lookAbout(e, 1.4);
  const end = M.time + (e.wary ? rnd(22, 30) : rnd(5, 9));
  while (M.time < end && !fresh()) {
    const p = M.cover.nook(e, c, 11);
    if (!p) {
      yield* lookAbout(e, 2);
      continue;
    }
    try {
      yield* e.go(p, { near: 0.7, sec: 9, run: chance(0.4), until: fresh });
      yield* lookAbout(e, rnd(0.9, 1.8));
    } finally {
      if (p.by === e) p.by = null;
    }
  }
  if (fresh()) return; // start again round the new place
  if (e.wary) {
    M.voice.say(e, 'calm', PRIO.news);
    e.lead = null;
    e.become('unaware');
  } else hunch(e);
}
/** People sent to find you do find you: every so often they have a fair idea where you went. */
export function hunch(e) {
  const f = e.foe;
  if (!f || f.dead || f.down) return e.become('unaware');
  e.belief.told(f.pos, e.mind.time, 4);
  e.become('fighting');
  e.fresh = false;
}

// ---- finding a colleague asleep on the floor -----------------------------------------------------------------
export function* found(e, a) {
  const M = e.mind;
  e.aware = Math.max(e.aware, 0.7);
  e.stop();
  e.face(a.pos);
  e.pose('alert');
  yield 0.5;
  M.voice.say(e, 'found', PRIO.order);
  yield* e.go(a.pos, { run: true, near: 1.1, sec: 12 });
  e.face(a.pos);
  e.crouch = 1;
  e.pose('kneel');
  yield 1.7;
  e.crouch = 0;
  e._follow(a.pos, 6);
  yield* alarm(e);
  M.stirUp(e, 26);
  e.become('searching');
}

/** Run for the nearest call point and pull it. True if the alarm went up. */
export function* alarm(e) {
  const M = e.mind;
  const p = M.callPoint(e);
  if (!p || M.alarmed || M.alarmBy) return false;
  M.alarmBy = e;
  try {
    M.voice.say(e, 'alarm', PRIO.warning);
    M.note?.('runner', e);
    if (!(yield* e.go(p, { run: true, near: 0.8, sec: 30 }))) return false;
    if (p.yaw !== undefined) e.face(p.yaw);
    e.pose('crank');
    e.sound('lever', { range: 30 });
    yield 1.2;
    M.raiseAlarm(e, p);
    return true;
  } finally {
    if (M.alarmBy === e) M.alarmBy = null;
  }
}

/** The player is down. Nobody gloats; they stand easy. */
export function* relax(e) {
  e.watch = e.aiming = false;
  yield rnd(0.5, 1.3);
  e.crouch = 0;
  e.stop();
  for (;;) {
    yield* lookAbout(e, rnd(2, 4));
    yield rnd(1, 3);
  }
}

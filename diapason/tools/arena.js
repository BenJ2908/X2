// THE DRILL HALL. A place to fight in, for whoever looks after the enemies. Never part of the shipped game.
//
//   node tools/play.mjs --mod ../../tools/arena.js --sec 300 [--mortal] --eval "window.ARENA={mix:'hush*5,muffler',runs:6}"
//   node tools/shot.mjs --mod ../tools/arena.js --out /tmp/x --cam top:0,34,0,0,-1.57
//
// ARENA = {
//   mix     'hush*5,muffler,stopper@g1'   kind, how many, and a mark to stand on (otherwise they come in by the doors)
//   runs    how many fights, one after another     diff 0|1|2     seed  number: the same seed gives the same dice
//   limit   seconds before a fight is called off   waves  metres apart in time: seconds between halves of the mix
//   scene   'fight' (default) | 'war' vergers against the Quiet, you watch | 'guards' stealth | 'idle' nothing happens
//   opts    options for every enemy                at     mark or [x, y, z, yaw] for you to start from
//   say     true: print what the squad decides as it happens       acts   true: print how they spend their time
//   pilot   'person': the test pilot only knows what is on screen or has shot at it, needs a moment to react, side-steps, and
//           takes cover when it is hurt. Without it the pilot stands in the open and always knows where the nearest one is
// }
// After each fight it prints one [arena] line, and at the end the averages.
// In the page: arena.spawn(kind, mark, opts), arena.clear(), arena.map(true) lays a plan of the hall over the picture.
import { Plan, crate, drum, railing, stairs, globe, sign, floorSign, valve } from '../src/gfx/kit.js';
import { makeRng } from '../src/core/util.js';
import { Enemy } from '../src/actors/brains/enemy.js';
import { Mind } from '../src/actors/brains/mind.js';
import { KINDS } from '../src/actors/enemies.js';

const UP = 3.2;
const cfg = () => ({ mix: 'hush*3', runs: 1, diff: 1, seed: 1, limit: 90, scene: 'fight', opts: {}, ...window.ARENA });
const results = [];
const trails = new Map(); // actor -> where it has been, for the plan
let runs = 0;

// ---- the hall --------------------------------------------------------------------------------------
function build(b, L) {
  const p = new Plan(b, L);
  p.room('hall', { x: [-16, 16], z: [-20, 20], h: 8, style: 'service', ceil: 'none', reverb: 'vast', dress: dressHall });
  p.room('south', { x: [-5, 5], z: [20.35, 29], h: 3.2, style: 'service' });
  p.room('east', { x: [16.35, 24], z: [3, 13], h: 3.2, style: 'service' });
  p.room('north', { x: [-7, 7], z: [-29, -20.35], y: UP, h: 3.2, style: 'service' });
  p.link('hall', 'south', { at: 0, w: 3, h: 2.8 });
  p.link('hall', 'east', { at: 8, w: 2.6, h: 2.6 });
  p.link('hall', 'north', { at: 0, w: 2.6, h: 2.6 });
  p.build();
  const at = {
    start: [0, 0, 16, 0],
    south: [0, 0, 26, 0],
    east: [21, 0, 8, Math.PI / 2],
    north: [0, UP, -26, Math.PI],
    n1: [-9, 0, -11, Math.PI],
    n2: [0, 0, -12, Math.PI],
    n3: [8, 0, -12.5, Math.PI],
    n4: [4, 0, -6, Math.PI],
    e1: [13, 0, 0, Math.PI / 2],
    g1: [-6, UP, -17.6, Math.PI],
    g2: [6, UP, -17.6, Math.PI],
    w1: [-14, UP, -6, -Math.PI / 2],
    p1: [-9, 0, 12, 0],
    p2: [-9, 0, -11, -Math.PI / 2],
    p3: [10, 0, -8, Math.PI],
    p4: [11, 0, 12, Math.PI / 2],
    call1: [15.2, 0, -8, -Math.PI / 2],
    corner: [-13.5, 0, 17.5, 0],
  };
  for (const k in at) L.mark(k, ...at[k]);
}

function dressHall(b) {
  // the gallery: round the north side and down the west one, with a stair at each end
  const deck = (x, z, w, d) => {
    b.box('tread', { at: [x, UP - 0.22, z], size: [w, 0.22, d], solid: true, tint: 'slate', seg: 1.4 });
    b.box('enamel', { at: [x, UP - 0.34, z], size: [w - 0.1, 0.12, d - 0.1], tint: 'oxide' });
  };
  deck(0, -17.75, 32, 4.5);
  deck(-14, -5.75, 4, 19.5);
  stairs(b, { at: [11, 0, -10.46], w: 2.4, rise: UP, run: 5.04 });
  stairs(b, { at: [-14, 0, 9.04], w: 2.4, rise: UP, run: 5.04 });
  railing(
    b,
    [
      [-12, 4],
      [-12, -15.5],
      [9.7, -15.5],
    ],
    UP,
  );
  railing(
    b,
    [
      [12.3, -15.5],
      [16, -15.5],
    ],
    UP,
  );
  railing(
    b,
    [
      [-16, 4],
      [-15.3, 4],
    ],
    UP,
  );
  for (const [x, z] of [
    [-12.2, -3],
    [-12.2, 3.6],
    [-12.2, -10],
    [-6, -15.7],
    [0, -15.7],
    [6, -15.7],
  ])
    b.cyl('enamel', { at: [x, 0, z], r: 0.16, h: UP - 0.3, tint: 'oxide', solid: true });
  // breast-high plates to kneel behind up there
  for (const x of [-7, -1.5, 5]) b.box('enamel', { at: [x, UP, -15.85], size: [2.4, 1.05, 0.12], tint: 'bottle', solid: true });
  for (const z of [-9, -2]) b.box('enamel', { at: [-12.35, UP, z], size: [0.12, 1.05, 2.4], tint: 'bottle', solid: true });

  // the thing in the middle: a wind drum the vergers use for a target
  b.cyl('iron', { at: [0, 0, -1], r: 2, h: 0.35, tint: 'ink', solid: true, seg: 28 });
  b.cyl('enamel', { at: [0, 0.35, -1], r: 1.65, h: 2.5, tint: 'oxblood', solid: true, seg: 28 });
  for (const y of [0.7, 1.6, 2.5]) b.torus('brass', { at: [0, y, -1], r: 1.68, tube: 0.05, seg: 28 });
  valve(b, { at: [0, 1.5, 0.68], r: 0.3 });
  for (const [x, z] of [
    [-7, 5],
    [7, 5],
    [-6.5, -8],
    [6.5, -8],
  ]) {
    b.box('panel', { at: [x, 0, z], size: [0.95, 8, 0.95], tint: 'cream', solid: true });
    b.box('brass', { at: [x, 0, z], size: [1.05, 0.25, 1.05] });
  }
  const wall = (x, z, w, d) => {
    b.box('panel', { at: [x, 0, z], size: [w, 1.05, d], tint: 'celadon', solid: true });
    b.box('walnut', { at: [x, 1.05, z], size: [w + 0.08, 0.06, d + 0.08] });
  };
  wall(-3.5, 9, 3.4, 0.5);
  wall(4.5, 10.5, 3.4, 0.5);
  wall(10.5, 2.5, 0.5, 3.4);
  wall(-3.6, -12, 3.2, 0.5);
  wall(2.6, -10.5, 3.2, 0.5);
  for (const [x, z, s, ry, y] of [
    [-9.6, 0.5, 1.1, 0.1, 0],
    [-9.4, 1.7, 1, -0.2, 0],
    [-9.5, 0.6, 0.8, 0.4, 0.99],
    [5, -2.2, 1.1, 0.3, 0],
    [13.8, -3.4, 1.2, 0, 0],
    [13.7, -4.7, 1.1, 0.12, 0],
    [-3.4, -5.6, 1.2, 0.05, 0],
    [9.2, -6.2, 1, 0.5, 0],
    [14.6, 15.2, 1.2, 0.2, 0],
    [-10.4, 9.6, 1.1, 0.2, 0],
    [8.8, 14.6, 1.1, 0.9, 0],
  ])
    crate(b, { at: [x, y, z], size: [s, s * 0.9, s], ry, label: y ? null : 'FELT' });
  for (const [x, z, t] of [
    [4.2, 3.6, 'oxide'],
    [4.8, 3.9, 'celadon'],
    [-6.4, -2.2, 'mustard'],
    [-13.6, 13, 'oxide'],
    [1.6, 14.2, 'celadon'],
  ])
    drum(b, { at: [x, 0, z], tint: t });
  sign(b, 'DRILL HALL', { at: [0, 5.4, 19.98], ry: Math.PI, h: 0.7 });
  floorSign(b, 'STAND HERE', { at: [0, 0, 15], h: 0.5, w: 2.4 });
  for (const [x, z] of [
    [-9, 12],
    [9, 12],
    [-9, -3],
    [9, -3],
    [0, 5],
    [0, -9],
    [-9, -16],
    [9, -16],
    [-14.6, 0],
    [0, 17.5],
  ]) {
    globe(b, { at: [x, 6.6, z], r: 0.24, stem: 0.9 });
    b.light({ at: [x, 6.1, z], color: 0xffe2b8, power: 60, r: 0.24 });
  }
}

// ---- who comes in ---------------------------------------------------------------------------------------
/** 'hush*5,muffler@n2' -> [[kind, mark or null], …] */
function parse(mix) {
  const out = [];
  for (const w of mix.split(',')) {
    const [, kind, n, mark] = w.trim().match(/^(\w+)(?:\*(\d+))?(?:@(\w+))?$/) || [];
    if (!KINDS[kind]) throw new Error(`arena: what is "${w}"?`);
    for (let i = 0; i < +(n || 1); i++) out.push([kind, mark || null]);
  }
  return out;
}
const POSTS = ['n1', 'n3', 'e1', 'g1', 'n2', 'g2', 'n4', 'w1'];
/** Some are here already; the others come through a door. */
const DOORS = { n3: 'east', e1: 'east', g1: 'north', g2: 'north', w1: 'north' };

function bringIn(S, L, group, list, opts) {
  return list.map(([kind, mark], i) => {
    const name = mark || POSTS[i % POSTS.length];
    const m = L.marks.get(name);
    const o = { group, ...opts };
    // a second one at the same post stands beside the first
    const k = Math.floor(i / POSTS.length) + (mark ? list.slice(0, i).filter((x) => x[1] === mark).length : 0);
    const at = { ...m, x: m.x + (k % 2 ? 1.3 : 0) + (k > 1 ? 0.6 : 0), z: m.z + (k > 1 ? 1.4 : 0) };
    if (!mark && !KINDS[kind].boss) o.from ??= DOORS[name];
    return S.spawn(group, [[kind, at, o]]);
  });
}

// ---- keeping score ------------------------------------------------------------------------------------------
class Tally {
  constructor(G, L) {
    this.G = G;
    this.t0 = G.time;
    this.n = { taken: 0, hits: 0, shots: 0, true: 0, think: 0, frames: 0, worst: 0, open: 0, openMax: 0, fighting: 0, seen: 0, crowd: 0 };
    this.notes = {};
    this.acts = {};
    this.ends = {}; // what they were doing when they were put down
    this.off = G.events.on('down', ({ actor }) => actor.kind && (this.ends[actor.act] = (this.ends[actor.act] || 0) + 1));
    this.idle = new Map();
    this.L = L;
    const P = G.player;
    this.hurt = P.hurt;
    P.hurt = (hit) => {
      if (P.active && !P.dead && hit.kind !== 'fall') {
        this.n.taken += hit.dmg * [0.55, 0.85, 1.25][G.save.data.difficulty];
        this.n.hits++;
        this.by = this.by || {};
        const k = hit.by?.kind || hit.kind || '?';
        this.by[k] = (this.by[k] || 0) + hit.dmg;
      }
      return this.hurt.call(P, hit);
    };
  }
  note(what, e, x) {
    this.notes[what] = (this.notes[what] || 0) + 1;
    if (what === 'shot') {
      window.bot?.heard?.set(e, this.G.time);
      this.n.shots++;
      if (x) this.n.true++;
    }
    if (cfg().say && !['shot', 'cover', 'warned'].includes(what))
      console.log(`[squad] ${(this.G.time - this.t0).toFixed(1)} ${e?.kind} ${e?.id} ${what}${what === 'stuck' ? where(e, x) : ''}`);
  }
  frame(dt) {
    const { n } = this;
    const M = this.L.mind;
    if (!M) return;
    this._trails(dt);
    M.note ||= (w, e, x) => this.note(w, e, x);
    n.frames++;
    const P = this.G.player;
    n.low = Math.min(n.low ?? 999, P.hp + (P.shield || 0));
    n.think += clock.sum;
    n.worst = Math.max(n.worst, clock.sum);
    n.crowd = Math.max(n.crowd, M.men.length);
    clock.sum = 0;
    const eye = this.G.player.eye;
    for (const e of M.men) {
      if (e.state !== 'fighting' || !e.foe?.isPlayer) continue;
      n.fighting += dt;
      this.acts[e.kind + ' ' + e.act] = (this.acts[e.kind + ' ' + e.act] || 0) + dt;
      if (this.L.phys.sees(eye.x, eye.y, eye.z, e.pos.x, e.pos.y + e.height * 0.7, e.pos.z)) n.seen += dt;
      const lazy = e.speed < 0.25 && e.see && e.clear && !e.aiming && !e.crouch && !e.stunned && !e.token && !e.spec.boss;
      const v = lazy ? (this.idle.get(e) || 0) + dt : 0;
      this.idle.set(e, v);
      if (lazy && v > 1) {
        n.open += dt;
        n.openMax = Math.max(n.openMax, v);
      }
    }
  }
  _trails(dt) {
    if ((this.trailIn = (this.trailIn || 0) - dt) > 0) return;
    this.trailIn = 0.2;
    for (const e of [this.G.player, ...this.L.mind.men]) {
      if (!trails.has(e)) trails.set(e, []);
      const l = trails.get(e);
      l.push(e.pos.x, e.pos.z);
      if (l.length > 60) l.splice(0, 2);
    }
  }
  done(won) {
    const { G, n } = this;
    G.player.hurt = this.hurt;
    this.off();
    const sec = G.time - this.t0;
    const r = {
      won,
      sec: +sec.toFixed(1),
      low: Math.round(n.low),
      dpm: Math.round((n.taken / sec) * 60),
      shots: n.shots,
      rate: +(n.hits / Math.max(1, n.shots)).toFixed(2),
      aimed: +(n.true / Math.max(1, n.shots)).toFixed(2),
      open: +((n.open / Math.max(1, n.fighting)) * 100).toFixed(1),
      openMax: +n.openMax.toFixed(1),
      seen: +(n.seen / Math.max(1, n.fighting)).toFixed(2),
      think: +(n.think / Math.max(1, n.frames)).toFixed(3),
      worst: +n.worst.toFixed(1),
      men: n.crowd,
      stuck: this.notes.stuck || 0,
      by: this.by,
    };
    for (const k of ['shot', 'fighting', 'cover', 'warned']) delete this.notes[k];
    r.notes = this.notes;
    results.push(r);
    console.log(`[arena] ${JSON.stringify(r)}`);
    if (cfg().acts)
      console.log(
        `[acts] ${Object.entries(this.acts)
          .map(([k, v]) => `${k} ${v.toFixed(1)}`)
          .join(', ')} | put down while ${JSON.stringify(this.ends)}`,
      );
    return r;
  }
}
const where = (e, p) =>
  ` at ${e.pos.x.toFixed(1)},${e.pos.y.toFixed(1)},${e.pos.z.toFixed(1)} for ${p ? [p.x, p.y, p.z].map((v) => v.toFixed(1)) : '?'} doing ${e.job.name} ${e.errand?.type || ''}`;
/** Milliseconds spent thinking this frame. */
const clock = { sum: 0 };
function meter(proto, name) {
  if (proto[name].metered) return;
  const f = proto[name];
  proto[name] = function (...a) {
    const t = performance.now();
    const r = f.apply(this, a);
    clock.sum += performance.now() - t;
    return r;
  };
  proto[name].metered = true;
}

function report(c) {
  const k = results.length || 1;
  const avg = (f) => +(results.reduce((s, r) => s + (f(r) || 0), 0) / k).toFixed(2);
  console.log(
    `[arena] ${c.mix} diff ${c.diff}: won ${results.filter((r) => r.won).length}/${results.length}, ` +
      `clear ${avg((r) => r.sec)} s, taken ${avg((r) => r.dpm)}/min (lowest ${avg((r) => r.low)} of 150), shots ${avg((r) => r.shots)}, aimed ${avg((r) => r.aimed)}, hit rate ${avg((r) => r.rate)}, ` +
      `in sight ${avg((r) => r.seen)}, open ${avg((r) => r.open)}% (max ${Math.max(...results.map((r) => r.openMax))} s), stuck ${avg((r) => r.stuck)}, ` +
      `${[...new Set(results.flatMap((r) => Object.keys(r.notes)))]
        .filter((n) => n !== 'stuck')
        .map((n) => `${n} ${avg((r) => r.notes[n])}`)
        .join(' ')}, ` +
      `think ${avg((r) => r.think)} ms (worst ${Math.max(...results.map((r) => r.worst))})`,
  );
}

// ---- the plan -----------------------------------------------------------------------------------------------
const INK = {
  hush: '#8fa0ff',
  muffler: '#5f6fe0',
  stopper: '#49e0c4',
  tick: '#e8a0ff',
  damper: '#6fb8ff',
  verger: '#ff7a55',
  officer: '#ffc04d',
  timpanist: '#ff4d4d',
  metronome: '#ffd9a0',
};
/** Draw everybody, seen from above with north to the left, into a box of a 2D canvas. */
function drawPlan(g, x0, y0, w, h) {
  const { G, L } = window.arena;
  const k = Math.min(w / 60, h / 42);
  const X = (p) => x0 + w / 2 + p.z * k;
  const Y = (p) => y0 + h / 2 - (p.x - 4) * k;
  g.save();
  g.beginPath();
  g.rect(x0, y0, w, h);
  g.clip();
  g.fillStyle = '#14120f';
  g.fillRect(x0, y0, w, h);
  for (const c of L.phys.all) {
    const [ax, ay, az, bx, by, bz] = c.b;
    const deck = Math.abs(by - UP) < 0.1 && by - ay < 0.3 && ay < UP;
    const low = by > 0.4 && ay < 1.6;
    const high = by > UP + 0.4 && ay < UP + 1.2 && ay > UP - 0.1;
    if (!(c.mask & 1) || !(deck || low || high)) continue;
    g.fillStyle = deck ? '#26221d' : high ? '#6a5836' : by > 1.7 ? '#5c5346' : '#3c3830';
    g.fillRect(X({ z: az }), Y({ x: bx }), (bz - az) * k, (bx - ax) * k);
  }
  const line = (pts, color, dash) => {
    g.strokeStyle = color;
    g.setLineDash(dash || []);
    g.beginPath();
    pts.forEach((p, i) => (i ? g.lineTo(X(p), Y(p)) : g.moveTo(X(p), Y(p))));
    g.stroke();
  };
  const dot = (p, r, color) => {
    g.fillStyle = color;
    g.beginPath();
    g.arc(X(p), Y(p), r * k, 0, 7);
    g.fill();
  };
  const P = G.player;
  g.lineWidth = 1;
  for (const s of G.combat.shots) line([s.from, s.pos], s.team === 'verger' ? '#ff5522' : '#33ffd0');
  g.font = `${Math.round(k * 0.95)}px sans-serif`;
  const man = (e, color, text) => {
    const l = trails.get(e) || [];
    g.globalAlpha = 0.45;
    if (l.length > 2)
      line(
        l.reduce((q, v, i) => (i % 2 ? (q[q.length - 1].z = v) : q.push({ x: v }), q), []),
        color,
      );
    g.globalAlpha = 1;
    line([e.pos, { x: e.pos.x - Math.sin(e.yaw) * 1.4, z: e.pos.z - Math.cos(e.yaw) * 1.4 }], color);
    dot(e.pos, e.crouch > 0.5 || e.crouched ? 0.32 : 0.5, color);
    g.fillStyle = color;
    g.fillText(text, X(e.pos) + k * 0.6, Y(e.pos) - k * 0.4);
  };
  for (const e of L.mind?.men || []) {
    const color = INK[e.kind] || '#fff';
    if (e.path) line([e.pos, ...e.path.slice(e.pathI)], '#777', [2, 3]);
    if (e.nest) line([e.pos, e.nest], color, [1, 3]);
    if (e.aiming && e.belief) line([e.pos, e.belief.pos], '#ffffff66');
    man(
      e,
      color,
      `${e.id % 100}${e.token ? '*' : ''}${e.pos.y > 1.5 ? '^' : ''} ${e.errand?.type || ''} ${e.act}${e.clear ? '' : e.see ? ' ~' : ' ?'}`,
    );
  }
  for (const e of L.mind?.fallen || []) dot(e.pos, 0.3, '#555');
  man(P, '#fff', `${Math.round(P.hp)}`);
  for (const n of L.mind?.nets.values() || []) if (n.get(P)?.known) line([P.pos, n.get(P).pos], '#ff66cc');
  g.fillStyle = '#ddd';
  g.fillText(G.time.toFixed(1), x0 + 6, y0 + k * 1.4);
  g.restore();
}
function showPlan(on = true) {
  let c = document.querySelector('#arena-plan');
  if (!on) return c?.remove();
  if (!c) {
    c = document.createElement('canvas');
    c.id = 'arena-plan';
    c.style.cssText = 'position:fixed;inset:0;z-index:999';
    document.body.append(c);
  }
  c.width = innerWidth;
  c.height = innerHeight;
  drawPlan(c.getContext('2d'), 0, 0, c.width, c.height);
}

// ---- the pilot ----------------------------------------------------------------------------------------------
/** Teach the test pilot some human weakness. */
function person(G, L) {
  const bot = window.bot;
  if (!bot || !window.Bot) return;
  const P = G.player;
  const heard = new Map(); // who has just shot
  let on = null;
  let since = 0;
  let hide = null;
  const at = P.eye.clone();
  let tea = null;
  let storm = 0; // it says "Get behind something"
  G.events.on('boss', (e) => e.what === 'hush' && (storm = G.time + 1));
  bot.heard = heard;
  bot.foe = () => {
    let best = null;
    let bs = 1e9;
    for (const a of L.actors) {
      if (a.down || a.dead || a.ghost || !G.combat.hostile('player', a.team)) continue;
      const c = a.center();
      const d = c.distanceTo(P.eye);
      if (d > 60 || !L.phys.sees(P.eye.x, P.eye.y, P.eye.z, c.x, c.y, c.z, 2)) continue;
      const off = ((c.x - P.eye.x) * P.dir.x + (c.z - P.eye.z) * P.dir.z) / (Math.hypot(c.x - P.eye.x, c.z - P.eye.z) || 1);
      if (off < 0.68 && G.time - (heard.get(a) ?? -9) > 1.2 && d > 2.5) continue;
      const s = d - (a === on ? 6 : 0) + (off < 0.68 ? 8 : 0);
      if (s < bs) {
        bs = s;
        best = { a, d, see: true, c };
      }
    }
    if (best?.a !== on) {
      on = best?.a || null;
      since = G.time;
    }
    return best;
  };
  const step = Object.getPrototypeOf(bot).step;
  bot.step = function (dt) {
    step.call(this, dt);
    if (G.state !== 'play' || !P.active || P.dead) return;
    const I = G.input;
    if (on && G.time - since < 0.32) I.press('fire', false, 'bot');
    const weak = P.shield <= 0 && P.hp < 72;
    if ((weak || G.time < storm) && !hide) hide = refuge(G, L);
    storm = 0;
    if (hide && (P.shield >= P.maxShield * 0.9 || G.time > hide.till)) hide = null;
    if (hide) {
      this.walkTo(hide, dt, !on);
      I.press('sprint', !on, 'bot');
      if (Math.hypot(hide.x - P.pos.x, hide.z - P.pos.z) < 0.5) I.vmove.x = I.vmove.y = 0;
    } else if (P.hp < 65 && (tea = teaNear(G))) {
      this.walkTo(tea.pos, dt, false);
    } else if (on?.open && on.mark >= 0) {
      this.walkTo(on.body.spot(at, `lung${on.mark}`, 0, 0, -9), dt, false); // round to the side that is still whole
    } else if (on) {
      I.vmove.x = Math.sin(G.time * 1.15) > 0 ? 0.75 : -0.75;
      if (on.spec?.boss && on.distTo(P.pos) < 8) I.vmove.y = -1; // nobody stands still in front of that
    }
  };
}
/** A cup of tea on the floor that is worth going for. */
function teaNear(G) {
  const l = (G.pickups?.all || []).filter((p) => p.kind === 'tea' && p.pos.distanceTo(G.player.pos) < 16);
  return l.sort((a, b) => a.pos.distanceTo(G.player.pos) - b.pos.distanceTo(G.player.pos))[0];
}
/** The nearest thing to get behind, from those who can see you now. */
function refuge(G, L) {
  const P = G.player;
  const eyes = (L.mind?.men || []).filter((e) => e.see).slice(0, 4);
  let best = null;
  let bs = 1e9;
  for (const c of L.nav.cover) {
    const d = Math.hypot(c.x - P.pos.x, c.z - P.pos.z) + Math.abs(c.y - P.pos.y) * 4;
    if (d > 14 || d > bs) continue;
    if (eyes.some((e) => L.phys.sees(e.eye.x, e.eye.y, e.eye.z, c.x, c.y + 1, c.z, 2))) continue;
    bs = d;
    best = c;
  }
  return best && { x: best.x, y: best.y, z: best.z, till: G.time + 8 };
}

// ---- the fight -------------------------------------------------------------------------------------------------
const SCENES = {
  async fight(S, L, c) {
    const list = parse(c.mix);
    if (list.some(([k]) => KINDS[k].team === 'verger')) S.G.combat.setHostile('verger', 'player');
    const half = c.waves ? Math.ceil(list.length / 2) : list.length;
    bringIn(S, L, 'foe', list.slice(0, half), c.opts);
    if (half < list.length) {
      await S.wait(c.waves);
      bringIn(S, L, 'foe', list.slice(half), c.opts);
    }
    await S.clear('foe', { text: 'Put them down' });
  },
  /** Six of each, and nothing to do with you. */
  async war(S, L, c) {
    const list = parse(c.mix);
    const quiet = list.filter(([k]) => KINDS[k].team === 'quiet');
    const police = list.filter(([k]) => KINDS[k].team !== 'quiet');
    S.spawn(
      'q',
      quiet.map(([k], i) => [k, { x: -8 + i * 2.4, y: 0, z: -12.4, yaw: Math.PI }]),
    );
    S.spawn(
      'v',
      police.map(([k], i) => [k, { x: -6 + i * 2, y: 0, z: 13, yaw: 0 }]),
    );
    await S.until(() => !S.alive('q') || !S.alive('v'));
    console.log(`[war] quiet left ${S.alive('q')}, vergers left ${S.alive('v')}`);
  },
  /** Guards who do not know you are there. */
  async guards(S, L, c) {
    const G = S.G;
    G.combat.setHostile('verger', 'player');
    const o = c.opts;
    S.spawn('foe', [
      ['verger', 'p1', { ...o, patrol: ['p1', 'p2', 'p3', 'p4'] }],
      ['verger', 'p3', { ...o, patrol: ['p3', 'p4', 'p1', 'p2'] }],
      ['verger', { x: -1, y: 0, z: 6.5, yaw: 0 }, { ...o, chat: 'a' }],
      ['verger', { x: 0.4, y: 0, z: 6.5, yaw: 0 }, { ...o, chat: 'a' }],
      ['officer', 'e1', { ...o, asleep: true }],
    ]);
    for (const n of ['noticed', 'spotted', 'calmed', 'alarm', 'alarm-over', 'takedown'])
      G.events.on(
        n,
        (e) =>
          (n !== 'noticed' || e.level > 0.9 || !e.level) &&
          console.log(`[guard] ${G.time.toFixed(1)} ${n} ${e?.actor?.id ?? ''} ${e?.level?.toFixed?.(2) ?? ''}`),
      );
    await S.clear('foe', { text: 'Get past them' });
  },
  async idle(S) {
    await S.until(() => false);
  },
};

export default {
  title: 'Drill Hall',
  seed: 'arena',
  start: 'start',
  music: 'fight',
  ambient: [0.11, 0.106, 0.1],
  sky: [0.05, 0.055, 0.07],
  enemies: ['hush'],
  build,
  async setup(S, L) {
    window.arena = {
      G: S.G,
      S,
      L,
      map: showPlan,
      drawPlan,
      spawn: (kind, mark, o) => S.G.spawnEnemy(kind, mark, { group: 'foe', ...o }),
      clear: () => [...L.actors].forEach((a) => a.remove()),
    };
  },
  beats: [
    {
      id: 'fight',
      at: 'start',
      async run(S, L) {
        const c = cfg();
        const G = S.G;
        G.save.data.difficulty = c.diff;
        Math.random = makeRng(c.seed * 1000 + runs * 77 + 5);
        meter(Enemy.prototype, 'think');
        meter(Mind.prototype, 'update');
        if (c.at) {
          const m = Array.isArray(c.at) ? { x: c.at[0], y: c.at[1], z: c.at[2], yaw: c.at[3] || 0 } : L.marks.get(c.at);
          G.player.spawn(m);
        }
        S.give?.('carbine', Infinity);
        trails.clear();
        S.alert('red');
        if (c.pilot === 'person') person(G, L);
        const t = new Tally(G, L);
        let over = false;
        const end = (won) => {
          if (over) return;
          over = true;
          t.done(won);
          runs++;
        };
        const off = G.events.on('died', () => end(false));
        L.add({ update: (dt) => t.frame(dt), dispose: () => (off?.(), end(false)) });
        const scene = SCENES[c.scene](S, L, c);
        await Promise.race([scene, S.wait(c.limit)]);
        end(!S.alive('foe'));
        if (runs < c.runs) G.restart();
        else {
          report(c);
          S.end({ next: 'dev' });
        }
      },
    },
  ],
};

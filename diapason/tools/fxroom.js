// Test rooms for the effects (src/gfx/fx.js): a bright one and a dark one, a panel of every surface, and a stage.
//   node tools/play.mjs --mod ../../tools/fxroom.js --level dev          walk about in it; every effect in turn, then all at once
// In the lab (tools/lab.html?mod=../tools/fxroom.js) window.stage photographs any effect at several moments of its life:
//   await stage.sheet(['tone', 'bell'], { dark: false })                 returns a contact sheet as a canvas
//   stage.names()                                                        lists what there is
import * as THREE from 'three';
import { Plan } from '../src/gfx/kit.js';
import { FX } from '../src/gfx/fx.js';

const HALF = 9;
const DARK_Z = 24; // the dark room is the same room again, further back
export const PANELS = [
  ['metal', 'plate', 'bone'],
  ['enamel', 'enamel', 'cream'],
  ['stone', 'terrazzo', null],
  ['wood', 'walnut', null],
  ['cloth', 'cloth', 'oxblood'],
  ['glass', 'enamel', 0x9cc4bc],
  ['rubber', 'rubber', null],
  ['felt', 'carpet', 'felt'],
  ['tile', 'tile', 'white'],
  ['foam', 'foam', null],
];
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const panelX = (i) => (i - (PANELS.length - 1) / 2) * 1.74;

function build(b, L) {
  const p = new Plan(b, L);
  p.room('light', { x: [-HALF, HALF], z: [-HALF, HALF], h: 4.6, style: 'great' });
  p.room('dark', { x: [-HALF, HALF], z: [DARK_Z - HALF, DARK_Z + HALF], h: 4.6, style: 'service' });
  p.room('between', { x: [-1.5, 1.5], z: [HALF + 0.3, DARK_Z - HALF - 0.3], h: 3, style: 'service' });
  p.link('light', 'between', { w: 2, h: 2.4 });
  p.link('between', 'dark', { w: 2, h: 2.4 });
  p.build();
  for (const [cell, z] of [
    ['light', 0],
    ['dark', DARK_Z],
  ])
    b.inCell(cell, () => {
      PANELS.forEach(([surf, mat, tint], i) =>
        b.box(mat, { at: [panelX(i), 0.35, z - HALF + 0.12], size: [1.6, 2.5, 0.16], bevel: 0.02, solid: true, surf, ...(tint ? { tint } : {}) }),
      );
      b.box('enamel', { at: [-5.5, 0, z - 2], size: [1.6, 1.1, 0.8], tint: 'bottle', solid: true });
      b.box('walnut', { at: [5.5, 0, z - 1], size: [1.4, 0.8, 1.4], solid: true });
    });
  L.mark('start', 0, 0, 5, 0);
  L.mark('dark', 0, 0, DARK_Z + 5, 0);
  for (const [n, x, z] of [
    ['e1', -3, -4],
    ['e2', 3, -5],
    ['e3', 0, -6],
  ])
    L.mark(n, x, 0, z, Math.PI);
}

// ---- stand-ins for the lab, where there is no combat --------------------------------------------------------------------
/** Moves shots in straight lines or arcs until they meet a wall. */
class Range {
  constructor(L, fx) {
    this.L = L;
    this.fx = fx;
    this.shots = [];
  }
  fire(o) {
    const s = {
      r: 0.08,
      gravity: 0,
      life: 6,
      age: 0,
      dead: false,
      ...o,
      pos: o.from.clone(),
      prev: o.from.clone(),
      vel: o.dir
        .clone()
        .normalize()
        .multiplyScalar(o.speed || 40),
    };
    this.shots.push(s);
    return s;
  }
  update(dt) {
    for (const s of this.shots) {
      s.age += dt;
      s.vel.y -= s.gravity * dt;
      const v = s.vel.length();
      const h = this.L.phys.ray(s.pos.x, s.pos.y, s.pos.z, s.vel.x / v, s.vel.y / v, s.vel.z / v, v * dt + s.r, 2);
      if (!h && s.age < s.life) {
        s.pos.addScaledVector(s.vel, dt);
        continue;
      }
      s.dead = true;
      const at = h ? V(h.x + h.nx * 0.1, h.y + h.ny * 0.1, h.z + h.nz * 0.1) : s.pos;
      if (h) this.fx.impact({ ...h, t: 0, surf: h.c?.surf || 'metal' }, s.kind);
      if (s.blast) this.fx.burst(s.kind, at, { r: s.blast.r, normal: h ? V(h.nx, h.ny, h.nz) : null });
    }
    this.shots = this.shots.filter((s) => !s.dead);
  }
}

const TEAM = { actor: { team: 'quiet' }, verger: { team: 'verger' }, crew: { team: 'crew' } };
const EYE = [0, 1.65, 3.4, 0, -0.02, 74];
const NEAR = [0, 1.6, 1.6, 0, -0.06, 60];
const muz = V(0.16, 1.47, 2.95);

/** name -> { cam, at: [moments in seconds], go(k) } where k has everything a scene needs. z is added to every position. */
export const SCENES = {
  // ---- shots, seen by whoever fired them ----
  tone: { cam: EYE, at: [0.008, 0.024, 0.045, 0.07, 0.12, 0.2], go: (k) => k.shoot('tone', muz, V(0.3, 1.5, -8.8)) },
  scatter: {
    cam: EYE,
    at: [0.008, 0.024, 0.045, 0.07, 0.12, 0.25],
    go(k) {
      for (let i = 0; i < 9; i++)
        k.shoot('scatter', muz, V(0.3 + Math.sin(i * 2.4) * 0.28 * Math.sqrt(i), 1.6 + Math.cos(i * 2.4) * 0.28 * Math.sqrt(i), -8.8), i);
    },
  },
  reed: { cam: EYE, at: [0.01, 0.05, 0.1, 0.18, 0.28, 0.4], go: (k) => k.shoot('reed', muz, V(-1.2, 1.5, -8.8)) },
  chorus: {
    cam: EYE,
    at: [0.05, 0.2, 0.5, 0.9, 1.3, 1.5],
    go: (k) => k.every(1 / 14, 1.3, (t) => k.shoot('chorus', muz, V(-0.9, 1.5, -8.8), 0, { build: Math.min(1, t / 1.1) })),
  },
  turret: { cam: EYE, at: [0.01, 0.03, 0.05, 0.09, 0.18, 0.35], go: (k) => k.shoot('turret', V(0.5, 1.2, 2.4), V(0.9, 1.6, -8.8)) },
  // the same from the side, to see the shape of them
  'tone, side': {
    cam: [-5.5, 1.7, -2.5, -Math.PI / 2, 0, 60],
    at: [0.012, 0.024, 0.036, 0.06, 0.12, 0.2],
    go: (k) => k.shoot('tone', V(-1, 1.5, 3), V(-1, 1.5, -8.8)),
  },
  'reed, side': {
    cam: [-5.5, 1.7, -2.5, -Math.PI / 2, 0, 60],
    at: [0.01, 0.05, 0.1, 0.18, 0.28, 0.4],
    go: (k) => k.shoot('reed', V(-1, 1.5, 3), V(-1, 1.5, -8.8)),
  },
  'chorus, side': {
    cam: [-4, 1.7, -2.5, -Math.PI / 2, 0, 60],
    at: [0.05, 0.2, 0.5, 0.9, 1.3, 1.5],
    go: (k) => k.every(1 / 14, 1.3, (t) => k.shoot('chorus', V(-1, 1.5, 1), V(-1, 1.5, -8.8), 0, { build: Math.min(1, t / 1.1) })),
  },
  bell: {
    cam: EYE,
    at: [0.06, 0.2, 0.33, 0.4, 0.55, 0.9],
    go: (k) => k.fire('bell', muz, V(-0.05, 0.06, -1), 34, { blast: { r: 2.6 }, gravity: 3 }),
  },
  clapper: {
    cam: EYE,
    at: [0.1, 0.35, 0.62, 0.7, 0.85, 1.3],
    go: (k) => k.fire('clapper', V(0.2, 1.7, 2.6), V(-0.05, 0.35, -1), 12, { blast: { r: 4.5 }, gravity: 12 }),
  },
  // ---- shots, seen by whoever they were meant for ----
  hush: { cam: EYE, at: [0.05, 0.12, 0.2, 0.26, 0.34, 0.6], go: (k) => k.fire('hush', V(-1.6, 1.4, -7), V(0.13, 0.02, 1), 34) },
  verger: { cam: EYE, at: [0.05, 0.1, 0.16, 0.2, 0.26, 0.4], go: (k) => k.fire('verger', V(1.6, 1.4, -7), V(-0.1, 0.02, 1), 46) },
  officer: { cam: EYE, at: [0.05, 0.1, 0.16, 0.2, 0.26, 0.4], go: (k) => k.fire('officer', V(1.6, 1.4, -7), V(-0.1, 0.02, 1), 46) },
  metronome: { cam: EYE, at: [0.05, 0.15, 0.26, 0.38, 0.45, 0.6], go: (k) => k.fire('metronome', V(-2.2, 1.3, -7), V(0.16, 0.02, 1), 22) },
  mortar: {
    cam: EYE,
    at: [0.2, 0.6, 1, 1.25, 1.36, 1.6],
    go: (k) => k.fire('mortar', V(3.4, 1.4, -7), V(-0.42, 1.1, 0.72), 8.6, { gravity: 9.8, blast: { r: 2.6 } }),
  },
  'mine, drifting': { cam: EYE, at: [0.3, 1, 1.7, 2.4, 3.1, 3.8], go: (k) => k.fire('mine', V(-1.4, 1.5, -5), V(0.14, 0, 1), 1.5, { r: 0.25 }) },
  grand: {
    cam: EYE,
    at: [0.1, 0.25, 0.4, 0.55, 0.7, 0.85],
    go(k) {
      for (let i = 0; i < 5; i++)
        k.fire('grand', V(-3 + i * 1.5, 1.2 + (i % 2) * 0.5, -8), V((2 - i) * 0.05, 0, 1), 15, { look: { length: 1 + (i % 3) * 0.5 } });
    },
  },
  'grand, beam': { cam: EYE, at: [0.05, 0.2, 0.4, 0.6, 0.8, 1], go: (k) => k.fx.beam('g', k.p(2.5, 2.6, -8), k.p(-2.4, 0.1, 1), { kind: 'grand' }) },
  'stopper, aiming': {
    cam: EYE,
    at: [0.1, 0.5, 1, 1.5, 1.75, 2],
    go(k) {
      k.each(1.6, (t) => k.fx.beam('s', k.p(-3, 1.7, -8), k.p(0.5, 1.4, 3.2), { kind: 'sight', settle: Math.min(1, t / 1.5) }));
      k.after(1.6, () => {
        k.fx.beam('s', null);
        k.fire('stopper', V(-3, 1.7, -8), V(0.28, -0.02, 1), 90);
      });
    },
  },
};

// one row for every surface, hit by a carbine note
PANELS.forEach(([surf], i) => {
  const x = panelX(i);
  SCENES['hits ' + surf] = {
    cam: [x + 0.5, 1.75, -7.1, 0.3, -0.12, 60],
    at: [0.012, 0.035, 0.08, 0.16, 0.35, 0.8],
    go: (k) => k.hit(surf, k.kind || 'tone', x, 1.6),
  };
});
const PORTRAIT = [0.6, 1.6, 1.9, 0.3, -0.08, 60];
const ON = { nx: 0.3, ny: 0.1, nz: 0.95, t: 4, x: 0, y: 1.4, z: 0 };
Object.assign(SCENES, {
  'hits an empty': { cam: PORTRAIT, at: [0.02, 0.06, 0.14, 0.3, 0.6, 1.2], go: (k) => k.body({ ...ON, actor: TEAM.actor, part: 'body' }, 'tone') },
  'hits its eye': { cam: PORTRAIT, at: [0.02, 0.06, 0.14, 0.3, 0.6, 1.2], go: (k) => k.body({ ...ON, actor: TEAM.actor, part: 'head' }, 'reed') },
  'hits its shield': {
    cam: PORTRAIT,
    at: [0.02, 0.06, 0.14, 0.3, 0.6, 1.2],
    go: (k) => k.body({ ...ON, actor: TEAM.actor, part: 'shield' }, 'tone'),
  },
  'hits a verger': { cam: PORTRAIT, at: [0.02, 0.06, 0.14, 0.3, 0.6, 1.2], go: (k) => k.body({ ...ON, actor: TEAM.verger, part: 'body' }, 'reed') },
  'hush hits enamel': {
    cam: [panelX(1) + 0.5, 1.75, -7.1, 0.3, -0.12, 60],
    at: [0.012, 0.05, 0.12, 0.25, 0.45, 0.9],
    go: (k) => k.hit('enamel', 'hush', panelX(1), 1.6),
  },
  'verger hits enamel': {
    cam: [panelX(1) + 0.5, 1.75, -7.1, 0.3, -0.12, 60],
    at: [0.012, 0.035, 0.08, 0.16, 0.35, 0.8],
    go: (k) => k.hit('enamel', 'verger', panelX(1), 1.6),
  },
  'reed hits enamel': {
    cam: [panelX(1) + 0.5, 1.75, -7.1, 0.3, -0.12, 60],
    at: [0.012, 0.05, 0.12, 0.25, 0.45, 0.9],
    go: (k) => k.hit('enamel', 'reed', panelX(1), 1.6),
  },
});
const WIDE = [0, 1.9, 5.4, 0, -0.2, 74];
const MID = [0, 1.7, 2.6, 0, -0.14, 66];
const burst = (name, at, y, o = {}, cam = WIDE, z = -1.5) => ({ cam, at, go: (k) => k.fx.burst(name, k.p(0, y, z), o) });
Object.assign(SCENES, {
  'burst ring': burst('ring', [0.03, 0.1, 0.2, 0.32, 0.55, 1.1], 1.2, { r: 7 }),
  'burst blast': burst('blast', [0.02, 0.07, 0.15, 0.28, 0.5, 1], 0.4),
  'burst clapper': burst('clapper', [0.02, 0.08, 0.18, 0.32, 0.6, 1.4], 0.4),
  'burst bell': burst('bell', [0.02, 0.08, 0.18, 0.32, 0.55, 1.1], 0.3),
  'burst mortar': burst('mortar', [0.02, 0.06, 0.13, 0.25, 0.5, 1], 0.1),
  'burst mine': burst('mine', [0.05, 0.13, 0.2, 0.32, 0.6, 1.2], 0.9),
  'burst shield_break': burst('shield_break', [0.02, 0.06, 0.13, 0.25, 0.45, 0.8], 1.2, {}, MID, 0),
  'burst tick_pop': burst('tick_pop', [0.02, 0.06, 0.13, 0.25, 0.5, 1], 0.2, {}, MID, 0),
  'burst suit_down': burst('suit_down', [0.05, 0.25, 0.55, 0.9, 1.4, 2], 1.2, {}, MID, 0),
  'burst machine_break': burst('machine_break', [0.02, 0.08, 0.2, 0.45, 0.9, 1.6], 0.9, {}, MID, -0.4),
  'burst felt': burst('felt', [0.03, 0.1, 0.25, 0.5, 1, 1.8], 1.2, { dir: V(0.4, 0, 0.6) }, MID, -0.4),
  'burst flash': burst('flash', [0.02, 0.05, 0.1, 0.18, 0.35, 0.7], 0.4),
  'burst dust': burst('dust', [0.03, 0.1, 0.2, 0.4, 0.7, 1.1], 0, {}, MID, 0),
  'burst dust_fall': burst('dust_fall', [0.2, 0.5, 0.9, 1.4, 2, 2.8], 4.5, { r: 1.6 }),
  'burst steam_burst': burst('steam_burst', [0.04, 0.12, 0.25, 0.45, 0.8, 1.3], 1, { dir: V(0.9, 0.3, 0.2) }, MID, -0.4),
  'burst paper': burst('paper', [0.08, 0.3, 0.7, 1.3, 2.2, 3.4], 1, {}, MID, -0.4),
  'burst glass': burst('glass', [0.02, 0.08, 0.2, 0.4, 0.7, 1.2], 1.5, { dir: V(0.2, 0, 1) }, MID, -0.8),
  'burst confetti': burst('confetti', [0.08, 0.25, 0.6, 1.1, 1.8, 2.8], 1, {}, MID, -0.6),
  'burst key_hit': burst('key_hit', [0.015, 0.05, 0.1, 0.18, 0.3, 0.5], 1.4, { normal: V(0.3, 0.1, 1) }, MID, 0),
  'burst spawn_cut': {
    cam: [panelX(1), 1.7, -5.6, 0, 0, 74],
    at: [0.3, 0.8, 1.35, 1.72, 1.95, 2.5],
    go: (k) => k.fx.burst('spawn_cut', k.p(panelX(1), 1.7, -8.79), { r: 1, normal: V(0, 0, 1) }),
  },
  'burst string_snap': burst('string_snap', [0.015, 0.05, 0.12, 0.22, 0.4, 0.8], 2, { r: 5, dir: V(1, 0.15, 0) }),
  'burst stamp': burst('stamp', [0.03, 0.1, 0.22, 0.4, 0.8, 1.5], 0, { r: 3 }),
  'burst wax': burst('wax', [0.03, 0.1, 0.25, 0.5, 1, 2], 1.5, { dir: V(0.3, 0.1, 1) }, MID, -0.8),
  'burst ping': burst('ping', [0.02, 0.06, 0.12, 0.2, 0.3, 0.5], 1.4, {}, MID, 0),
  'steam jet': { cam: MID, at: [0.1, 0.3, 0.6, 1, 1.5, 2], go: (k) => k.fx.steam(k.p(-1, 1.2, 0), V(1, 0.25, 0.1), {}) },
  'panel sparks': { cam: MID, at: [0.1, 0.4, 0.8, 1.2, 1.6, 2.2], go: (k) => k.fx.emitter('sparks', k.p(0, 1.6, -0.6), V(0, 0, 1), { rate: 4 }) },
  drip: { cam: [0, 1.3, 1.8, 0, -0.5, 50], at: [0.2, 0.5, 0.9, 1.2, 1.5, 2], go: (k) => k.fx.emitter('drip', k.p(0, 2.6, 0), null, { rate: 3 }) },
  notes: { cam: MID, at: [0.2, 0.5, 0.8, 1.1, 1.4, 1.7], go: (k) => k.fx.emitter('notes', k.p(-0.8, 1.4, -0.4), V(1, 0.1, 0.3), { size: 1.4 }) },
  quake: { cam: WIDE, at: [0.2, 0.6, 1.1, 1.6, 2.2, 3], go: (k) => k.fx.quake(1) },
  figures: {
    cam: [0, 2.6, 3.4, 0, -0.75, 74],
    at: [0.1, 0.3, 0.7, 1.2, 1.9, 2.7],
    go: (k) => k.fx.chladni(k.p(0, 0.2, 0.4), 2.2, 3),
  },
  emitters: {
    cam: [0, 1.7, 3.2, 0, 0.02, 74],
    at: [1, 2.5],
    go(k) {
      const kinds = ['steam', 'smoke', 'drip', 'dust', 'sparks', 'felt', 'paper', 'notes'];
      const more = { drip: { rate: 3 }, dust: { size: 0.3 }, sparks: { rate: 3 }, felt: { size: 0.3 } };
      const high = { drip: 2.6, dust: 4.4 };
      kinds.forEach((n, i) => k.fx.emitter(n, k.p(-3.5 + i, high[n] ?? 1.3, -1.5), V(0, 1, 0.2), more[n] || {}));
    },
  },
  decals: {
    cam: [0, 1.5, -1.3, 0, -1, 74],
    at: [0.2, 2],
    go(k) {
      const kinds = ['dent', 'chip', 'split', 'crack', 'craze', 'scuff', 'felt', 'figure', 'burn'];
      kinds.forEach((n, i) => k.fx.decal(n, k.p(-1.2 + (i % 5) * 0.6, 0, -2 - Math.floor(i / 5) * 0.75), V(0, 1, 0), 0.5));
    },
  },
  helpers: {
    cam: MID,
    at: [0.03, 0.1, 0.2, 0.35, 0.6, 1],
    go(k) {
      const { fx } = k;
      const p = (x, y, z) => k.p(x, y, z);
      fx.sparks(p(-1.6, 1.4, -0.5), V(0.3, 1, 0.3), 12);
      fx.sparks(p(-0.9, 1.4, -0.5), V(0, 1, 0.3), 12, 0x3ff0d0);
      fx.smoke(p(0, 1, -0.5), { r: 0.3, n: 3 });
      fx.smoke(p(0.6, 1, -0.5), { r: 0.2, n: 3, color: 0xcdbfa6, soft: true });
      fx.ring(p(1.4, 1.5, -0.5), { r: 0.6, normal: V(0, 0, 1) });
      fx.ring(p(0, 0.02, 0), { r: 2, waves: 3, life: 0.8 });
      fx.debris(p(1.4, 1, -0.4), { n: 10, mat: 'machine', size: 0.08 });
      fx.debris(p(-1.4, 1, -0.4), { n: 8, mat: 'cork', size: 0.04 });
    },
  },
});

/** Drives scenes in the lab and photographs them. */
class Stage {
  constructor(G, L) {
    this.G = G;
    this.L = L;
    this.fx = G.fx = new FX(G);
    this.fx.enter(L);
    this.range = G.combat = new Range(L, this.fx);
    this.jobs = [];
    this.z = 0;
    const names = new Map(PANELS.map(([s], i) => [s, i]));
    this.panel = (s) => names.get(s);
  }
  names() {
    return Object.keys(SCENES);
  }
  /** The moments of a scene worth photographing. */
  moments(name) {
    return SCENES[name].at;
  }
  p(x, y, z) {
    return V(x, y, z + this.z);
  }
  after(t, fn) {
    this.jobs.push({ t: this.t + t, fn });
  }
  each(sec, fn) {
    this.jobs.push({ t: this.t, until: this.t + sec, fn, start: this.t });
  }
  every(gap, sec, fn) {
    for (let t = 0; t < sec; t += gap) this.after(t, () => fn(t));
  }
  /** Fire an instant shot from a to b, with everything the player would see. */
  shoot(kind, a, b, i = 0, look) {
    const from = V(a.x, a.y, a.z + this.z);
    const d = V(b.x, b.y, b.z + this.z).sub(from);
    const l = d.length();
    d.divideScalar(l);
    const h = this.L.phys.ray(from.x, from.y, from.z, d.x, d.y, d.z, 60, 2);
    if (h) this.fx.impact({ ...h, surf: h.c?.surf || 'metal' }, kind);
    this.fx.tracer(from, h ? V(h.x, h.y, h.z) : from.clone().addScaledVector(d, 60), kind, look);
    if (!i) this.fx.muzzle(from, d, kind);
  }
  fire(kind, a, dir, speed, o = {}) {
    const from = V(a.x, a.y, a.z + this.z);
    this.fx.muzzle(from, dir, kind);
    return this.range.fire({ kind, from, dir, speed, ...o });
  }
  hit(surf, kind, x, y) {
    this.fx.impact({ t: 2, x, y, z: -HALF + 0.2 + this.z, nx: 0, ny: 0, nz: 1, surf }, kind);
  }
  body(hit, kind) {
    this.fx.impact({ ...hit, z: hit.z + this.z, surf: 'cloth' }, kind);
  }
  step(dt) {
    this.t += dt;
    for (const j of this.jobs) {
      if (j.done || j.t > this.t + 1e-6) continue;
      j.fn(this.t - (j.start ?? 0));
      if (!j.until || this.t >= j.until) j.done = true;
    }
    this.range.update(dt);
    this.L.update(dt);
    this.fx.update(dt);
    this.G.engine.mats.time.value += dt;
  }
  reset(dark) {
    this.z = dark ? DARK_Z : 0;
    this.fx.reset();
    this.jobs.length = 0;
    this.range.shots.length = 0;
    this.t = 0;
    for (const d of this.L.dyn) d.life = Math.min(d.life, 0.001);
    for (let i = 0; i < 8; i++) this.L.update(0.05);
  }
  look(c) {
    const { engine } = this.G;
    engine.camera.position.set(c[0], c[1], c[2] + this.z);
    engine.camera.rotation.set(c[4] || 0, c[3] || 0, 0, 'YXZ');
    engine.setFov(c[5] || 74);
    engine.camera.updateMatrixWorld();
  }
  draw() {
    this.L.cull(this.G.engine.camera);
    this.G.engine.render();
  }
  /** Run one scene and call back with the picture at each of its moments. */
  run(name, o = {}, snap = () => {}) {
    const s = SCENES[name];
    if (!s) throw new Error('No scene ' + name);
    this.reset(o.dark);
    this.kind = o.kind;
    this.look(o.cam || s.cam);
    const wait = o.air ?? 0.6; // let the motes settle and the first frames warm up
    for (let t = 0; t < wait; t += 1 / 20) this.step(1 / 20);
    this.jobs.length = 0;
    this.t = 0;
    s.go(this);
    for (const [i, t] of (o.at || s.at).entries()) {
      while (this.t < t - 1e-4) this.step(Math.min(1 / 60, t - this.t));
      this.draw();
      snap(i, t);
    }
  }
  /** Contact sheet: one row per scene, one column per moment. */
  sheet(names, o = {}) {
    const W = o.w || 400;
    const H = o.h || 250;
    const cv = document.createElement('canvas');
    cv.width = W * (o.cols || 6);
    cv.height = H * names.length;
    const c = cv.getContext('2d');
    const src = this.G.engine.renderer.domElement;
    const f = Math.min(src.width / W, src.height / H);
    names.forEach((n, row) => {
      this.run(n, o, (i, t) => {
        c.drawImage(src, (src.width - W * f) / 2, (src.height - H * f) / 2, W * f, H * f, i * W, row * H, W, H);
        c.font = '13px sans-serif';
        c.fillStyle = '#000a';
        c.fillRect(i * W, row * H, 118, 18);
        c.fillStyle = '#fff';
        c.fillText(`${i ? '' : n} ${t}s`, i * W + 4, row * H + 13);
      });
    });
    return cv;
  }
}

// ---- in the real game ----------------------------------------------------------------------------------------------------
/** Every effect in turn, in front of the player. */
async function parade(S, L) {
  const fx = S.G.fx;
  const at = (y, z = -1.5) => V(0, y, z);
  for (const [n, y] of [
    ['blast', 0.4],
    ['clapper', 0.4],
    ['bell', 0.3],
    ['mortar', 0.1],
    ['mine', 0.9],
    ['ring', 1.2],
    ['machine_break', 1],
    ['paper', 1],
    ['confetti', 1],
  ]) {
    fx.burst(n, at(y));
    await S.wait(1.2);
  }
  void L;
}
/** Everything at once: about what the worst second of the worst fight asks for, kept up for `sec` seconds. */
export function storm(G, sec = 6) {
  const fx = G.fx;
  const from = V(0, 0, 0);
  const r = (n) => (Math.random() * 2 - 1) * n;
  let t = 0;
  let last = 0;
  const shots = ['hush', 'verger', 'officer', 'metronome', 'bell', 'mine', 'grand', 'turret'];
  const bursts = ['blast', 'clapper', 'mortar', 'mine', 'bell', 'machine_break', 'suit_down', 'ring', 'paper', 'glass'];
  return (dt) => {
    t += dt;
    if (t > sec) return false;
    from.set(r(6), 1.2 + Math.random(), -6 + r(2));
    const to = V(r(6), 0.6 + Math.random() * 2, -8.8);
    const kind = Math.random() < 0.5 ? 'tone' : 'scatter';
    // about forty things a second
    for (let i = 0; i < 0.4 * dt * 60; i++) {
      fx.tracer(V(0.2, 1.4, 3), to, kind);
      fx.impact({ t: 10, x: to.x, y: to.y, z: to.z, nx: 0, ny: 0, nz: 1, surf: PANELS[Math.floor(Math.random() * PANELS.length)][0] }, kind);
    }
    if (Math.random() < 10 * dt)
      G.combat.fire({
        kind: shots[Math.floor(Math.random() * shots.length)],
        from,
        dir: V(r(0.4), 0.1, 1).normalize(),
        speed: 16,
        dmg: 0,
        team: 'none',
        gravity: 1,
      });
    if (t - last > 0.4) {
      last = t;
      fx.burst(bursts[Math.floor(Math.random() * bursts.length)], V(r(5), 0.6, r(3) - 2), {});
    }
    return true;
  };
}

export default {
  id: 'fx',
  start: 'start',
  dust: 1,
  ambient: [0.03, 0.028, 0.026],
  build,
  lab(G, L) {
    L.setPower('dark', 0.05);
    window.stage = new Stage(G, L);
    window.storm = storm;
  },
  async setup(S, L) {
    L.setPower('dark', 0.05);
  },
  beats: [
    {
      id: 'parade',
      at: 'start',
      async run(S, L) {
        S.objective?.('Watch', null);
        await parade(S, L);
        const go = storm(S.G, 8);
        L.add({ update: (dt) => go(dt) });
        await S.wait(9);
        S.end({ next: null });
      },
    },
  ],
};

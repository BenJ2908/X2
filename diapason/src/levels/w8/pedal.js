// EIGHT BELLS, down at the bottom: the Bellows. Three brass stops on three levels, two fights in the wind, and a ride on the lid.
import { Lung } from '../../gfx/decks/works.js';
import { Stop } from '../../world/toys.js';
import { spawnPickup } from '../../actors/pickups.js';
import { Air } from './air.js';
import { Flap } from './flaps.js';
import { Lid } from './lid.js';
import { Lift } from './lift.js';
import { BREATH, BRIDGE1, FEEDERS, G1, G2, LUNG, P, STOPS, TOP } from './map.js';
import { T, beside, chatter, loyal, on } from './say.js';

const TEXT = 'Pull the three stops';
/** How deep it breathes with none, one, two and three of them out. The last two reach the top. */
const DEPTH = [0.55, 0.74, BREATH.high, BREATH.high];
const FACES = ['BOURDON\n64', 'TREMULANT', 'WIND\nTO THE\nLIFT'];

export function setupPedal(S, L) {
  L.lung = new Lung(L, 'lung').breathe({ ...BREATH, high: DEPTH[0], phase: 0.1, onTurn: (dir) => turn(S, L, dir) });
  FEEDERS.forEach((_, i) => new Lung(L, `feeder${i}`).breathe({ in: 1.9, out: 2.3, phase: i * 0.5 }));
  L.air = new Air(S, L, L.lung);
  L.lid = new Lid(L, L.lung);
  for (const [x, out] of [[5.4, true], [-5.4, false]]) new Flap(L, { at: [x, G1, BRIDGE1], ry: Math.PI / 2, out, lung: L.lung }); // prettier-ignore
  L.lift = new Lift(S, L);
  L.stops = STOPS.map((s, i) => handle(S, L, s, i));
  depth(L, 0);
}

/** One of the big brass handles. */
function handle(S, L, { at, ry }, i) {
  const d = 0.24;
  const stop = new Stop(L, {
    at: [at[0] + Math.sin(ry) * d, at[1] + 0.92, at[2] + Math.cos(ry) * d],
    ry,
    s: 3.8,
    text: FACES[i],
    label: 'Pull the stop',
    reach: 2.6,
    once: true,
    locked: () => L.turnOf !== i,
    onPull: () => pulled(S, L, i),
  });
  return stop;
}
function pulled(S, L, i) {
  const { G } = S;
  const at = L.stops[i].use.pos;
  depth(L, i + 1);
  L.turnOf = -1;
  S.shake(0.35);
  S.sound('steam_burst', at, { range: 60 });
  S.sound('grand_lift', LUNG_MID, { range: 90, vol: 0.9 });
  G.fx.steam({ x: at.x, y: at.y + 0.9, z: at.z }, { x: 0, y: 1, z: 0 }, { sec: 2.4, size: 1.4 });
}
const LUNG_MID = { x: LUNG.at[0], y: P + 9, z: LUNG.at[2] };
function depth(L, n) {
  L.pulled = n;
  if (L.lung.b) L.lung.b.high = DEPTH[n];
}
/** Which way the lung has just turned: 1 it begins to fill, -1 it begins to blow. */
function turn(S, L, dir) {
  const { G } = S;
  const at = { x: 0, y: P + 3, z: LUNG.at[2] + LUNG.d / 2 + 1 };
  S.sound(dir > 0 ? 'breath_suit' : 'shove_wind', at, { range: 70, vol: dir > 0 ? 0.5 : 0.9, rate: 0.45 });
  if (dir > 0) return;
  for (const [x, z, dx, dz] of [[-3, 1, -0.2, 1], [4, 1, 0.25, 1], [8, -8, 1, 0.1], [-8, -10, -1, 0]]) // prettier-ignore
    G.fx.emitter('paper', { x, y: P + 0.6, z: at.z + z }, { x: dx, y: 0.25, z: dz }, { rate: 5, sec: 3.2, reach: 16 });
}

/** Everything as it is once `n` stops are out. For skips. */
export function pulledTo(S, L, n) {
  for (let i = 0; i < n; i++) {
    L.stops[i].set(true);
    L.stops[i].use.off = true;
  }
  depth(L, n);
  L.turnOf = -1;
}

// ---- who comes ---------------------------------------------------------------------------------------------------------------
const hard = (S) => S.G.save.data.difficulty === 2;
function floorFight(S, L) {
  if (loyal(S))
    return [
      ['door-west', [['muffler', 'west', { hold: 'floor-d' }], ['hush', beside(L, 'west', 0.9, 1.1)]]],
      ['door-east', [['hush', 'east'], ['damper', beside(L, 'east', 0.8, 1.1), { hold: 'floor-b' }]]],
    ]; // prettier-ignore
  return [
    ['door-west', [['timpanist', 'west'], ['verger', beside(L, 'west', 0.9, 1.2)]]],
    ['door-east', [['metronome', 'east', { hold: 'floor-b' }], ['verger', beside(L, 'east', 0.6, 1.2)], ...(hard(S) ? [['verger', beside(L, 'east', 0.6, -1.2)]] : [])]],
  ]; // prettier-ignore
}
function galleryFight(S, L) {
  if (loyal(S))
    return [
      ['door-high-east', [['hush', 'high-east'], ['stopper', beside(L, 'high-east', 0.6, -1)]]],
      ['door-high-west', [['muffler', 'high-west', { hold: 'up-c' }], ['hush', beside(L, 'high-west', -0.6, -1)]]],
    ]; // prettier-ignore
  return [
    ['door-high-east', [['verger', 'high-east'], ['verger', beside(L, 'high-east', 0.6, -1)]]],
    ['door-high-west', [['metronome', 'high-west', { hold: 'up-c' }], ['verger', beside(L, 'high-west', -0.6, -1)]]],
  ]; // prettier-ignore
}
/** They come out of the lift to see what the matter is, just as you go up to meet them. */
function topFight(S, L) {
  const at = (x, z) => ({ x, y: TOP, z, yaw: Math.PI });
  if (loyal(S)) return [['hush', at(-0.6, 104)], ['stopper', at(0.7, 103.2)], ...(hard(S) ? [['hush', at(0, 102.6)]] : [])]; // prettier-ignore
  return [['officer', at(0, 103)], ['verger', at(-0.8, 104)], ['verger', at(0.8, 104)]]; // prettier-ignore
}
export const foes = {
  dissent: ['verger', 'timpanist', 'metronome', 'officer'],
  loyal: ['hush', 'muffler', 'damper', 'stopper'],
};

/** A door in the wall opens and people come out of it; it shuts again when they have. */
function through(S, L, group, [door, list]) {
  S.door(door).force(true);
  S.spawn(group, list);
  S.wait(7).then(() => S.door(door).force(null));
}

export const pedal = [
  {
    id: 'pedal',
    at: 'start',
    async run(S, L) {
      L.clock.window(1500, 1140);
      L.air.k = 0.5;
      L.turnOf = -1;
      S.talk(T.clock_start);
      S.talk(on(S, 'pedal'));
      await S.reach('in', { text: TEXT, r: 2.4 });
      S.objective(TEXT, 'stop0', { kind: 'use', sound: false });
      if (!loyal(S)) S.talk(T.pedal_lung_dissent);
      L.air.k = 1;
      L.turnOf = 0;
      await S.work(L.stops[0], { text: TEXT, sound: false });
      S.say(...on(S, 'pedal_stop')[0]);
      await S.wait(1.4);
      // the way out of the first corner: a fight on the floor, with the wind in it
      S.alert('red');
      S.music('fight');
      const [west, east] = floorFight(S, L);
      through(S, L, 'floor', west);
      S.wait(8).then(() => through(S, L, 'floor', east));
      const fighting = () => S.alive('floor') > 0 || S.time < t0 + 10;
      const t0 = S.time;
      if (loyal(S)) S.wait(3).then(() => S.bark(...T.pedal_quiet_loyal[0]));
      else chatter(S, T.pedal_fight_dissent, 8, fighting);
      await S.wait(8.2);
      await S.clear('floor', { text: TEXT, note: 'The floor is not clear' });
      S.alert('off');
      S.music('tense');
    },
    skip(S, L) {
      pulledTo(S, L, 1);
      L.air.k = 1;
    },
  },
  {
    id: 'pedal_up',
    at: 'floor-b',
    async run(S, L) {
      L.clock.window(1260, 960);
      pulledTo(S, L, 1);
      if (!loyal(S)) S.talk(T.pedal_strings_dissent);
      supplies(S, L, 'foot');
      L.turnOf = 1;
      S.objective(TEXT, 'stop1', { kind: 'use' });
      S.nag(on(S, 'pedal_idle'), 30);
      const { pos } = S.G.player;
      await S.until(() => pos.y > G1 - 1.2 && (pos.z < 134 || Math.abs(pos.x) < 14));
      S.alert('red');
      S.music('fight');
      const [near, far] = galleryFight(S, L);
      const mine = pos.x > 0;
      through(S, L, 'gallery', mine ? far : near); // the far side first: you see them coming round
      await S.wait(5);
      through(S, L, 'gallery', mine ? near : far);
      await S.clear('gallery', { text: TEXT, note: 'The gallery is not clear', left: 1 });
      S.alert('off');
      S.music('tense');
      await S.work(L.stops[1], { text: TEXT });
      S.say(...on(S, 'pedal_stop')[1]);
      await S.wait(1);
    },
    skip(S, L) {
      pulledTo(S, L, 2);
    },
  },
  {
    id: 'pedal_top',
    at: 'behind',
    async run(S, L) {
      L.clock.window(1080, 900);
      pulledTo(S, L, 2);
      supplies(S, L, 'ledge');
      const { pos } = S.G.player;
      S.objective(TEXT, () => upward(S, L), { note: 'Ride up on the lid' });
      await S.until(() => pos.y > G2 - 1);
      S.hint('Step on when the lid comes down', 5);
      await S.until(() => L.lid.on(pos) || pos.y > TOP - 1);
      S.music('fight');
      L.lift.gates[0].open(true);
      S.spawn('top', topFight(S, L));
      await S.until(() => pos.y > TOP - 1 && !L.lid.on(pos));
      await S.clear('top', { text: TEXT, note: 'They came down in the lift' });
      S.music('tense');
      L.turnOf = 2;
      await S.work(L.stops[2], { text: TEXT });
      S.say(...on(S, 'pedal_stop')[2]);
      await S.wait(0.8);
    },
    skip(S, L) {
      pulledTo(S, L, 3);
    },
  },
  {
    id: 'lift',
    at: 'landing',
    save: false,
    async run(S, L) {
      L.lift.gates[0].open(true);
      await S.reach('lift', { text: 'Take the lift', r: 1.15 });
      S.music('silence');
      const said = S.talk(on(S, 'choir'));
      await L.lift.go(10);
      await said;
    },
    skip(S, L) {
      L.lift.put('up');
    },
  },
];

/** Where to go next on the way up: the ledge, the lid when it has come down to it, the front of the lid, and off at the top. */
function upward(S, L) {
  const { pos } = S.G.player;
  const lid = L.lid;
  if (pos.y > TOP - 0.7 && !lid.on(pos)) return L.marks.get('landing');
  if (lid.on(pos)) return lid.top > TOP - 0.4 ? { x: 0.6, y: TOP, z: 119.4 } : { x: 0.6, y: lid.top, z: 123.6 };
  const down = lid.top < G2 + 0.25;
  if (pos.y > G2 - 0.8 && pos.x > -10) return down ? { x: -5.2, y: lid.top, z: 137 } : L.marks.get('edge');
  return L.marks.get('edge');
}

/** Tea and rounds where a fight has just been: enough to go on with, never enough to be careless. */
function supplies(S, L, mark) {
  const m = L.marks.get(mark);
  spawnPickup(S.G, { x: m.x + 0.8, y: m.y, z: m.z + 0.3 }, 'tea');
  spawnPickup(S.G, { x: m.x - 0.7, y: m.y, z: m.z + 0.2 }, 'ammo');
}

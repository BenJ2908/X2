// EIGHT BELLS, the Console: the antechamber, the last thing Ambry has to say, and what stands between the player and the desk.
import * as THREE from 'three';
import { spawnPickup } from '../../actors/pickups.js';
import { Mover } from '../../world/mover.js';
import { placeDesk } from '../../modes/strike.js';
import { Console } from './grand.js';
import { House } from './house.js';
import { DESK, SEAT, Y } from './map.js';
import { Lines, T, chatter, loyal, on } from './say.js';
import { Screens } from './screens.js';
import { slice, upClose } from './slices.js';

const PI = Math.PI;
export const GO = { dissent: 'Go down to the desk. Stop the organ.', loyal: 'Stop the last one.' };

export function setupConsole(S, L) {
  const { G } = S;
  const F = L.W.bridge;
  // after a death as well
  Object.assign(L, { rest: null, hands: null, cobb: null, lightowler: null, obuya: null, heard: false, over: false, asked: false, badAt: 0 });
  slice(L, 'bridge', [15.5, 6, -3, -13], { view: new THREE.Box3(new THREE.Vector3(-20, -1, -27.8), new THREE.Vector3(20, 15, -26.8)) });
  placeDesk(G, L, F.strike, { as: 'shut', tea: true });
  upClose(L, L.strikeDesk.root);
  L.house = new House(L, 'bridge', 0.72);
  L.screens = new Screens(L);
  L.organ = L.addActor(new Console(G, { x: SEAT.at[0], y: Y, z: SEAT.at[2], yaw: SEAT.ry }, { group: 'boss', helpers: ['b.wing.port', 'b.wing.starboard'], hold: 5 })); // prettier-ignore
  L.organ.body.farAt = 7.5; // the room round it is heavy: only from close by is it all there
  const V = L.ante.vergers;
  if (loyal(S) || S.flag('mercy')) {
    const at = (f, s) => ({ x: f.x + s * 0.1, y: Y, z: f.z + 0.5, yaw: PI });
    L.cobb = S.npc('cobb', at(V[0], 1), { do: 'idle' });
    L.lightowler = S.npc('lightowler', at(V[1], -1), { do: 'idle' });
  }
  sundries(S, L, V);
  if (!loyal(S)) L.obuya = S.npc('obuya', 'b.crew.plot', { do: 'idle', alert: 'duck' });
}

/** What people have left behind them. */
function sundries(S, L, V) {
  if (loyal(S)) {
    // one for every hour of the shift he stayed on for, and one for the pencil sharpener
    const p = L.marks.get('b.plot');
    new Mover(L, { at: [p.x, p.y, p.z], build: (b) => {
      for (let i = 0; i < 32; i++)
        b.cyl('enamel', { at: [-0.62 + (i % 16) * 0.082, 0.93, -0.42 - Math.floor(i / 16) * 0.2], rot: [Math.PI / 2, 0, 0], r: 0.007, h: 0.17, seg: 5, tint: 0xc9962f }); // prettier-ignore
    } }); // prettier-ignore
  } else if (!S.flag('mercy')) {
    // the two who used to stand here
    for (const [i, f] of V.entries())
      new Mover(L, { at: [f.x, Y, f.z], ry: i ? 0.3 : -0.12, build: (b) => chair(b, !i), cols: [{ c: [0, 0.45, 0], h: [0.24, 0.45, 0.24], surf: 'wood' }] }); // prettier-ignore
  }
}
function chair(b, helmet) {
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) b.box('walnut', { at: [x * 0.19, 0, z * 0.19], size: [0.045, z < 0 ? 0.98 : 0.45, 0.045], bevel: 0.006 }); // prettier-ignore
  b.box('walnut', { at: [0, 0.44, 0], size: [0.46, 0.04, 0.44], bevel: 0.012 });
  for (const y of [0.66, 0.84]) b.box('walnut', { at: [0, y, -0.19], size: [0.36, 0.07, 0.022], bevel: 0.006 });
  if (!helmet) return;
  b.sphere('enamel', { at: [0, 0.55, 0.02], r: 0.145, seg: 16, rings: 8, tint: 'oxblood' });
  b.cyl('brass', { at: [0, 0.485, 0.02], r: 0.19, h: 0.016, seg: 18 });
  b.box('brass', { at: [0, 0.56, 0.02], size: [0.018, 0.17, 0.27], bevel: 0.005 });
}

/** Lines hung on what the boss does. */
function listen(S, L) {
  const said = {};
  const pair = (key) => {
    const l = T[key];
    if (l) S.bark(...l[Math.min(said[key] || 0, l.length - 1)]);
    said[key] = (said[key] || 0) + 1;
  };
  const lists = {};
  const next = (key) => (lists[key] ||= new Lines(S, T[key])).next();
  const off = S.G.events.on('boss', (e) => {
    if (S.dead) return off();
    if (e.name === 'grand') {
      breath(S, L, e.what);
      if (e.what === 'inhale') next('grand_inhale');
      else if (e.what === 'burst') next('grand_burst');
      else if (e.what === 'call') next('grand_call');
      else if (e.what === 'rise') next('grand_rise');
      else if (e.what === 'last') next('grand_last');
    } else if (e.what === 'hush') pair('rest_hush');
    else if (e.what === 'sheltered') L.screens.spent(S.G.player.pos);
    else if (e.what === 'seal') next('rest_seal');
  });
  let piece = '';
  S.until(() => {
    const g = L.organ;
    if (g.lastPiece !== piece) {
      piece = g.lastPiece;
      if (piece && !S.G.talk.now) pair(`grand_${piece.replace('stamps', 'stamp')}`);
    }
    const P = S.G.player;
    if (P.hp < P.maxHp * 0.3 && S.time > (L.badAt || 0) && S.alive('boss')) {
      L.badAt = S.time + 30;
      if (!loyal(S)) next('grand_bad');
      else if (!L.asked) {
        L.asked = true;
        S.bark(...T.grand_bad[0]);
      }
      kettle(S);
    }
    return !!L.over;
  });
}

/** Everybody in the room can tell when it breathes: the lamps go down with it, everything loose goes toward it, and its lungs light up. */
function breath(S, L, what) {
  const { fx } = S.G;
  const g = L.organ;
  const c = { x: g.pos.x, y: g.pos.y + 3, z: g.pos.z };
  if (what === 'inhale') {
    L.house.to(0.5, 1.5);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.4;
      const from = { x: c.x + Math.sin(a) * 9, y: c.y - 1.6 + (i % 3), z: c.z + Math.cos(a) * 9 };
      fx.emitter(i % 2 ? 'paper' : 'dust', from, { x: -Math.sin(a), y: 0.12, z: -Math.cos(a) }, { rate: i % 2 ? 5 : 16, sec: 1.6, reach: 9 });
    }
  } else if (what === 'open') {
    L.house.to(0.7, 0.4);
    const at = g.weakPoint(LUNG_AT);
    if (at) L.flash(at.x, at.y, at.z, 0xffa24a, 14, 13, 5);
  } else if (what === 'shut' || what === 'burst') L.house.to(1, 0.5);
  if (what === 'burst') L.screens.topple(g.pos, 6.5);
}

/** Tea and rounds, on every tier, at the start of each part of it. More of both on the Graveyard shift. */
const PANTRY = [
  ['tea', -11.4, 1.35, -1.6],
  ['ammo', 11.6, 1.35, -1.2],
  ['shells', -14.6, 2.7, 1.8],
  ['tea', 15.2, 2.7, 1.2],
  ['bell', 3.4, 2.7, 6.4],
  ['ammo', -3.2, 1.35, 1.6],
  ['reed', -2.4, 4.05, 17],
];
function restock(S) {
  const { G } = S;
  const n = G.save.data.difficulty === 2 ? PANTRY.length : 5;
  for (const [kind, x, y, z] of PANTRY.slice(0, n)) spawnPickup(G, { x, y, z }, kind);
}

/** Somebody has put the kettle on. When you are badly hurt there is a mug a few steps away, and you can hear where. */
function kettle(S) {
  const { G } = S;
  const { pos, yaw } = G.player;
  let best = null;
  let least = 1e9;
  for (const [, x, y, z] of PANTRY) {
    const d = Math.hypot(x - pos.x, z - pos.z);
    const ahead = (-Math.sin(yaw) * (x - pos.x) - Math.cos(yaw) * (z - pos.z)) / (d || 1);
    const worse = Math.abs(d - 7) + (ahead > 0.4 ? 14 : 0); // not in front of your eyes
    if (worse < least) [best, least] = [{ x, y, z }, worse];
  }
  spawnPickup(G, best, 'tea');
  S.sound('kettle', { ...best, y: best.y + 1 }, { range: 45, vol: 0.6 });
}

// ---- the Grand ----------------------------------------------------------------------------------------------------------------------
/** On its feet, with n lungs gone, whether it has walked there or the shift has begun again at a checkpoint. */
function grand(S, L, n) {
  const g = L.organ;
  if (g.folded && !g.called) g.wake(n);
  if (!S.groups.has('boss')) S.groups.set('boss', [g]);
  g.body.farAt = 10.5;
  if (n) L.house.set(1);
  if (!L.heard) listen(S, L);
  L.heard = true;
  return g;
}
const burst = (S, L, n) => S.until(() => L.organ.movement >= n || L.organ.beaten);
/** The marker is on the lung that is open and nearest to you. While they are shut it is on the whole of it. */
const aim = (L) => () => {
  const g = L.organ;
  return g.weakPoint(LUNG_AT) || LUNG_AT.set(g.pos.x, g.pos.y + 4.4, g.pos.z);
};
const LUNG_AT = new THREE.Vector3();
const NOTES = ['Its lungs open when it breathes', 'The other two are on its sides. It turns to breathe', 'One left. It opens when he stops playing'];
const goal = (S, L, n) => S.objective(GO.dissent, aim(L), { kind: 'fight', up: 0, note: NOTES[n], sound: !n });

// ---- the Rest --------------------------------------------------------------------------------------------------------------------------
function rest(S, L, n, at = 'stage') {
  let r = L.rest;
  if (!r && n) L.house.set(0.9);
  if (!r || r.down) {
    [r] = S.spawn('boss', [['rest', at, { hold: 26, calls: true, helpers: ['b.wing.port', 'b.wing.starboard', 'b.stage.port'] }]]);
    L.rest = r;
    for (let i = 0; i < n; i++) {
      r.seals[i] = 0;
      r.body.hideSeal?.(i);
    }
    r.hp = r.seals.reduce((a, c) => a + c, 0);
    r.body.farAt = 9;
  }
  if (!L.heard) listen(S, L);
  L.heard = true;
  return r;
}
const seals = (S, L, n) => S.until(() => L.rest.left <= n || L.rest.down);
const chase = (S, L) =>
  S.objective(GO.loyal, () => ({ x: L.rest.pos.x, y: L.rest.pos.y + 1.6, z: L.rest.pos.z }), { kind: 'fight', up: 1.6, note: 'Only the wax seals hold it together' }); // prettier-ignore

export const consoleBeats = [
  {
    id: 'console',
    at: 'sill',
    async run(S, L) {
      const { G } = S;
      const P = G.player;
      const bad = loyal(S);
      L.clock.window(560, 330);
      S.music('bridge');
      await S.reach({ x: 0, y: Y, z: 31.4 }, { text: 'Go in', r: 2.2 });
      if (L.cobb) await S.talk(on(S, 'door'));
      await S.reach('carpet', { text: 'Go in', r: 2.6 });
      S.done();
      L.clock.hush = true;
      await S.talk(on(S, 'console'));
      L.clock.hush = false;
      if (bad) return void (await arrival(S, L));
      S.objective(GO.dissent, 'b.strike');
      await S.until(() => P.pos.y < 2.2);
      const g = L.organ;
      // he pulls out the stops, from the left, one after another, all of them
      for (let i = 0; i < 9; i++) S.wait(0.35 * i + 0.4).then(() => S.sound('stop', g.pos, { rate: 0.8 + i * 0.05, range: 60 }));
      const [a, b, c, d] = T.console_grand;
      await S.say(...a);
      S.music('silence');
      S.say(...b);
      await S.wait(1.6);
      g.called = true;
      L.house.to(0.3, 1.2);
      await S.until(() => g.up);
      L.house.to(1, 2.5); // he has always played to a lit house
      S.music('boss');
      S.say(...c);
      S.say(...d);
      L.obuya?.goToMark({ x: -1.6, y: 1.35, z: 2.4, yaw: 0 }, { run: true, do: 'hide' });
      await S.until(() => !g.folded);
      grand(S, L, 0);
      goal(S, L, 0);
      restock(S);
      await burst(S, L, 1);
    },
    skip() {},
  },
  {
    id: 'console_2',
    at: 'b.landing',
    async run(S, L) {
      L.clock.window(420, 200);
      S.music(loyal(S) ? 'bridge' : 'boss'); // on the second road he plays all through it, and does not look round
      if (loyal(S)) {
        rest(S, L, 2);
        chase(S, L);
        restock(S);
        return void (await seals(S, L, 1));
      }
      grand(S, L, 1);
      goal(S, L, 1);
      restock(S);
      await burst(S, L, 2);
    },
    skip() {},
  },
  {
    id: 'console_3',
    at: 'b.landing',
    async run(S, L) {
      L.clock.window(240, 100);
      if (loyal(S)) {
        S.music('bridge');
        rest(S, L, 4);
        chase(S, L);
        restock(S);
        await S.until(() => L.rest.down);
        S.done();
        L.over = true;
        await S.wait(1.5);
        await S.talk(T.console_rest_done);
        return;
      }
      grand(S, L, 2);
      S.music('silence'); // from here on he is playing the tune, and nothing else is
      goal(S, L, 2);
      restock(S);
      await S.until(() => L.organ.beaten);
      S.done();
      L.over = true;
      L.house.to(0.62, 9);
      const t0 = S.time;
      await S.until(() => L.organ.settled || S.time > t0 + 32);
      await S.talk(T.console_grand_done);
    },
    skip(S, L) {
      L.over = true;
      gone(S, L);
    },
  },
];

/** What is left of it when the shift begins again at the desk. */
function gone(S, L) {
  if (loyal(S)) return;
  L.organ.settle();
}

/** The house lights go down, a row at a time. When they come up again there is somebody else on the stage. */
async function arrival(S, L) {
  const { G } = S;
  S.objective('Put your hand on the desk', 'b.strike');
  await S.until(() => G.player.pos.y < 3.2);
  S.sound('quiet_chime', { x: 0, y: 6, z: -26 }, { range: 90 });
  await S.wait(1);
  for (const [i, k] of [0.5, 0.28, 0.12, 0.03].entries()) {
    S.sound('switch', { x: 0, y: 11, z: 20 - i * 13 }, { range: 80, vol: 0.9, rate: 0.8 });
    S.sound('power_down', { x: 0, y: 11, z: 20 - i * 13 }, { range: 80, vol: 0.35, rate: 1.2 });
    L.house.to(k, 0.18);
    await S.wait(0.62);
  }
  const said = S.talk(T.console_rest);
  const [x, z] = CURTAIN;
  for (let i = 0; i < 9; i++)
    S.wait(i * 0.7).then(() => G.fx.smoke({ x: x + i * 1.4, y: 0.4, z: z + Math.sin(i * 2) }, { n: 6, size: 2.4, soft: true, life: 6, color: 0x7f8fc6, alpha: 0.4 })); // prettier-ignore
  await S.wait(1.2);
  const r = rest(S, L, 0, { x, y: 0, z, yaw: -PI / 2 });
  along(r);
  chase(S, L);
  restock(S);
  // it walks in front of the window, and that is all there is to see of it
  const t0 = S.time;
  await S.until(() => r.pos.x > -3.4 || S.time > t0 + 10 || r.left < 5);
  S.sound('lamp_on', { x: 0, y: 12, z: 0 }, { range: 90, vol: 0.9, rate: 0.7 });
  L.house.to(0.9, 3.5);
  await said;
  await seals(S, L, 3);
}
/** Behind the curtain on the left of the window, and from there along the glass to the middle of it, looking at nobody. Then it turns. */
const CURTAIN = [-11.2, -24.6];
function along(r) {
  const { arrive } = r;
  r.arrive = function* () {
    yield* r.go({ x: -0.5, y: 0, z: -24.1 }, { near: 0.7, sec: 13 });
    yield 0.8;
    r.hushAt = r.t + 9; // a few steps toward you first
    yield* arrive.call(r);
  };
}
export { DESK, chatter };

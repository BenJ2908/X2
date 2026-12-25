// Everyone who would rather you were not here. spawnEnemy() makes one; the table says what they are like; brains/ is how they
// behave, and brains/mind.js is what they know between them.
//
//   spawnEnemy(G, kind, mark, o) -> Enemy          mark: a name, or { x, y, z, yaw }
//     group       name for S.alive / S.clear, and for who fights as a line
//     drop        metres: falls in from that height          from      mark it walks (runs) in from, or 'breach': the mark is
//                 inside the mouth of a boring head, and it climbs out before it does anything else
//     patrol      [marks or {at, wait, clip}] rounds it walks until something happens; patrolBack: true to go there and back
//     asleep      true, or the name of a clip such as 'sit'  chat      key shared by people who stand and talk; lines: [[n, text], …]
//     alert       true: fights at once (the default, unless it has rounds, a nap or a chat). false: stands about at first
//     hold        true, metres, or a mark (r on it): stays near there      cover   mark: the first thing it hides behind is there
//     hp shield silent look who name team lamp clip         keep: true keeps the body if it is knocked out
//     arrest      vergers tell you to stand still before they do anything else (event arrest { actor }). In a level with L.custody
//                 (world/custody.js) somebody who does stand still is taken there; without it, it is only a warning
//     beside      an enemy: walks wherever that one walks, a step behind (its rounds are the other's)
//     drops       false: leaves nothing behind               onDown(e, hit)
//     barks       { event: [lines] }: what this one says instead of the usual shouts, for people with a name. An event that is not
//                 in it stays unsaid. Lines are texts or [who, text]
//     duel        an officer who fights alone and yields (Captain Stroud in Watch 8):
//                   S.spawn('duel', [['officer', 'stroud', { duel: true, look: 'stroud', who: 'stroud', name: 'Captain Stroud',
//                     barks: { idle: T.stroud_hard_idle } }]]);
//                   await S.clear('duel');              // or await S.event('yield')
//                 She salutes first, uses cover, comes round your side now and then, throws two flashes. It takes four touches, as in
//                 fencing (hp: 600 in all): after each she says the next idle line, breaks off and cannot be hurt until she is behind
//                 something else (event touch { actor, n }). After the fourth she lowers the gun, says a yield line if there is one and
//                 stays standing there: never knocked out, S.clear and S.alive count her as done, nothing can hurt her, and G.events
//                 emits yield { actor }. Pose her after that with actor.pose('sit', { loop: true })
//   e.send({ at: mark, wait, clip, run, line, there(), done() })   an errand for somebody calm (the kettle, a lamp); false if it cannot
//   e.walk(marks)               sets off on a round from now on, as with patrol
//   e.forget()                  back at its post as if nothing had happened     L.mind.standDown('verger')   the same for all of them
//   e.setTarget(actorOrPlayer | null)   fight that one     e.spot()  has seen the foe     e.retire()  leaves the fight
//   e.state     arriving | unaware | curious | searching | fighting        e.aware 0..1
//   G.events    noticed { actor, level }   spotted { actor, target }   calmed { actor }   takedown { actor }   alarm { actor, at }
//               touch { actor, n }   yield { actor }   arrest { actor }   alarm-over   boss { actor, name, what, … }   silence on   clamped { actor }   shield-broken { actor }
import { Hush } from './brains/hush.js';
import { Verger, Officer } from './brains/verger.js';
import { DUEL, Duel } from './brains/duel.js';
import { Muffler } from './brains/muffler.js';
import { Stopper } from './brains/stopper.js';
import { Tick } from './brains/tick.js';
import { Damper } from './brains/damper.js';
import { Timpanist } from './brains/timpanist.js';
import { Metronome } from './brains/metronome.js';
import { Grand } from './brains/grand.js';
import { Rest } from './brains/rest.js';
import { markOf } from './brains/enemy.js';
import { tellsFor } from './brains/tells.js';
import { makeBody } from './bodies.js';

/**
 * near / want / far   distances it likes to keep         soldier  takes orders from the squad
 * pairs, drilled      works in twos, falls into line     sleeper  a key from behind puts it down at once
 * poise               damage in one go that staggers it  charge   what it throws (hazards.throwCharge)
 * gun                 { kind, dmg, volley: dmg when fired by numbers, speed, gap, burst:[a,b], mag, ready: seconds of warning before it fires, glint }
 */
export const KINDS = {
  hush: {
    brain: Hush,
    name: 'Hush',
    team: 'quiet',
    hp: 60,
    walk: 1.55,
    run: 5.1,
    near: 6.5,
    want: 11,
    far: 21,
    poise: 42,
    stun: 0.5,
    soldier: true,
    pairs: true,
    sleeper: true,
    lobs: 1,
    charge: { r: 3.3, dmg: 38, push: 7 },
    gun: { kind: 'hush', dmg: 10, speed: 36, gap: 0.14, burst: [3, 4], mag: 12, ready: 0.46, glint: 0.32 },
  },
  verger: {
    brain: Verger,
    name: 'Verger',
    team: 'verger',
    hp: 90,
    walk: 1.6,
    run: 4.9,
    near: 7,
    want: 11,
    far: 22,
    poise: 44,
    soldier: true,
    drilled: true,
    sleeper: true,
    gun: { kind: 'verger', dmg: 12, volley: 17, speed: 40, gap: 0.34, burst: [1, 2], mag: 8, ready: 0.6, glint: 0.34 },
  },
  officer: {
    brain: Officer,
    name: 'Verger Sergeant',
    team: 'verger',
    hp: 115,
    walk: 1.6,
    run: 4.9,
    near: 10,
    want: 15,
    far: 27,
    poise: 60,
    soldier: true,
    flanks: false,
    sleeper: true,
    flashes: 3,
    gun: { kind: 'officer', dmg: 15, speed: 46, gap: 0.42, burst: [2, 2], mag: 8, ready: 0.62, glint: 0.38 },
  },
  muffler: {
    brain: Muffler,
    name: 'Muffler',
    team: 'quiet',
    hp: 230,
    shield: 260,
    radius: 0.52,
    height: 2,
    walk: 1.75,
    run: 2.7,
    turn: 4.2,
    accel: 6,
    poise: 120,
    sleeper: true,
    gun: { kind: 'muffler', heavy: true },
  },
  stopper: {
    brain: Stopper,
    name: 'Stopper',
    team: 'quiet',
    hp: 55,
    walk: 1.5,
    run: 4.3,
    near: 14,
    want: 26,
    far: 48,
    sight: 40,
    poise: 16,
    stun: 0.8,
    sleeper: true,
    gun: { kind: 'stopper', dmg: 40, speed: 130, ready: 1.75, heavy: true, sound: 'stopper' },
  },
  tick: {
    brain: Tick,
    name: 'Tick',
    team: 'quiet',
    hp: 18,
    radius: 0.3,
    height: 0.5,
    walk: 2.2,
    run: 5.4,
    turn: 14,
    accel: 12,
    held: null,
    poise: 8,
    machine: true,
    downSound: 'tick_break',
  },
  damper: {
    brain: Damper,
    name: 'Damper',
    team: 'quiet',
    hp: 150,
    radius: 0.62,
    height: 2.4,
    walk: 1.35,
    run: 1.35,
    turn: 3,
    accel: 4,
    held: null,
    poise: 400,
    machine: true,
    downSound: 'damper_break',
  },
  timpanist: {
    brain: Timpanist,
    name: 'Timpanist',
    team: 'verger',
    hp: 270,
    radius: 0.55,
    height: 2.05,
    walk: 1.5,
    run: 2.4,
    turn: 4,
    accel: 6,
    held: 'mortar',
    poise: 130,
    gun: { kind: 'mortar', heavy: true },
  },
  metronome: {
    brain: Metronome,
    name: 'Metronome',
    team: 'verger',
    hp: 210,
    radius: 0.5,
    height: 2.3,
    walk: 1.4,
    run: 2,
    turn: 4,
    accel: 5,
    held: null,
    poise: 90,
    machine: true,
    downSound: 'metronome_break',
    gun: { kind: 'metronome', dmg: 13, speed: 23 },
  },
  grand: {
    brain: Grand,
    name: 'The Grand',
    team: 'verger',
    hp: 1,
    chestHp: 380,
    radius: 1.5,
    height: 6.4,
    walk: 1.6,
    run: 1.6,
    turn: 1.5,
    accel: 3,
    held: null,
    machine: true,
    solid: true,
    boss: true,
    downSound: 'grand_fall',
    gun: { kind: 'grand', heavy: true },
  },
  rest: {
    brain: Rest,
    name: 'The Rest',
    team: 'quiet',
    hp: 1,
    sealHp: 240,
    radius: 1.05,
    height: 4.4,
    walk: 1.25,
    run: 1.25,
    turn: 1.8,
    accel: 3,
    held: null,
    machine: true,
    solid: true,
    boss: true,
    downSound: 'rest_fall',
  },
};

/** Put somebody in the level. See the top of this file. */
export function spawnEnemy(G, kind, mark, o = {}) {
  const spec = KINDS[kind];
  if (!spec) throw new Error(`spawnEnemy: no kind "${kind}"`);
  const m = markOf(G, mark);
  if (!m) throw new Error(`spawnEnemy: ${kind} needs somewhere to stand`);
  if (o.duel) return G.level.addActor(new Duel(G, kind, m, o, { ...spec, ...DUEL }));
  return G.level.addActor(new spec.brain(G, kind, m, o, spec));
}

/**
 * For G.warmers: every warning light, and one of each kind the level says it will use (`enemies: ['hush', 'tick']` in its
 * definition), so that nothing has to be modelled or compiled in the middle of a fight.
 */
export function warmEnemies(G, L) {
  const out = [tellsFor(G).root];
  for (const kind of L.def.enemies || []) {
    const s = KINDS[kind];
    if (!s) throw new Error(`Level ${L.id}: no enemy kind "${kind}"`);
    const b = makeBody(G, s.look || kind, { team: s.team });
    b.setHeld?.(s.held === undefined ? kind : s.held);
    out.push(b.root);
  }
  return out;
}

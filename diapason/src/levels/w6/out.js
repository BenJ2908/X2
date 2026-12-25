// The dissenting road: out by the way you came, with somebody who built it and has never seen it from this side.
import T from '../../story/lines/w6.js';
import { HATCH, SHAFT } from './map.js';
import { rearm } from './arms.js';
import { her } from './cell.js';
import { errand } from './play.js';
import { quietly } from './stage.js';
import { spawnPickup } from '../../actors/pickups.js';

const taken = (S, L) => (S.G.save.data.path ??= 'dissent') === 'dissent' && L.w6;
const WALK = 'Walk her out.';

/** What was sent down under the soup. Does nothing if you have it. */
export async function yourThings(S, L) {
  if (S.G.weapons.list.length > 1) return;
  L.w6.under.off = true; // one thing at a time: the note under the cloth has had its day
  await S.use({ at: L.w6.under.pos, label: 'Take your guns', text: 'Get your things. They came down with the soup.', reach: 2.1, cone: 0.5, thru: true, sound: 'cloth', goal: { up: 0.7 } }); // prettier-ignore
  rearm(S);
}

const NEAR = { near: 2.1, far: 7 };

export const out = {
  id: 'out',
  at: 'out',
  skip(S, L) {
    if (S.G.save.data.path !== 'dissent') return;
    const D = L.w6;
    D.free(true);
    for (const d of [D.doors.east, D.doors.spoke]) {
      d.locked = false;
      d.set(1);
    }
    her(S, L).warp('sillmid').follow(true, NEAR);
  },
  async run(S, L) {
    const D = taken(S, L);
    if (!D) return;
    const P = S.G.player;
    L.custody.off = true; // that was for a visitor. From here on, knocked out is knocked out
    const she = her(S, L, 'h_near');
    D.free(false);
    D.doors.east.locked = D.doors.spoke.locked = true;
    if (!L.F.wound) D.lift(0); // let down while nobody is there to see it, so that nobody strolls into the lobby early
    D.awake = [];
    S.G.combat.setHostile('verger', 'player', true);
    she.follow(true, NEAR);
    await yourThings(S, L);
    void remarks(S, P);
    void minder(S, L, she);
    // the first of hers
    await S.reach({ x: 9, y: 0, z: 0.5 }, { text: WALK, r: 1.5 });
    await together(S, she);
    await led(D, async () => {
      she.goToMark('e_sing');
      await S.talk(T.out_door);
      await sing(S, she, D.doors.east);
    });
    she.follow(true, NEAR);
    await cardPlayers(S, L, she);
    await lodger(S, L);
    await bolted(S, L, she);
    await S.reach({ x: 0, y: 0, z: 15.4 }, { text: WALK, r: 1.5 });
    // the threshold, from the other side
    S.done();
    await together(S, she);
    D.led = true;
    await she.goToMark('s_wall', { near: 0.2 });
    await S.say(...T.out_hum[0]);
    S.G.audio.ambience('offices', 3);
    await S.talk(T.out_hum.slice(1));
    S.G.audio.ambience(null, 2);
  },
};
/** She walks when you walk, so mostly she is there. If you ran, you wait: the doors are hers. */
async function together(S, she, d = 4.6) {
  const P = S.G.player;
  const t = S.time;
  await S.until(() => she.pos.distanceTo(P.pos) < d || S.time - t > 14);
}
/** While she is doing something of her own, nobody sends her behind a corner. */
async function led(D, fn) {
  D.led = true;
  await fn();
  D.led = false;
}
/** If there is trouble she stays out of the way of it, and comes along again when it is over. */
async function minder(S, L, she) {
  const D = L.w6;
  const P = S.G.player;
  const trouble = () => L.actors.some((a) => a.team === 'verger' && a.state === 'fighting' && !a.down && !a.dead && a.pos.distanceTo(P.pos) < 24);
  let n = 0;
  while (S.beat === 'out') {
    await S.until(() => (trouble() && !D.led) || S.beat !== 'out');
    if (S.beat !== 'out') return;
    she.follow(false);
    she.set('hide');
    await S.until(() => !trouble());
    await S.wait(1);
    if (S.beat !== 'out') return;
    she.set('idle');
    if (!D.led) she.follow(true, NEAR);
    if (T.out_after[n]) S.bark(...T.out_after[n++]);
  }
}
const calm = (men) => men.every((e) => e.state === 'unaware' && !e.down && !e.dead);

/** The spoke has been bolted, so the way out is through the guard room. She can hear a kettle, and what note it is. */
async function cardPlayers(S, L, she) {
  const D = L.w6;
  const P = S.G.player;
  const men = sittingUp(S, L);
  D.awake.push(...men);
  await S.reach({ x: 13.4, y: 0, z: 4.6 }, { text: WALK, r: 1.1 }); // round the corner: nobody at the table can see this far
  const quiet = () => calm(men);
  await Promise.race([together(S, she), S.until(() => !quiet())]);
  if (quiet())
    await led(D, async () => {
      she.goToMark('b_ear');
      await Promise.race([S.talk(T.out_cards), S.until(() => !quiet())]);
      if (!quiet()) return S.G.talk.reset();
      note(S, she);
      await S.wait(0.8);
      D.kettle.whistle(false);
      await S.wait(1.1);
      errand(men[0], { at: 'kettle', wait: 16, line: T.out_kettle[0], there: () => D.kettle.stop() });
      await S.wait(1.3);
      errand(men[1], { at: 'mug', wait: 16, line: T.out_kettle[1] });
      await Promise.race([S.until(() => !quiet() || men.every((e) => e.pos.z > 2.4)), S.wait(14)]);
      if (quiet()) S.bark(...T.out_now[0]);
    });
  she.follow(true, NEAR);
  S.objective(WALK, { x: 24.6, y: 0, z: -4.6 });
  await S.until(() => P.pos.x > 23.4);
}
/** The two at the table and the sergeant, who has not moved. */
function sittingUp(S, L) {
  const { seats } = L.F.cards;
  const at = (i) => ({ x: seats[i].x, y: 0, z: seats[i].z, yaw: seats[i].ry + Math.PI });
  const men = S.spawn('cards', [
    ['verger', at(0), { clip: 'sit', chat: 'cards', lines: [T.cards] }],
    ['verger', at(1), { clip: 'sit', chat: 'cards' }],
  ]);
  const pruett = S.npc('pruett', { ...L.F.pruett }, { do: 'sit', alert: 'stay', glance: false });
  pruett.body.eyes?.(0);
  if (S.flag('cap')) L.w6.wear(pruett);
  return men;
}
/** A 8 hums on Sundays. */
async function lodger(S, L) {
  const D = L.w6;
  const P = S.G.player;
  await S.reach({ x: 20.6, y: 0, z: 13 }, { text: WALK, r: 1.8 });
  if (L.actors.some((a) => a.state === 'fighting' && !a.down && a.pos.distanceTo(P.pos) < 20)) return;
  D.lodger?.goToMark({ x: 20, y: 0, z: 15.6 }, { near: 0.2 });
  await S.talk(T.out_lodger, { unless: () => P.pos.x < 14 });
}
/** Two of them unbolt the spoke, with lamps. She has been looking forward to this. */
async function bolted(S, L, she) {
  const D = L.w6;
  const P = S.G.player;
  await S.reach({ x: 13, y: 0, z: 13 }, { text: WALK, r: 1.8 });
  const door = D.doors.spoke;
  S.sound('latch', { x: 0, y: 1.2, z: 11.2 }, { range: 30 });
  const men = S.spawn('pair', [
    ['verger', { x: 0.2, y: 0, z: 9.4, yaw: Math.PI }, { patrol: ['sp_out', 'sp_w'], lamp: true, pace: 1.2 }],
    ['verger', { x: -0.8, y: 0, z: 8.7, yaw: Math.PI }, { patrol: ['sp_out2', 'sp_w2'], lamp: true, pace: 1.1 }],
  ]);
  D.awake.push(...men);
  await led(D, async () => {
    she.goToMark({ x: Math.min(22, P.pos.x + 1.5), y: 0, z: 13.9 });
    S.done();
    S.bark(...T.out_bolt[0]);
    await S.wait(1.2);
    door.locked = false;
    door.swing(door._side(men[0].pos), true);
    door.shutAt = 1e9;
    await Promise.race([S.talk(T.out_lamps), S.until(() => !calm(men) || men[0].pos.z > 12.2)]);
    S.hush?.();
    note(S, she);
    await S.wait(0.75);
    burst(S, L, 'as', LAMPS_A, 0.5);
    dazzle(S, men, 2.6);
    await S.wait(1.3);
    S.talk(T.out_lamps_after);
    S.hint('They cannot see a thing for a while. Go past them on the foam, or see to them.', 7);
    await S.wait(1.4);
    men.forEach((e, i) => e.state === 'unaware' && e.send({ at: i ? 'sp_w2' : 'sp_w', wait: 16, clip: 'look' }));
  });
  she.follow(true, NEAR);
}
const LAMPS_A = [-25.1, -11.6, 0, 11.4, 25.1].map((x) => ({ x, y: 2.75, z: 13.1 }));

/** One small note, and whatever is tuned to it lets go. */
async function sing(S, she, door) {
  she.play('look');
  await S.wait(0.4);
  note(S, she);
  await S.wait(0.9);
  door.locked = false;
  door.swing(door._side(she.pos), true);
  door.shutAt = 1e9;
  await S.wait(0.8);
}
function note(S, she) {
  she.play('look');
  S.sound('sing_note', she.pos);
  S.G.fx?.ring?.({ x: she.pos.x, y: 1.3, z: she.pos.z }, { r: 3, color: 0xe8c66a, life: 0.9 });
}
/** Every lamp in a room at once. A little light is left: the filaments take a while to believe it. */
function burst(S, L, cell, lamps, left) {
  const P = S.G.player;
  lamps.sort((a, b) => P.pos.distanceTo(a) - P.pos.distanceTo(b));
  lamps.forEach((p, i) =>
    L.w6.after(i * 0.09, () => {
      S.G.fx.burst('glass', p);
      if (i < 3) S.sound('glass_break', p, { range: 40 });
    }),
  );
  S.power(cell, left);
}
function dazzle(S, men, sec) {
  for (const e of men) {
    if (e.down || e.dead) continue;
    e.aware = 0;
    e.stagger(sec);
  }
}
/** One at a time, as there is something to say it about. */
async function remarks(S, P) {
  let still = 0;
  let loud = 0;
  let was = S.time;
  const clock = () => {
    const dt = S.time - was;
    was = S.time;
    still = P.speed < 0.3 ? still + dt : 0;
    loud = P._res.surf === 'metal' && P.speed > 2.4 ? loud + dt : Math.max(0, loud - dt);
  };
  const when = [
    () => P.pos.z > 4.6,
    () => P.pos.x > 5.8 && P.pos.z < 5.6,
    () => loud > 0.9,
    () => P.pos.x > 11.9,
    () => P.pos.x > 23 && (still > 2.2 || P.pos.z > 6),
  ];
  for (let i = 0; i < when.length; i++) {
    await S.until(() => (clock(), when[i]() && !S.G.talk.now));
    await S.say(...T.out_walk[i]);
  }
}

// ---- the lobby ------------------------------------------------------------------------------------------------------------------
export const lobby = {
  id: 'lobby',
  at: 'lobby',
  skip() {},
  async run(S, L) {
    const D = taken(S, L);
    if (!D) return;
    const { G } = S;
    const P = G.player;
    L.custody.off = true;
    const she = her(S, L, 'sillmid');
    she.follow(true, { near: 1.8, far: 5 });
    const front = L.doors.get('front');
    front.locked = front.kept = false;
    front.force?.(false);
    G.combat.setHostile('verger', 'player', false);
    S.spawn('line', [
      ['officer', 'l_officer', { alert: false }],
      ['verger', 'l_1', { alert: false }],
      ['verger', 'l_2', { alert: false }],
      ['verger', 'l_3', { alert: false }],
      ['verger', 'l_5', { alert: false }],
      ['timpanist', 'l_drum', { alert: false }],
    ]);
    const two = [S.npc('cobb', 'l_cobb', { alert: 'stay', held: 'verger' }), S.npc('lightowler', 'l_light', { alert: 'stay', held: 'verger' })];
    for (const [kind, x, z] of [
      ['tea', -3.1, 21.2],
      ['tea', 3.3, 21.2],
      ['tea', -6.9, 24.4],
      ['clapper', 1.9, 23.2],
      ['carbine', -1.9, 23.2],
      ['carbine', 6.9, 24.4],
    ])
      spawnPickup(G, { x, y: 0.02, z }, kind);
    await windUp(S, L);
    S.objective(WALK, { x: 0, y: 0, z: 19.4 });
    await S.until(() => P.pos.z > 18.2);
    S.done();
    const shots = G.save.data.stats?.shots || 0;
    await Promise.race([S.talk(T.out_lobby), S.until(() => (G.save.data.stats?.shots || 0) > shots)]);
    void walkOff(S, two, front);
    she.follow(false);
    void she.goToMark('l_under', { run: true, do: 'hide' });
    S.music('fight');
    S.alert('amber');
    G.combat.setHostile('verger', 'player', true);
    for (const e of S.groups.get('line')) e.spot();
    void comments(S);
    void help(S, L);
    const late = S.until(() => S.alive('line') <= 1).then(() => secondWave(S, L, front));
    S.objective('Clear the lobby.', () => near(S, P), { kind: 'fight', up: 2.1 });
    await late;
    const last = await lastOne(S);
    S.done();
    S.music('calm');
    S.alert('green');
    if (last) await letGo(S, last, front);
    await homeward(S, L, she);
  },
};
/** The shutter has been let down. It goes up as slowly as you turn it, boots first. */
async function windUp(S, L) {
  const D = L.w6;
  const P = S.G.player;
  const through = () => P.pos.z > 18.9; // on the far side of it, however they did that: the wheel is no use to them there
  if (L.F.wound || through()) return D.shutter(false); // a restart keeps the building, and it has been wound up once
  L.F.wound = true;
  D.shutter(true);
  S.objective(WALK, D.wind.use.pos, { kind: 'use' });
  const talk = S.until(() => D.wind.k > 0.12).then(() => S.talk(T.out_shutter));
  await S.until(() => D.wind.done || through());
  D.shutter(false);
  S.done();
  if (D.wind.done) await talk;
}
/** The telephone rings, she answers it, and they send some help. Whoever was left awake on the way comes in at the back. */
async function secondWave(S, L, front) {
  const { G } = S;
  const D = L.w6;
  const P = G.player;
  const desk = { x: 0.6, y: 1.1, z: 24.6 };
  const ring = G.audio.loop('desk', 'telephone', desk, { gain: 1 });
  await S.wait(2.4);
  ring?.stop?.(0.05);
  S.sound('telephone_up', desk);
  await S.talk(T.out_phone);
  front.force(true);
  const down = (...list) =>
    S.spawn(
      'late',
      list.map(([kind, at], i) => [kind, at, { from: i % 2 ? 'l_stairs2' : 'l_stairs' }]),
    );
  down(['officer', 'l_officer'], ['verger', 'l_1']);
  await S.wait(3);
  down(['verger', 'l_3']);
  const awake = (D.awake || []).filter((e) => !e.down && !e.dead).length;
  if (awake) {
    await S.wait(5);
    S.bark(...T.out_behind[0]);
    await S.wait(1.6);
    S.spawn(
      'late',
      ['l_n1', 'l_n2'].slice(0, awake).map((at, i) => ['verger', at, { from: i ? 'first' : 'sillmid' }]),
    );
  }
  // the rest of it, once there is room
  const t = S.time;
  await S.until(() => S.alive('late') <= 2 || S.time - t > 16);
  S.bark(...T.out_drum[0]);
  await S.wait(1.5);
  down(['verger', 'l_2'], ['timpanist', 'l_drum'], ['verger', 'l_5']);
  await S.wait(2);
  // it does not open by itself, so it stays open for as long as anybody is out on the landing, whichever side they are on
  S.until(() => {
    const out = P.pos.z > 31.2 || standing(S).some((e) => e.pos.z > 31.2);
    if (out !== !!front.forced && !front.kept) front.force(out ? true : null);
    return S.beat !== 'lobby';
  });
}
const GROUPS = ['line', 'late', 'last'];
const standing = (S) => GROUPS.flatMap((g) => S.groups.get(g) || []).filter((e) => !e.dead && !e.down);
function near(S, P) {
  const l = standing(S);
  if (l.length > 3) return null;
  return l.sort((a, b) => a.pos.distanceTo(P.pos) - b.pos.distanceTo(P.pos))[0]?.pos;
}
/** Lightowler has a question, and takes it upstairs. Cobb goes after him, in case it is catching. */
async function walkOff(S, [cobb, light], front) {
  light.hold(null);
  front.force?.(true);
  void light.leave('l_stairs', { run: false });
  await S.wait(1.2);
  await cobb.leave('l_stairs2', { run: true });
}
/** Once, when it is going badly: the lamps again. */
async function help(S, L) {
  const P = S.G.player;
  await S.until(() => S.goal?.kind === 'fight' && !P.dead && P.hp + (P.shield || 0) < 62);
  S.bark(...T.out_help[0]);
  S.sound('sing_note', L.w6.her.pos);
  await S.wait(0.8);
  burst(S, L, 'lobby', [[-4.6, 21.6], [4.6, 21.6], [-4.6, 28], [4.6, 28], [0, 24.6]].map(([x, z]) => ({ x, y: 3.7, z })), 0.62); // prettier-ignore
  for (const g of GROUPS) dazzle(S, S.groups.get(g) || [], 3);
}
async function comments(S) {
  for (const l of T.out_fight) {
    await S.wait(11);
    if (S.goal?.kind !== 'fight') return;
    S.bark(...l);
  }
}
/** The last Verger has had enough. If the last one standing is the drummer, somebody late comes down to give up instead. */
async function lastOne(S) {
  await S.until(() => standing(S).length <= 1);
  let e = standing(S)[0];
  if (e?.kind !== 'verger') {
    await S.until(() => !standing(S).length);
    await S.wait(1.6);
    keepOpen(S.L.doors.get('front'));
    [e] = S.spawn('last', [['verger', 'l_4', { from: 'l_stairs', alert: false }]]);
    await S.wait(2.6);
  }
  if (e.down || e.dead) return null;
  S.G.combat.setHostile('verger', 'player', false);
  for (const s of S.G.combat.shots) if (s.by === e) s.life = 0;
  e.who = 'verger';
  e.hp = 1; // he means it
  e.job.start('yield', onHisKnees(e, S.G.player));
  return e;
}
/** Open, and nobody shuts it again. */
function keepOpen(door) {
  door.kept = true;
  door.force(true);
}
function* onHisKnees(e, P) {
  e.stop();
  e.leaveSpot?.();
  e.aiming = e.watch = false;
  e.crouch = 0;
  e.body.setHeld?.(null);
  e.face(P.pos);
  e.pose('kneel', { loop: true });
  yield 1e9;
}
async function letGo(S, e, front) {
  const { G } = S;
  keepOpen(front);
  S.objective('Let him go. Or do not.', () => e.pos, { up: 1.6 });
  quietly(S, () => e.pos, 'reach');
  await S.until(() => e.down || e.dead || e.pos.distanceTo(G.player.pos) < 7);
  const said = await Promise.race([S.talk(T.out_yield).then(() => true), S.until(() => e.down || e.dead).then(() => false)]);
  if (!said) return G.talk.reset();
  S.flag('back', true);
  S.flag('mercy', true);
  const { x, y, z } = e.pos;
  const yaw = e.yaw;
  e.remove();
  const he = S.npc('verger', { x, y, z, yaw }, { look: 'verger', seed: e.o.seed, held: null, alert: 'stay' });
  void he.leave('l_stairs');
}
async function homeward(S, L, she) {
  const D = L.w6;
  const foot = { x: SHAFT.x + 0.35, y: 0, z: SHAFT.z };
  she.follow(true, { near: 1.7, far: 5 });
  if (D.fipple) D.fipple.warp({ x: HATCH.x + 0.5, y: HATCH.y + 0.25, z: HATCH.z });
  await S.reach(foot, { text: 'Back up the ladder.', r: 1.3 });
  await S.talk(T.out_done);
  S.end({ next: 'hub', rank: 6 });
  return S.later;
}

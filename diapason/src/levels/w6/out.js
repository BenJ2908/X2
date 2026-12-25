// The dissenting road: out by the way you came, with somebody who built it and has never seen it from this side.
import T from '../../story/lines/w6.js';
import { HATCH, SHAFT } from './map.js';
import { rearm } from './arms.js';
import { her } from './cell.js';
import { quietly } from './stage.js';

const taken = (S, L) => (S.G.save.data.path ??= 'dissent') === 'dissent' && L.w6;
const WALK = 'Walk her out.';

/** What was sent down under the soup. Does nothing if you have it. */
export async function yourThings(S, L) {
  if (S.G.weapons.list.length > 1) return;
  await S.use({ at: L.w6.under.pos, label: 'Take your guns', text: 'Get your things. They came down with the soup.', reach: 2.1, cone: 0.5, thru: true, sound: 'cloth', goal: { up: 0.7 } }); // prettier-ignore
  rearm(S);
}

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
    her(S, L).warp('sillmid').follow(true, { near: 2.1, far: 6 });
  },
  async run(S, L) {
    const D = taken(S, L);
    if (!D) return;
    const P = S.G.player;
    const she = her(S, L, 'h_near');
    D.free(false);
    D.doors.east.locked = D.doors.spoke.locked = true;
    S.G.combat.setHostile('verger', 'player', true);
    she.follow(true, { near: 2.3, far: 7 });
    await yourThings(S, L);
    void chat(S, P);
    // the first of hers
    await S.reach({ x: 9, y: 0, z: 0.5 }, { text: WALK, r: 1.5 });
    she.goToMark('e_sing');
    await S.talk(T.out_door);
    await sing(S, she, D.doors.east);
    she.follow(true, { near: 2.3, far: 7 });
    await lampsOut(S, L, she);
    await S.reach({ x: 1, y: 0, z: 9.2 }, { text: WALK, r: 1.9 });
    await sing(S, she, D.doors.spoke);
    she.follow(true, { near: 2.1, far: 7 });
    await S.reach({ x: 0, y: 0, z: 15.4 }, { text: WALK, r: 1.5 });
    // the threshold, from the other side
    S.done();
    await she.goToMark('s_wall', { near: 0.2 });
    await S.say(...T.out_hum[0]);
    S.G.audio.ambience('offices', 3);
    await S.talk(T.out_hum.slice(1));
    S.G.audio.ambience(null, 2);
  },
};
/** One small note, and whatever is tuned to it lets go. */
async function sing(S, she, door) {
  she.play('look');
  await S.wait(0.4);
  S.sound('sing_note', she.pos);
  S.G.fx?.ring?.({ x: she.pos.x, y: 1.3, z: she.pos.z }, { r: 3, color: 0xe8c66a, life: 0.9 });
  await S.wait(0.9);
  door.locked = false;
  door.swing(door._side(she.pos), true);
  door.shutAt = 1e9;
  await S.wait(0.8);
}
/** Two of them, coming the other way with lamps. She has been looking forward to this. */
async function lampsOut(S, L, she) {
  const { G } = S;
  const P = G.player;
  await S.reach({ x: 13.9, y: 0, z: 1.6 }, { text: WALK, r: 2.4 });
  const [one] = S.spawn('bs', [['verger', { x: -3.6, y: 0, z: 9.2, yaw: -Math.PI / 2 }, { patrol: ['bs3', 'bs0'], lamp: true, pace: 1.25 }]]);
  const two = S.spawn('bs', [['verger', { x: -4.7, y: 0, z: 10, yaw: -Math.PI / 2 }, { beside: one, alert: false, lamp: true, pace: 1.25 }]]).at(-1);
  await S.reach({ x: 13.9, y: 0, z: 5.6 }, { text: WALK, r: 1.7 });
  const quiet = () => one.state === 'unaware' && two.state === 'unaware' && S.alive('bs') === 2;
  if (quiet()) {
    await Promise.race([S.talk(T.out_lamps), S.until(() => !quiet() || P.pos.z > 7.7)]);
    G.talk.reset();
  }
  if (S.alive('bs')) {
    she.play('look');
    S.sound('sing_note', she.pos);
    await S.wait(0.75);
    burst(S, L, 'bs', [-13.9, -6.6, 0, 6.6, 13.9].map((x) => ({ x, y: 2.75, z: 9.2 })), 0.16);
    dazzle(S, 'bs', 2.4);
    await S.wait(1.3);
    S.talk(T.out_lamps_after);
  }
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
function dazzle(S, group, sec) {
  for (const e of S.groups.get(group) || []) {
    if (e.down || e.dead) continue;
    e.aware = 0;
    e.stagger(sec);
  }
}
/** One at a time, as there is something to say it about. */
async function chat(S, P) {
  let still = 0;
  let loud = 0;
  let was = S.time;
  const clock = () => {
    const dt = S.time - was;
    was = S.time;
    still = P.speed < 0.3 ? still + dt : 0;
    loud = P._res.surf === 'metal' && P.speed > 2.4 ? loud + dt : Math.max(0, loud - dt);
  };
  const when = [() => P.pos.z > 4.6, () => P.pos.x > 5.8 && P.pos.z < 5.6, () => loud > 0.9, () => P.pos.x > 11.9, () => still > 2.2 || P.pos.x < 5];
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
      ['timpanist', 'l_drum', { alert: false }],
    ]);
    const two = [S.npc('cobb', 'l_cobb', { alert: 'stay', held: 'verger' }), S.npc('lightowler', 'l_light', { alert: 'stay', held: 'verger' })];
    S.objective(WALK, { x: 0, y: 0, z: 19.4 });
    await S.until(() => P.pos.z > 18.2);
    S.done();
    const shots = G.save.data.stats?.shots || 0;
    await Promise.race([S.talk(T.out_lobby), S.until(() => (G.save.data.stats?.shots || 0) > shots)]);
    void walkOff(S, two, front);
    she.goToMark('l_under', { run: true, do: 'hide' });
    S.music('fight');
    S.alert('amber');
    G.combat.setHostile('verger', 'player', true);
    for (const e of S.groups.get('line')) e.spot();
    void comments(S);
    void help(S, L);
    const late = S.until(() => S.alive('line') <= 2).then(async () => {
      front.force(true);
      S.spawn('late', [['verger', 'l_1', { from: 'l_stairs' }], ['verger', 'l_3', { from: 'l_stairs2' }]]);
      await S.wait(3);
      // it does not open by itself, so it stays open for as long as anybody is out on the landing, whichever side they are on
      S.until(() => {
        const out = P.pos.z > 31.2 || standing(S).some((e) => e.pos.z > 31.2);
        if (out !== !!front.forced && !front.kept) front.force(out ? true : null);
        return S.beat !== 'lobby';
      });
    });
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
  for (const g of GROUPS) dazzle(S, g, 3);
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

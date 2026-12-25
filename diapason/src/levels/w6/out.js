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
  await S.use({ at: L.w6.under.pos, label: 'Take your guns', text: 'Get your things. They came down with the soup.', reach: 2.1, cone: 0.5, thru: true, sound: 'paper', goal: { up: 0.7 } }); // prettier-ignore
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
    await S.reach({ x: 13.9, y: 0, z: 4.6 }, { text: WALK, r: 2.2 });
    await S.reach({ x: 1, y: 0, z: 9.2 }, { text: WALK, r: 1.9 });
    await sing(S, she, D.doors.spoke);
    she.follow(true, { near: 2.1, far: 7 });
    await S.reach({ x: 0, y: 0, z: 15.4 }, { text: WALK, r: 1.5 });
    // the threshold, from the other side
    S.done();
let lt = 0; void S.until(() => { if (S.time - lt > 3) { lt = S.time; const e = she.errand; console.log('[w6] her', S.time.toFixed(0), she.pos.x.toFixed(1), she.pos.z.toFixed(1), 'errand', e && JSON.stringify({ t: +e.t.toFixed(1), limit: e.limit, fails: e.fails }), 'path', she.path?.length, 'slide', !!she.slide, 'chat', she.chatting, 'rise', she.rising, 'down', she.down, 'fix', she.fixed, S.G.state); } return S.time > 40; });
console.log('[w6] sill', P.pos.x.toFixed(1), P.pos.z.toFixed(1), she.pos.x.toFixed(1), she.pos.z.toFixed(1));
    await she.goToMark('s_wall', { near: 0.2 });
console.log('[w6] wall');
    await S.say(...T.out_hum[0]);
console.log('[w6] wait');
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
    front.locked = false;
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
    S.alert('red');
    G.combat.setHostile('verger', 'player', true);
    for (const e of S.groups.get('line')) e.spot();
    void comments(S);
    const late = S.until(() => S.alive('line') <= 2).then(async () => {
      front.force(true);
      S.spawn('late', [['verger', 'l_1', { from: 'l_stairs' }], ['verger', 'l_3', { from: 'l_stairs2' }]]);
      await S.wait(3);
      front.force(null);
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
    S.L.doors.get('front').force(true);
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
  front.force?.(true);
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

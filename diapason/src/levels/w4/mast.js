// The fourth beat: up the signal mast, four of them on the radiators, and then what the moon looks like.
import T from '../../story/lines/w4.js';
import { teller } from '../../story/say.js';
import { addUse } from '../../world/script.js';
import { DECK, MAST_AT, climb, ground, landing } from './map.js';
import { dawdle } from './slow.js';

const SNIPERS = ['fin1b', 'fin2a', 'fin4a', 'fin5b'];
const [FIRST, EACH] = [8, 5]; // seconds until the first of them takes aim, and between one and the next

export const mast = {
  id: 'mast',
  at: 'mast',
  async run(S, L) {
    const W = L.w4;
    const { player: P, weapons } = S.G;
    const up = () => P.pos.y > DECK - 0.6;
    S.music('tense');
    retreat(S, L);
    const four = S.spawn('radiators', SNIPERS.map((m) => ['stopper', m, { alert: false }])); // prettier-ignore
    for (const [i, e] of four.entries()) {
      perch(e);
      S.wait(FIRST + EACH * i).then(() => e.down || e.state === 'fighting' || e.setTarget(P));
    }
    S.talk(T.mast_go);
    const { at, direct } = way(P, L);
    S.objective('Climb the signal mast.', at, { direct, pass: true });
    dawdle(S, [T.mast_idle[0], T.mast_slow[0]], 12); // soon: this is no place to stand about
    await S.until(up);
    S.done();
    const rack = { at: W.reed.point, reach: 2.4, cone: 0.6, sound: 'pickup' };
    const taken = S.use({ ...rack, label: 'Take the long reed', text: 'Take the long reed.' });
    dawdle(S, T.mast_slow.slice(1), 18);
    await taken;
    W.arm();
    weapons.select('reed');
    box(S, L, W, rack);
    S.talk(T.mast_rack);
    const good = teller(S, T.mast_good, 4);
    const off = S.G.events.on('down', (e) => e.actor.group === 'radiators' && S.wait(0.6).then(good));
    const text = 'Clear the radiators.';
    S.until(() => !S.goal || S.goal.text === text).then(() => S.nag(T.mast_idle.slice(1), 20));
    await S.clear('radiators', { text, markAt: 4, snipe: true, pass: true, stand: L.marks.get('rail'), direct: () => true });
    off();
    await moon(S, L, W);
  },
  skip(S, L) {
    L.w4.arm();
  },
};

/** They have the best places on the hull and they are not giving them up. */
function perch(e) {
  e.nest = { x: e.pos.x, y: e.pos.y, z: e.pos.z, c: { by: null }, uses: -1e6, step: null, open: true };
}
/** Whoever is left out on the flat has seen who is on the radiators, and leaves it to them. */
function retreat(S, L) {
  const P = S.G.player;
  for (const e of [...L.actors]) {
    if (e.team !== 'quiet' || e.down || e.dead || e.latched) continue;
    const gone = () => !L.mind.onScreen(e.pos) || e.pos.distanceTo(P.pos) > 45;
    const over = () => e.down || e.dead;
    if (gone()) {
      e.remove();
      continue;
    }
    e.job.start('home', home(e, P.pos));
    S.wait(4).then(() => S.until(() => over() || gone())).then(() => over() || e.remove()); // prettier-ignore
  }
}
function* home(e, from) {
  const [x, z] = [e.pos.x - from.x, e.pos.z - from.z];
  const k = 24 / (Math.hypot(x, z) || 1);
  const to = { x: e.pos.x + x * k, z: e.pos.z + z * k };
  yield* e.go({ ...to, y: ground(to.x, to.z) }, { run: true, near: 2, sec: 9 });
}
/** They keep a box of rounds under the rack. Nobody has to come down again because they missed. */
function box(S, L, W, rack) {
  const { weapons } = S.G;
  const { x, y, z } = rack.at;
  addUse(L, {
    ...rack,
    pos: { x, y, z },
    label: 'Take some rounds',
    when: () => W.rounds() < 12,
    fn: () => {
      S.sound('pickup');
      weapons.give('reed', 24);
      weapons.select('reed');
    },
  });
  S.until(() => !S.alive('radiators') || !W.rounds()).then(() => S.alive('radiators') && S.hint('There are more rounds on the rack', 7));
}
/**
 * To the foot of the stairs, and then up them one landing at a time. Whoever has slipped past them stands on the plates under the first
 * landing, with the marker straight overhead: back to the foot. Whoever got onto them from the side is on them all the same.
 */
function way(P, L) {
  const foot = L.marks.get('mastfoot');
  let on = false;
  let k = 0;
  const at = () => {
    const { x, y, z } = P.pos;
    const d = Math.hypot(x - foot.x, z - foot.z);
    const high = y > ground(x, z) + 1.2 && Math.max(Math.abs(x - MAST_AT.x), Math.abs(z - MAST_AT.z)) < 4.2;
    if (d < 1.1 || high) on = true;
    else if (d > 4.2) on = false; // the stairs are 2.2 m up by then
    if (!on) return foot;
    if (P.pos.y > DECK - 0.4) return L.marks.get('deck');
    return landing((k = climb(P.pos, k)));
  };
  return { at, direct: () => on && P.pos.y < DECK - 0.4 };
}

/**
 * Nobody shooting, no music, nothing due. This is what the whole game turns on: do not hurry it, and do not point.
 * It can always be finished: any gun they lift to the moon turns out to be the long reed (scope.js), and from wherever the moon is
 * behind something the way leads back up the mast.
 */
async function moon(S, L, W) {
  const { scope } = W;
  const { player, weapons } = S.G;
  W.pulse.stop();
  W.suit.free = true;
  S.music('silence');
  weapons.select('reed');
  await S.wait(2.5);
  await S.talk(T.mast_scope);
  scope.open = true;
  const { at, direct } = way(player, L);
  S.objective('Tell Achterberg what the moon looks like.', () => (scope.hidden ? at() : null), {
    kind: 'look',
    look: () => (scope.hidden ? null : scope.dir),
    direct: () => scope.hidden && direct(),
  });
  const over = help(S, scope, at);
  await S.until(() => scope.on && scope.k > 0.25);
  for (const [i, l] of T.mast_scope_on.entries()) {
    // what Forty says is what Forty sees. What she says is said whether they are looking or not
    if (l[0] === 'forty' || !i) await S.until(() => scope.on);
    const first = scope.cue(i);
    if (first) await S.wait(first);
    await S.say(...l);
  }
  over();
  S.done();
  await S.wait(3);
  scope.open = false;
  W.suit.free = false;
}

/** Her two remarks first. How to use a telescope only after that; and where it is only for somebody who has really lost it. */
function help(S, scope, way) {
  const { G } = S;
  const remarks = T.mast_scope_idle.map((l, i) => [16 + 18 * i, l]);
  const dot = () => scope.dir.clone().multiplyScalar(150).add(G.player.eye);
  let [seen, over] = [false, false];
  let since = S.time; // nobody has looked at it since then
  let told = -99;
  const idle = () => S.time - since;
  G.hud.marker('goal', () => (scope.hidden ? up(way()) : idle() > (seen ? 20 : 80) ? dot() : null));
  S.until(() => {
    if (over) return true;
    if (scope.on) [seen, since] = [true, S.time];
    if (!seen && remarks.length && idle() > remarks[0][0] && !G.talk.now) S.bark(...remarks.shift()[1]);
    if (idle() < (seen ? 9 : 48) || S.time - told < 30 || G.weapons.scoped || scope.hidden) return false;
    told = S.time;
    S.hint('{aim} Look through the reed', 6);
    return false;
  });
  return () => (over = true);
}
const up = (p) => p && { x: p.x, y: p.y + 1.5, z: p.z };

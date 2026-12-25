// Who is on duty on Thursday nights, where they walk, and what they talk about when they think nobody is there.
import T from '../../story/lines/w6.js';
import { overheard } from './stage.js';

const [W, S_] = [Math.PI / 2, Math.PI];
const ROUND = ['as1', 'as0', 'aw1', 'aw0', 'an3', 'an2', 'an1', 'an0', 'ae1', 'ae0', 'as4', 'as3', 'as2'].map((at) => ({ at, wait: 0.6 }));
const RING_B = ['bs2', 'bs1', 'bs0', 'bw1', 'bw0', 'bn3', 'bn2', 'bn1', 'bn0', 'be1', 'be0', 'bs3'];
const arrest = true;

/** Everybody at his post. Says who they are; does nothing if they are there already. */
export function onDuty(S, L) {
  const D = L.w6;
  if (D.men) return D.men;
  const M = (D.men = {});
  const { seats } = L.F.cards;
  const one = (...e) => S.spawn('rounds', [e]).at(-1);
  M.cobb = one('verger', { x: -4.4, y: 0, z: 12.55, yaw: W }, { who: 'cobb', name: 'Cobb', look: 'cobb', alert: false, lamp: true, arrest, pace: 1.3 }); // prettier-ignore
  M.lightowler = one('verger', { x: -3.3, y: 0, z: 13.6, yaw: W }, { who: 'lightowler', name: 'Lightowler', look: 'lightowler', beside: M.cobb, lamp: false, arrest, pace: 1.3 }); // prettier-ignore
  M.lone = one('verger', 'bn1', { patrol: RING_B, lamp: true, arrest, pace: 1.25 });
  const at = (i) => ({ x: seats[i].x, y: 0, z: seats[i].z, yaw: seats[i].ry + S_ });
  M.cards = S.spawn('cards', [
    ['verger', at(0), { clip: 'sit', chat: 'cards', lines: [T.cards, T.cards_kettle, T.cards_smoke], arrest }],
    ['verger', at(1), { clip: 'sit', chat: 'cards', arrest }],
  ]);
  M.pruett = S.npc('pruett', { ...L.F.pruett }, { do: 'sit', alert: 'stay', glance: false });
  M.pruett.body.eyes?.(0);
  void S.until(() => D.walk).then(() => D.men === M && M.cobb.rounds(ROUND));
  gossip(S, M);
  called(S, L);
  snoring(S, L, M.pruett);
  return M;
}
export function dismiss(S, L) {
  const D = L.w6;
  if (!D.men) return;
  for (const a of [...L.actors]) if (a.team === 'verger') a.remove();
  D.men = null;
}
/** Three conversations for the two who go round together, well apart. */
async function gossip(S, M) {
  for (const k of ['rings_soup', 'rings_exam', 'rings_boots']) {
    await S.until(() => S.L.w6.passed);
    await S.wait(9);
    await overheard(S, [M.cobb, M.lightowler], T[k]);
  }
}
/** The bell brings two more down the front stairs. Twice at the most: there are only so many on a Thursday. */
async function called(S, L) {
  const front = L.doors.get('front');
  for (let n = 0; n < 2; n++) {
    await S.event('alarm');
    await S.wait(5);
    if (!L.w6.men) return;
    front.force(true);
    const from = ['l_stairs', 'l_stairs2'];
    S.spawn('called', from.map((f, i) => ['verger', i ? 'sillmid' : 'desk', { from: f, arrest, lamp: true, alert: true }])); // prettier-ignore
    await S.wait(5);
    front.force(false);
    await S.until(() => !S.alive('called'));
  }
}
function snoring(S, L, who) {
  let t = 1;
  L.add({
    update(dt) {
      if ((t -= dt) > 0) return;
      t = 3.6 + Math.random() * 0.8;
      S.sound('snore', who.pos, { range: 13, vol: 0.55 });
    },
  });
}

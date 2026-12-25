// The two who are really in: one is asleep, and the other would like a word.
import { addUse } from '../../world/script.js';
import { read } from '../../ui/board.js';
import T from '../../story/lines/w6.js';
import { CELLS } from './map.js';

const at = (k, x, z, y = 0) => ({ x: CELLS[k].at + x, y, z });

export function lodgers(S, L, D) {
  D.lodger = S.npc('lodger', { ...at('chat', -0.35, 16.6), yaw: -0.5 }, { look: 'crew', name: 'A 8', seed: 21, do: 'idle', alert: 'stay', voice: 'oboe', doorway: true });
  D.sleeper = S.npc('sleeper', { ...at('asleep', -0.75, 16.85), yaw: 0 }, { look: 'crew', name: 'A 5', seed: 5, do: 'sleep', alert: 'stay', doorway: true });
  let n = 0;
  addUse(L, {
    pos: at('chat', 0, 14.15, 1.5),
    label: 'Talk through the window',
    reach: 2,
    cone: 0.8,
    thru: true,
    when: () => !S.G.talk.now && !D.quietPlease,
    fn: () => {
      D.lodger.goToMark(at('chat', 0, 15.6), { near: 0.2 });
      D.lodger.watchFor(true);
      S.talk(T.lodger[Math.min(n++, T.lodger.length - 1)]);
    },
  });
  addUse(L, { pos: at('asleep', 0, 14.15, 1.5), label: 'Look in', reach: 2, cone: 0.8, thru: true, when: () => !S.G.talk.now, fn: () => S.hint('Asleep. The card on the door says what for. He is doing it again, very quietly, in his sleep.', 5) }); // prettier-ignore
  let t = 2;
  L.add({
    update(dt) {
      if ((t -= dt) > 0) return;
      t = 4 + Math.random();
      S.sound('snore', D.sleeper.pos, { range: 7, vol: 0.4, rate: 1.25 });
    },
  });
}

/** Records: held post. Every sheet is a real sheet, and then Forty may have something to say about it. */
export function records(S, L) {
  const { F } = L;
  const sheet = (pos, label, scene, title, sub) =>
    addUse(L, {
      pos,
      label,
      reach: 1.9,
      cone: 0.84,
      when: () => !S.G.mode && !S.G.talk.now && !S.G.player.frozen,
      fn: async () => {
        const lines = T[scene];
        await read(S, { title, sub, sheets: [{ text: lines.filter((l) => l[0] === 'post').map((l) => l[1]) }] });
        await S.talk(lines.filter((l) => l[0] !== 'post'));
      },
    });
  sheet([-19.6, 1.7, 3.8], 'Read the label', 'rings_post', 'Held post', 'Tacet');
  sheet(F.records.register, 'Look at the register', 'rings_register', 'Register', 'Released from held post');
  for (const [i, k] of ['ferry', 'cups', 'school', 'unison'].entries()) sheet(F.letters[i], 'Read a letter', `rings_letter_${k}`, 'A letter', 'Not received');
  let n = 0;
  const [x, y, z] = F.records.stamp;
  addUse(L, { pos: { x, y: y + 0.08, z }, label: 'Use the stamp', reach: 1.8, cone: 0.88, fn: () => { S.sound('stamp', { x, y, z }); S.toast(STAMPS[n++ % STAMPS.length]); } }); // prettier-ignore
}
const STAMPS = ['NOT RECEIVED', 'NOT RECEIVED', 'NOT RECEIVED, on the back of your hand', 'NOT RECEIVED. It is quite satisfying. That is the trouble with it'];

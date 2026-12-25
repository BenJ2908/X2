// The gun ticks as it cools. Behind them a kettle begins to whistle.
import T from '../../story/lines/w3.js';
import { TABLE } from './map.js';

export const kettle = {
  id: 'kettle',
  at: 'foot',
  save: false,
  async run(S, L) {
    const W = L.w3;
    S.music('silence');
    S.G.weapons.stow(true);
    W.kettle.boil = 1;
    await S.wait(2.4);
    await S.talk(T.kettle);
    W.kettle.boil = 0.3;
    S.music('calm');
    W.bao.goToMark('b-mess', { do: 'work' });
    W.threl.goToMark('t-tea', { do: 'idle' });
    S.objective('Go and get your tea.', 'tea', { up: 1.2 });
    past(S, L);
    await S.use({
      at: { x: TABLE.at[0] + 0.45, y: 0.85, z: TABLE.at[2] },
      label: 'Take your tea',
      text: 'Go and get your tea.',
      reach: 2,
      cone: 0.3,
      sound: 'cup',
    });
    W.threl.goToMark('t-door', { do: 'idle' });
    S.objective('Down the hill.', 'messdoor', { up: 1.4 });
    await S.reach('messdoor', { r: 1.6 });
    S.done();
    await S.talk(T.kettle_out);
    S.end({ next: 'hub', rank: 3 });
  },
};

async function past(S, L) {
  const m = L.marks.get('sleeper');
  await S.until(() => Math.hypot(S.G.player.pos.x - m.x, S.G.player.pos.z - m.z) < 2.6 && !S.G.talk.now);
  S.talk(T.kettle_sleeper);
}

// The last beat. He pours.
import T from '../../story/lines/w1.js';
import { DESK, F } from './map.js';

export const tea = {
  id: 'tea',
  at: 'round-door',
  save: false,
  async run(S, L) {
    const W = L.w1;
    S.alert('green');
    S.music('calm');
    W.dunnock.goToMark('dunnock', { do: 'drink' });
    S.objective('Have your tea.', 'desk', { up: 1.4 });
    S.nag(T.tea_idle, 20);
    await S.reach('desk', { r: 1.8 });
    await S.use({
      at: { x: DESK[0] - 0.3, y: F + 1.02, z: DESK[2] + 0.5 },
      label: 'Take the lid',
      text: 'Have your tea.',
      reach: 2.4,
      cone: 0.4,
      sound: 'cup',
    });
    S.done();
    await S.talk(T.tea);
    S.end({ next: 'hub', rank: 1 });
  },
};

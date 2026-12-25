// The only beat there is: wake up, see where to go, and take the lift when you feel like it.
import T from '../../story/lines/hub.js';
import { pick } from '../../story/say.js';
import { LIFT } from '../../story/notices.js';
import { deck, floorOf, panel } from './lifts.js';

const ORD = ['First', 'Second', 'Third', 'Fourth', 'Fifth', 'Sixth', 'Seventh', 'Eighth'];

/** The evening before, in the dark; then the lamp, the tannoy, and your own two feet. */
async function wake(S, L) {
  const { n, path } = L.tonight;
  const G = S.G;
  if (n > 0) {
    G.player.frozen = true;
    G.audio.play('snore', { gain: 0.5 });
    await S.talk(pick(T, 'ambry', n, path) || []);
    G.audio.play('wake', { gain: 0.7 });
  }
  G.player.frozen = false;
  S.fade(0, n > 0 ? 1.6 : 0.9);
}

export const home = {
  id: 'home',
  title: 'The Great',
  at: 'start',
  async run(S, L) {
    const { n, path, next } = L.tonight;
    const F = L.F;
    await wake(S, L);
    const said = pick(T, 'wake', n, path);
    if (said) S.talk(said);
    S.objective(`${ORD[n]} Watch: ${deck(next)}. Take the middle lift`, F.lifts[1].stand, { up: 2.2, note: LIFT.open[next] });
    await S.reach(F.lifts[1].stand, { r: 2.2 });
    await S.use({ at: panel(F), label: `Go to ${deck(next)}`, text: `Press the button for ${deck(next)}`, reach: 2.4 });
    L.H.lifts.leave(floorOf(next));
    S.done();
    await S.wait(0.9);
    S.sound('lift_start');
    S.shake?.(0.12);
    await S.fade(1, 0.9);
    return S.end({ next, slip: false });
  },
};

export async function tour(S, L) {
  S.objective('The Great. Nothing needs doing', null, { sound: false });
  void L;
}

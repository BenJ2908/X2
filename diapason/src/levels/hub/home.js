// The only beat there is: wake up, see where to go, and take the lift when you feel like it.
import T from '../../story/lines/hub.js';
import { pick } from '../../story/say.js';
import { LIFT } from '../../story/notices.js';
import { LEVELS } from '../index.js';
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
  const said = pick(T, 'wake', n, path);
  if (said) S.talk(said);
}
/**
 * Home again on the same day (from a job off the duty board, from looking round another deck, or because the lift went to one that
 * is not open), and visitors: you step out of the lift, and nobody plays you the evening twice. Called before anything is seen.
 */
export function outOfTheLift(S, L) {
  const { door } = L.F.lifts[1];
  S.G.player.spawn({ x: door.x, y: 0, z: -1.45, yaw: 0 });
  L.H.lifts.arrive();
  const { fipple } = L.who;
  if (fipple?.follower) fipple.warp({ x: door.x + 0.75, y: 0, z: -2.9, yaw: 0.6 });
}

export const home = {
  id: 'home',
  title: 'The Great',
  at: 'start',
  async run(S, L) {
    const { n, next } = L.tonight;
    const F = L.F;
    const again = L.heard.has('woke');
    if (again) {
      if (S.G.player.pos.z < -3) outOfTheLift(S, L); // started again from the desk, which puts you beside your bed
      S.fade(0, 0.7);
    } else {
      L.heard.add('woke');
      await wake(S, L);
    }
    // a deck the builders are still in: the lift comes straight back, so say so rather than pointing at it
    const shut = again && !!LEVELS[next].soon;
    const { stand } = F.lifts[1];
    if (shut) {
      S.objective(`${deck(next)} is not open yet. The Great is`, null, { note: 'Pell is at her counter. There is work on the duty board' });
      await S.until(() => Math.hypot(S.G.player.pos.x - stand.x, S.G.player.pos.z - stand.z) > 7);
    } else S.objective(`${ORD[n]} Watch: ${deck(next)}. Take the middle lift`, stand, { up: 2.2, note: LIFT.open[next] });
    await S.reach(stand, { r: 2.2 });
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

/** On a visitor's pass, or just looking: everything is open and nothing is waiting. */
export async function tour(S, L) {
  S.fade(0, 0.9);
  S.objective('The Great. Nothing needs doing', null, { sound: false });
  L.H.lifts.idle = true;
  await S.wait(1.2);
  if (L.tonight.visitor) await S.talk(T.tour);
}

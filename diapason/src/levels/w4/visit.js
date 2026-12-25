// Watch Four without the Watch: the hull, on a visitor's pass.
import T from '../../story/lines/w4.js';

export async function tour(S, L) {
  const W = L.w4;
  W.dressed();
  W.suit.free = true;
  W.arm();
  W.scope.open = true;
  S.G.player.spawn(L.marks.get('outside'));
  S.alert('green');
  S.music('suit');
  W.pulse.gentle = true;
  W.pulse.start(60);
  await S.wait(1.5);
  await S.talk(T.tour);
  await S.until(() => false);
}

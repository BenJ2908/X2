// Swell Deck for visitors: nobody is shooting, everything may be worked, and nothing may be dropped that you could not buy.
import T from '../../story/lines/w2.js';
import { addUse } from '../../world/script.js';
import { arrived } from './things.js';
import { NAMES } from './map.js';

export async function tour(S, L) {
  const W = L.w2;
  arrived(L, W);
  S.G.player.spawn(L.marks.get('lift')); // the lift is down here already: at its usual beginning there is only the shaft
  S.alert('green');
  S.G.weapons.stow(false);
  W.shutters[2].crook = 0;
  W.shutters.forEach((s) => s.put(0, 1));
  // the cranks go both ways for visitors
  W.wheels.forEach((w, i) => {
    w.use.off = false;
    w.use.label = `Turn Shutter ${NAMES[i]}`;
    let down = true;
    w.reset(0);
    W.shutters[i].put(1, 1);
    w.o.onTurn = (k) => W.shutters[i].crank(down ? k : 1 - k);
    w.o.onDone = () => {
      down = !down;
      S.wait(0.6).then(() => w.reset(0));
    };
  });
  const b = L.marks.get('booth');
  addUse(L, {
    pos: { x: b.x - 1.2, y: b.y + 1.05, z: b.z },
    label: 'Work the crane',
    reach: 2.4,
    cone: 0.3,
    fn: () => S.mode('crane', { crane: W.crane, booth: 'booth', free: true, helper: null, leave: true }),
  });
  addUse(L, {
    pos: W.chest.front,
    label: 'Open the wind-chest',
    reach: 2.4,
    fn: () => S.mode('valves', { cabinet: W.chest, leave: true }),
  });
  await S.wait(1.5);
  await S.talk(T.tour);
  await S.until(() => false);
}

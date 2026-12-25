// WATCH TWO: HAZARD PAY. A siege with machinery. The loudest one, and the happiest.
//
// THE PLACE (one character two metres across, four metres down; the outside, where the light comes from, is at the top)
//
//      ===1111111==2222222==3333333===   z -50   the three shutters, sixteen metres wide and twenty high
//      c g         c T              c             c the cranks, one by each          T the tender comes in here, nose first,
//      |#| gang      TTT           |#|              and stops with its chin at z -32
//      |#|           TTT           |#|            |#| galleries, 6 m up, right round three sides; stairs (^) at both ends
//      |^    f     [ ramp ]  :     ^|
//      |#|  fff                 :  [d]|           f where they dig in, right under the crane
//      |#|   |      .    o   :     H|             H the wind-chest
//      |#| [d]              :      |#|            : the service way, under gratings, with a ramp at each end
//      |#| [d]|     o        :   BBB|             B the booth, 6 m up; under it the stores, and a counter with Wicks under it
//      |#|    |              :   BBB|
//      |#|    |    .         :     ^|             d docks: something to stand on, something to crawl under
//      |#| CC |         o          |#|
//      |#| CC C      A          CC |#|            C cutters, 12 m up, like coats. One hangs from the crane (|), 17 m up,
//      |^  CC |     AAA         CC |#|            and one, A, is hers
//      |#| CC |      A          CC |#|
//      |#|    |                 CC |#|
//      |#|####w####################|#|            w a catwalk goes on along beside the crane to the best view aboard (the tone card)
//      -----------+  L  +------------   z 50     L the lobby, and the lift behind it
//
// THE WATCH
//   lift      down in the lift, sign the form; what goes by outside
//   jam       out of the lobby and up the deck to the wind-chest; Shutter Three comes down and forty metres of louvres turn over
//   curtain   they all open again, politely, for a visitor. Wicks and the shutter gun
//   hold      the cranks, in any order. One stops the gangway to the west gallery, Three stops the Ticks on the rails, Two sticks.
//             A crank has a screen on two sides, a mug of tea behind it, and keeps its turns, even when the player does not stay up
//   hook      up the stairs to the booth; the crane; the cutter on the fort
//   close     three clamps, 14 m up; she goes down the hall past the booth and puts the tender out with her bow
//   sign      the spot where it all was
//
// WHERE IT IS: w2/map.js numbers; deck.js, shaft.js and place.js the building; shutters.js, whale.js, cutters.js, fort.js, form.js what
// moves; trouble.js what goes wrong for whoever stands beside it; things.js hangs it all; people.js; the beats in wayin.js, hold.js (with siege.js), hook.js and close.js; visit.js the tour.
import { makeShip } from '../gfx/ships.js';
import { makeBackdrop } from '../gfx/backdrop.js';
import { gunMaterial } from '../gfx/guns/rig.js';
import { makeArms } from '../gfx/hands.js';
import { build } from './w2/place.js';
import { hang } from './w2/things.js';
import { curtain, jam, lift } from './w2/wayin.js';
import { hold } from './w2/hold.js';
import { hook } from './w2/hook.js';
import { close, sign } from './w2/close.js';
import { tour } from './w2/visit.js';

/** For G.warmers: what only comes half way through the shift, so that nobody has to wait for it then: the ships, and gloves on a lever. */
function warm(G, L) {
  if (L.id !== 'w2') return [];
  const { mats } = G.engine;
  return [
    makeShip(G, 'tender', { crew: false, fine: false, plume: false, outside: true, bd: L.backdrop }).root,
    makeArms(gunMaterial(mats, mats.actorUniforms())).mesh,
  ];
}

export default {
  id: 'w2',
  title: 'Hazard Pay',
  start: 'start',
  ambient: [0.022, 0.021, 0.022],
  fog: { color: [0.13, 0.085, 0.062], density: 0.006 },
  enemies: ['hush', 'muffler', 'tick', 'stopper'],
  crew: ['achterberg', 'wicks', 'rigger', 'tuner', 'cook'],
  build(b, L) {
    const { warmers } = L.G;
    if (warmers && !warmers.includes(warm)) warmers.push(warm);
    build(b, L);
    L.backdrop = makeBackdrop(L.G, L, { view: 'swell' });
  },
  async setup(S, L) {
    hang(S, L);
  },
  beats: [lift, jam, curtain, hold, hook, close, sign],
  tour,
};

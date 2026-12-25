// WATCH SEVEN: THE GAP. The fast one. Four kilometres of open air between two cities, and Achterberg, who cannot stand silence.
//
// THE PLACE (one character two metres across, four metres down; north, toward the drop, is at the top)
//
//      +-----------------------+   z -32   the corner of Swell Deck behind the stores, 48 x 60 m, 18 high
//      |      . . . . . .      |
//      |      :    A    :      |           A hers, on rail four, over the well (:), which is 96 m deep and has the sky in it
//      |      : [g]A    :      |           g the gantry, 3.4 m up
//    w-+      : |  A    :    |g|-e         w e doors into the rest of the deck
//      |      :.|.......:    |g|
//      |        +============|g|  z -9.6   = a bridge over everybody's heads, from the gallery (g) on the east side
//      | CC     ^     (3)  CC|g|           ^ stairs up to the gantry; the big numbers are painted on the floor, one for each rail
//      | CC [d]              |g|           C cutters, 3.7 m up, like coats
//      | CC [d]   (2) CC  CC |g|           d docks: over them, or round them
//      |           CC  [d]CC ^ |
//      | CC  CC (1)    [d]     |           ^ stairs up to the gallery
//      | CC  CC                |
//      +------------------###--+   z 28    the way in from the stores
//                     | K   s |            K Wicks's counter, s where you start
//                     +-------+   z 37
//
//      and forty metres down, a long way off: the throat of the Pedal intake, 18 x 32, with the shutter at one end and stairs at the other.
//      In between is the Gap itself, which belongs to the flight mode (modes/flight.js): its course is flight/courses.js.
//
// THE WATCH
//   scramble   out of the stores, across the deck to rail four, up, and in
//   couplers   the shaft; the drop; out over the Gap, and the first two couplers
//   narrows    the other two
//   chase      the dead tram and what is in it; then Captain Stroud behind you, or Obuya in front
//   squeeze    a breath, four hammers, and the shutter
//   down       inside
//
// WHERE IT IS: w7/map.js numbers; place.js the building; things.js the cutters; people.js; scramble.js; air.js the flight and what is said
// over it, by way of wireless.js; down.js the end; visit.js the tour and the picket round.
import { build } from './w7/place.js';
import { hang } from './w7/things.js';
import { scramble } from './w7/scramble.js';
import { chase, couplers, narrows, ready, squeeze } from './w7/air.js';
import { down } from './w7/down.js';
import { picket, tour } from './w7/visit.js';
import { prepare } from '../modes/flight.js';

export default {
  id: 'w7',
  title: 'The Gap',
  start: 'start',
  hour: 'late',
  ambient: [0.034, 0.042, 0.047],
  fog: { color: [0.13, 0.085, 0.062], density: 0.006 },
  killY: -120,
  enemies: ['verger', 'officer', 'hush', 'tick'],
  crew: ['achterberg', 'wicks', 'rigger', 'tuner', 'cook'],
  build,
  async setup(S, L) {
    hang(S, L);
    const { G } = S;
    if (G.touring) await prepare(G, L, { course: 'tour' });
    else if (G.side === 'picket') await prepare(G, L, { course: 'picket' });
    else await ready(S, L);
  },
  beats: [scramble, couplers, narrows, chase, squeeze, down],
  tour,
  jobs: { picket },
};

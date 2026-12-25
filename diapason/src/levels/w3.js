// WATCH THREE: Battery Six. The only Watch that is about being good at something and enjoying it.
//
// From above. North is up the page (-z) and is where the gun looks; one letter is about 0.4 m across and a metre down.
// The numbers are in w3/map.js; the gun-house stands at 0, 0, 0 because the sky is built round it.
//
//                       .-----------------.
//                    .'    rounds  rounds   '.        THE GUN, 11.2 across, no roof. A ring that turns, a sill with
//                   /                         \       bearings on it, and over it Aubade's rings, Tacet and the city
//                  |          ( gun )          |
//                  |          (seat )          |      the seat is 2.5 m behind the middle: every shooting beat is here
//                   \       B         T        /       B, T: where Bao and Threlkeld stand to shout
//                    '.                     .'
//                       '------.     .------'
//                              |ears |                THE NECK, 1.9 x 1.8. Four hooks, three pairs
//        +---------------------+     +----------------+-------------------------+
//        | rack of rounds              stove, kettle  |  landing  ==stairs==>   |   THE HOIST SHAFT, 7.4 x 8.8.
//        | table                                      |  (-2.7)              [] |   Floor 5.4 m down, 8.9 m high
//        | two gunners                          sofa  |   ||    crate, flood    |
//        | who heard                         Merri-   |   ||             cradle |   [] cable reel
//        | something else                    weather  |   ||       nest of      |
//        |                                            |   ||       Ticks        |
//        |  washing overhead                    hoist # gallery (0)       lever |   # shut until the hoist stops
//        | bunks                          coats       |  lockers 5 6 7   rounds |   6, the green one: the bell-caster
//        +---------------------+     +----------------+-------------------------+   tone card: a ledge under the gallery
//          THE MESS, 6.8 x 7.2 |     |
//                 +------------+     +------------+
//                 | very large bell               |   THE TOP, 6 x 3.8
//                 +------------+  |  +------------+
//                              |  |  |
//                              |  |  |                the funicular: 24 m along, 13.6 m up, open to the sky
//                              | car |
//                 +------------+  |  +------------+
//                 | Sprake, going home    cheese  |   THE FOOT, 6 x 4.4. The Watch starts here
//                 +-------------------------------+
//
// climb     foot, car (15 s), top, mess: WHO'S THIS? Ear defenders are held out in the neck. Nothing to fight.
// seat      Three drogues, each faster: turn, fire, aim ahead. The third comes out beside Tacet, so that it is seen.
// moths     Fifteen in three flocks. The first come one at a time. The barrels are taught when they are hot.
// jam       A dry click. Up, through the mess in red light, to the gallery.
// shaft     Green locker, then five in the works from above, three behind on the stairs, five from the roof, three out of
//           the trough. The lever. The only two minutes on foot with a gun.
// tenders   The same seat. Three ships for three streets; each one that lands puts a street out for the rest of the week.
// rest      The Long Rest: no sound at all, six lids, and what is said is written on a slate.
// kettle    Up, back to the door, tea at the table. Out by the way they came in: the car is waiting, but nobody has to ride it.
import { makeBackdrop, sunIn } from '../gfx/backdrop.js';
import { build } from './w3/place.js';
import { hang } from './w3/things.js';
import { climb } from './w3/climb.js';
import { moths, rest, seat, tenders } from './w3/gun.js';
import { jam, shaft } from './w3/shaft.js';
import { kettle } from './w3/kettle.js';
import { jobs, tour } from './w3/visit.js';

export default {
  id: 'w3',
  title: 'Battery Six',
  start: 'start',
  ambient: [0.05, 0.042, 0.038],
  hour: 'haze', // golden cloud, lavender shadows
  sky: [[0.6, 0.45, 0.42], [0.2, 0.14, 0.15]], // prettier-ignore
  sunShadow: { dir: sunIn('battery'), color: [1, 0.82, 0.58], power: 2.5, radius: 10 },
  fog: { color: [0.05, 0.04, 0.03], density: 0.004 },
  enemies: ['tick'],
  crew: ['threlkeld', 'bao', 'merriweather', 'gunner'],
  build(b, L) {
    build(b, L);
    L.backdrop = makeBackdrop(L.G, L, { view: 'battery' });
  },
  async setup(S, L) {
    hang(S, L);
  },
  beats: [climb, seat, moths, jam, shaft, tenders, rest, kettle],
  tour,
  jobs,
};

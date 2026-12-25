// WATCH FIVE. THE CONSOLE. The bridge, with a badge on: the best day anybody has had at work, right up to the end of it.
//
// THE PLACE (one character a metre and a half across, three down; the window, where everybody looks, is at the top)
//
//          ________________window, 38 m________________      z -27
//         |                                            |
//    =====|          .  the stage, y 0  .              |=====     = galleries, 2.7 up, under the pipes
//    |  | |                                            | |  |
//   (O) | |                                            | |  |     (O) where the pod comes through: port gallery, z -9.5
//    |  | |                 [desk]                     | |  |     [desk] the strike desk, alone, z -14
//    |  | |                                            | |  |
//    |  |  \  1.35  ___helm            guns___        /  |  |     every tier is a ring about the strike desk, and the desks
//    |  '.  \    _-'     \     (plot)     /   '-_    /  .'  |     are its parapets: somewhere to work, then somewhere to hide
//    |    \  '--'   ^     ''---......---''   ^   '--'  /    |     ^ steps, two from each tier to the next
//    |  2.7 '-._  ____signals__  ^  __wind____     _.-'     |
//    |          ''             carpet           ''          |     y 2.7
//    |      ^        trams   |   ^   |  returns        ^    |
//    |- - - - - - - - - - - -|       |- - - - - - - - - - - |     z 15, the top tier, y 4.05
//    |  (pipe)(organ)        |carpet |       (chair)        |
//    |___________tea_________|_door__|______________________|     z 26.6
//                         |            |
//                         |   ante     |   portraits, two Vergers, one spare nail
//                         |____. .____ |     z 40
//                             |lift|   s   the private lift: walnut, one bench, Captain Stroud
//                             '----'
//
// THE WATCH
//   lift      up with Stroud, the slot in the wall showing the floors go by; the antechamber; the doors.
//   rounds    nobody says anything. The carpet, straight across. Helm (port, tier one), signals (port, tier two), wind (starboard,
//             tier two), plot (the middle), in any order. The table is the lowest and nearest the window, so the rounds lead down.
//   organ     back up to the top tier: the flat F, and the best minute in the game.
//   action    down the middle steps to the table. Everything they learnt about these people in the rounds is what they say now.
//   boarders  from the table the hole is ahead on the left, level with the head of the port steps. The parapets are cover on every
//             tier; the ways round are the two galleries, the steps by helm and guns, and the open stage under the window.
//             Two at the gallery rail first, then the Damper down the port steps, then the rest on both sides of it.
//   proving   down to the stage with Ambry. Glass being swept up behind.
//   count     up the middle with Obuya, past everybody, to the lift.
//
// WHERE IT IS: w5/map.js numbers, place.js the still things, live.js and trim.js what moves, lift.js; helm.js, signals.js, wind.js and
// plot.js the four toys (small modes, which also work in the tour), manuals.js the organ, people.js everybody; the beats in up.js,
// rounds.js, music.js, action.js, boarders.js, last.js; visit.js the tour.
import { makeBackdrop } from '../gfx/backdrop.js';
import { build } from './w5/place.js';
import { hang } from './w5/hang.js';
import { lift } from './w5/up.js';
import { rounds } from './w5/rounds.js';
import { organ } from './w5/music.js';
import { action } from './w5/action.js';
import { boarders } from './w5/boarders.js';
import { count, proving } from './w5/last.js';
import { tour } from './w5/visit.js';

export default {
  id: 'w5',
  title: 'The Console',
  hour: 'dusk',
  start: 'start',
  music: 'silence',
  ambient: [0.019, 0.022, 0.03],
  sky: [0.36, 0.44, 0.62],
  killY: -40,
  enemies: ['hush', 'stopper', 'muffler', 'damper'],
  crew: ['stroud', 'cobb', 'lightowler', 'ambry', 'obuya', 'helm', 'signals', 'wind', 'cook'],
  speakers: ['stroud', 'cobb', 'lightowler', 'ambry', 'obuya', 'helm', 'signals', 'wind', 'threlkeld', 'quiet', 'tannoy', 'dunnock', 'wicks', 'pell'],
  build(b, L) {
    L.backdrop = makeBackdrop(L.G, L, { view: 'bridge', rock: true });
    build(b, L);
  },
  async setup(S, L) {
    hang(S, L);
  },
  beats: [lift, rounds, organ, action, boarders, proving, count],
  tour,
};

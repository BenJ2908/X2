// WATCH ONE: CLOCK IN. The first ten minutes: a tram, a desk, twelve strings, a hole in the wall, and one of the strings lets go.
//
// THE PLACE (one character a metre across, two metres down; north, where they come in, is at the top)
//
//      ##############(O)##############   z -36   (O) the outside wall, and what comes through it
//      #.............................#
//      #.............................#           G  the far gantry, 10 m up: a door in the wall (<) and no way on to it
//      #.......::...........::.......#
//      <GGGGGGGGGGGGGGGGGGGGGGGGGG...#
//      #.......::           ::.......#           the hall is 30 m by 70 and 24 high; the pit down the middle is 21 deep
//      #.......::           ::.......#           1 to 9: the strings (Ten to Twelve are too thin to draw)
//      #.......::           ::.......#           :: walkways at 5 and at 10 m, both sides
//      #.......::===========::.......#   z -20   = bridges on the floor, 5 at five metres, T at ten
//      #.......::           ::.......#           ^ stairs
//      #...^...::         9 ::.......#
//      #...^...::           ::.......#
//      #...^...::           ::.......#
//      #.......::55555555555::.......#
//      #...^...:: 7         ::.......#           Seven is tuned from a pulpit on the west walkway, one level up
//      #...^...::        8  ::.......#
//      #...^...::           ::.......#
//      #...^...::TTTTTTTTTTT::.......#
//      #.....~~~~~~~~~~~~~~~~~~~.^...#   z 0     ~ the duct, 1.5 m under a strip of deck; in the middle of the strip,
//      #.......::...........::...^...#             behind four cable drums, the tone card
//      #.......::           ::...^...#
//      #.......::55555555555::...^...#
//      #.......::           ::...^...#
//      #.......::       6   ::...^...#
//      #.......::  5        ::...^...#
//      #.......::           ::...^...#
//      #.......::   3     4 ::.......#
//      #.......::           ::.......#
//      #.......::===========::.......#   z 20
//      #.......::        2  ::.......#
//      #.......::  1        ::.......>           > a door on to the top walk, 10 m up
//      #.......::           ::.......#
//      #.......::...........::.......#
//      #.......::^.........^::.......#
//      #........LLLLLLLLLLLLL........#           L the landing, 2.4 m up. Everything south of here is at that height
//      #.............................#
//    ----------------+++---------#####   z 36
//    |           ||       ||   c|                c the crib and the carbine; b the bell-plate that opens it
//    |           ||       ++    |
//    |           ||      b|------
//    |ttt        ++     d |                      d Dunnock; k locker 40; p the punch clock
//    |ttt        ||       |
//    |ttt       p||  k    |                      t the tram, at its platform in the Yoke; s where the player stands
//    |ttt        |---------
//    |ttt        |
//    |tts        |
//    |ttt        |
//    |           |
//    -------------   z 62
//
// THE WATCH
//   tram     s, up the car to the long bench on the left, down on the floor, oil it; doors on the right.
//   punch    p, the door, d, k, b.
//   strings  out on the landing; down to Four; the east stairs, the bridge at five, the west walkway to Seven; the west stairs
//            down, the duct (or the long way round by the bridge at the north end), Nine.
//   breach   from Nine back up the hall to the crib, through three of them, with nothing but a key.
//   shift    the hall from the south end: out of the hole and down both sides; along the top walk; up out of the duct; the roof.
//   snap     two on the far gantry. Nine.
//   tea      d.
//
// WHERE IT IS: w1/map.js numbers, place.js still things and marks, hall.js and arrival.js the building; light.js the light of the hall; things.js all that moves;
// ride.js the tram, whip.js the string; people.js, fipple.js; the beats in wayin.js, work.js, fight.js, snap.js, tea.js; visit.js
// the tour and the String round.
import { makeBackdrop } from '../gfx/backdrop.js';
import { skyDir } from '../gfx/backdrop/sky.js';
import { build } from './w1/place.js';
import { hang } from './w1/things.js';
import { punch, tram } from './w1/wayin.js';
import { strings } from './w1/work.js';
import { breach, shift } from './w1/fight.js';
import { hangSnap, snap } from './w1/snap.js';
import { tea } from './w1/tea.js';
import { jobs, tour } from './w1/visit.js';

export default {
  id: 'w1',
  title: 'Clock In',
  start: 'start',
  hour: 'day',
  ambient: [0.02, 0.019, 0.018],
  fog: { color: [0.125, 0.145, 0.132], density: 0.0095 },
  enemies: ['hush', 'tick', 'muffler', 'stopper'],
  crew: ['dunnock', 'mabbutt', 'binns', 'fipple'],
  build(b, L) {
    build(b, L);
    // Ottava and her rings low between the two cities: straight out of the tram's back window, for whoever turns round
    const ottava = { dir: skyDir(0.5, 1), size: 0.048, pole: [0.4, 0.7, 0.6], veil: 0.3 };
    L.backdrop = makeBackdrop(L.G, L, { view: 'gap', yaw: Math.PI, ottava, tacet: { dir: skyDir(5, 8), size: 0.01 } });
  },
  async setup(S, L) {
    hangSnap(L, hang(S, L));
  },
  beats: [tram, punch, strings, breach, shift, snap, tea],
  tour,
  jobs,
};

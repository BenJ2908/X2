// THE GREAT. Home, between Watches: a bunk, a canteen, a lift to work. Built fresh every time the player comes back to it.
//
//   one character is about two metres along the hall and one across; north, the promenade window, is at the bottom
//
//      port (-x)            z                 starboard (+x)
//      #########[ L  L* L ]######   0         L the lifts; L* is the next Watch.  D duty board (x 7.6)  N notices (x -7.6)
//      #N        ^^^^^^^^      D#
//      #=stairs                 #
//      #=up         s  |workben-|  -12        the workbench alcove, and beside it
//      #boots                   |------------------
//      #            h     range :  the range      |   -20.5
//      #HONE                    |------------------
//      #                  post  #  -28
//      #buns     [board]        #  -36        the departure board hangs across the middle
//      #o                 bunk  :  you wake here  -35.4
//      #PELL'S  t               #
//      #  "     t   (O)  stores #  -48        (O) the medallion;  t Pell's tables
//      #  "     t          kiosk#
//      #hats             tickets#  -56
//      #                        #
//      #umbr.       h      TRAMS#  -68
//      #dry :                   #  -72        behind the door: Pell's dry store
//      #prac:       h           #  -76        and the practice room
//      #=stairs         h  lost #  -80
//      #=up              tele-  #
//      ##########window##########  -96        the Gap
//
// The way through is thirty five metres: out of the bunk, right, and up the hall to the lift with its doors open. Everything else is
// there for whoever wants it. A gallery runs the whole length of the port side, over the shops.
//
// WHERE IT IS: hub/tonight.js which morning it is; place.js, rooms.js, tables.js the building; lifts.js, moving.js what moves;
// people.js who is about; talk.js what they say; mood.js how they are with you; cat.js Pell's cat; doing.js everything you can press;
// organ.js, range.js, glass.js the three toys;
// home.js the beat; far.js what is left out of what you are too far away to see.
// src/ui/shop.js and src/ui/board.js are Pell's counter and the duty board.
import * as THREE from 'three';
import { makeBackdrop } from '../gfx/backdrop.js';
import { place } from './hub/place.js';
import { hang } from './hub/moving.js';
import { home, outOfTheLift, tour } from './hub/home.js';
import { cat } from './hub/cat.js';
import { crowd, redCoats } from './hub/people.js';
import { company } from './hub/talk.js';
import { Airs, things } from './hub/doing.js';
import { mood } from './hub/mood.js';
import { PracticeOrgan } from './hub/organ.js';
import { Range } from './hub/range.js';
import { FarEnd } from './hub/far.js';
import { tonight } from './hub/tonight.js';

/** Outside, it is the hour of the Watch the lift is waiting to go to. */
const HOURS = ['day', 'day', 'haze', 'dusk', 'dusk', 'late', 'late', 'night'];

export default {
  id: 'hub',
  title: 'The Great',
  start: 'start',
  music: 'hub',
  fadeIn: false, // the evening before is heard in the dark
  ambient: [0.03, 0.03, 0.032],
  sky: [0.6, 0.45, 0.4],
  build(b, L) {
    place(b, L);
    // nobody stands near enough to the far side of the Gap to need more than the plain version of it
    if (L.window) L.backdrop = makeBackdrop(L.G, L, { view: 'gap', detail: 0, hour: HOURS[tonight(L.G).n] });
  },
  async setup(S, L) {
    hang(S, L);
    L.H.organ = new PracticeOrgan(L, L.F.organ);
    L.range = new Range(S, L);
    L.who = company(S, L);
    L.crowd = crowd(S, L);
    L.coats = redCoats(S, L);
    things(S, L);
    cat(S, L);
    mood(S, L);
    L.airs = new Airs(S, L);
    L.far ||= new FarEnd(L, L.cells.get('hall'), new THREE.Box3(new THREE.Vector3(-11, 0, -97), new THREE.Vector3(11, 15, -95)));
    L.far.join();
    if (S.G.touring || L.heard.has('woke')) outOfTheLift(S, L);
    S.G.weapons.stow(true); // nobody walks about the Great with anything in their hands
  },
  beats: [home],
  tour,
};

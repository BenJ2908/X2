// WATCH SIX: THE ECHO. The quiet one: sneaking, listening, a conversation, and a choice that splits the way home.
//
//                 26.7 m to the wall on either side; north is up; one letter is about two metres
//    +------------------- an ------------------+    A  slate. Cells, cages, wire underfoot. Cobb and Lightowler walk it, talking
//    |  +-------- bn ----6---------------+     |       smoke: Lightowler, always at the same time, by the chair in the corner
//    |  | records   .  north breach .    |guard|    B  sage. Offices. One Verger with a lamp. Bright window: the card game, and
//    a  b  .-----. crawl  +--------+     b  ::=a       Pruett, asleep on the key to C 11
//    w  w  | S,C | :::::: |  C 11  |ce=  e kett|    C  rust. Nobody works here. Two silent ears, and a trolley with soup in it
//    |  |  '-----'        +---()---+     |  le |    =  the door that squeaks unless it is held.  :::  the crawlway behind the wedges
//    |  +------------ bs -----cs --------+     |    () her door: a wheel outside, a wheel and a telephone inside
//    +--A3-A4-A5------[spoke]-------A6-A7-A8---+    A5 is asleep. A8 would like to chat. A6 is where you go when they catch you
//                       sill      <- the hum stops here
//    canteen (6.6 up) | lobby: desk, four piers, slippers | stairs (north is where the Vergers come from)
//      hatch = shaft -+
//
// ask     canteen: Obuya, the napkin            down   Fipple, the hatch, the lobby, the sill: four seconds of nothing
// rings   sill > spoke > ring B > guard room    find   key > squeaky door or crawlway > ring C (or the long way round by A)
// cell    her room, all talk                    choice her wheel (dissent) or her telephone (loyal)
// out     C > B south (the lamps) > spoke > sill > lobby, a fight     stand  three waves of the Quiet, then the Captain
import { build } from './w6/place.js';
import { STEPS } from './w6/floors.js';
import { hang } from './w6/things.js';
import { ask } from './w6/ask.js';
import { down, find, rings } from './w6/rings.js';
import { cell, choice } from './w6/cell.js';
import { lobby, out } from './w6/out.js';
import { stand } from './w6/stand.js';
import { tour } from './w6/visit.js';

export default {
  id: 'w6',
  title: 'The Echo',
  start: 'start',
  hour: 'late',
  ambient: [0.018, 0.018, 0.019],
  fog: { color: [0.012, 0.011, 0.012], density: 0.016 },
  steps: STEPS,
  bright: 1.3, // as much light as it takes to be seen properly: there are dark places here, and they work
  alarm: 'amber', // no bells
  enemies: ['verger', 'officer', 'timpanist', 'hush', 'muffler'],
  crew: ['obuya', 'caesura', 'fipple', 'stroud', 'crew', 'cobb', 'lightowler', 'pruett'],
  build(b, L) {
    build(b, L);
  },
  async setup(S, L) {
    hang(S, L);
  },
  beats: [ask, down, rings, find, cell, choice, out, lobby, stand],
  tour,
};

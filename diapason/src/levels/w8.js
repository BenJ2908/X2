// WATCH EIGHT. EIGHT BELLS. From the bottom of the station to the desk, and then the question.
// It is two buildings (`part` in index.js): the Bellows, the lift and the Choir; and, behind one door, the antechamber and the bridge.
// Everything looks north, at the window: -z is on, up the page. Metres.
//
//        THE BRIDGE (y 0 to 4)                    THE CHOIR (y 4)                     THE BELLOWS (floor y -40, 40 x 54, 34 high)
//    ___________window___________              . . . . . . . . . .              ____________lift_____________ z 106
//   |        stage  (Grand)      |            :  sill |  vestry  :             |high-w      |=|      high-e  |
//   |     .-''''---''''-.        | z -20      :_______|_____ ____: z 40        |===2nd stop=+=+=flap==+======| z 113, 7 m up
//   |   .'   STRIKE DESK '.      | z -14      | organ  (horn)  \ STROUD        |  ||      |landing|  3rd     |
//   |  /  1.35  [plot]      \    |            |      [chorus]    chair |       |  ||     .-'-----'-.   stop  | 28 m up
//   | |  2.7  signals wind   |   |            |   crossing (duel)      | z 57  |ledge---->|  LUNG  |         |
//   | |        carpet        |   | z 18       |:::niche 4  | niche 5:::|       |17 m     |  lid   |         |
//   | |organ              chair| |            |:::horns    | horns  :::|       |up       '--------'  [east]  | z 136
//   |____________door____________| z 27       |:::niche 2  | niche 3:::|       |  w   1st stop   w           | z 142
//          | ante |                           |:::niche 0  | niche 1:::|       |[west]  w      w       stairs|
//          |_sill_|                           |_________ _________| z 96       |________________ ____________| z 160
//                                                 lobby, lift                               door, start
//
// pedal      in by the south door. The lung first, the size of a church, straight ahead. First stop just this side of it, behind the iron
//            weights that teach you to hide. Fight: out of the west wall, then out of the east wall behind you; weights and trunks to hold.
// pedal_up   stairs on the right (east) to the first gallery, or anywhere the wind drops you. Fight: from both far corners, round the
//            gallery, with the flap doors on the footbridge opening and shutting between you. Second stop in the middle of it, behind the lung.
// pedal_top  stairs on the left (west) to the ledge. Step onto the lid when it is down; ride eleven metres up to meet whoever has come down
//            in the lift; step off at the top. Third stop. Lift.
// choir      the tone every forty seconds, niches between the bays, the chorus in its case, the little organ, Captain Stroud.
// console    the carpet; the organ stands up behind you and walks past you to the window. Three movements, or five seals.
// desk       nobody is in the way.
import { build } from './w8/place.js';
import { Clock } from './w8/clock.js';
import { foes, pedal, setupPedal } from './w8/pedal.js';
import { choir, setupChoir } from './w8/choir.js';
import { setupStroud, stroud } from './w8/stroud.js';
import { consoleBeats, setupConsole } from './w8/console.js';
import { desk } from './w8/desk.js';
import { visit } from './w8/visit.js';
import { loyal } from './w8/say.js';

/** Which building. For photographs of one by itself: tools/shot.mjs --mod '../src/levels/w8.js?part=console' */
const upstairs = (L) => (L.part ??= new URL(import.meta.url).searchParams.get('part')) === 'console';
/** A beat is skipped only in the building it belongs to: the other one is not there. */
const inPart = (up, beats) => beats.map((b) => ({ ...b, skip: (S, L) => upstairs(L) === up && b.skip?.(S, L) }));

export default {
  title: 'Eight Bells',
  start: 'start',
  ambient: [0.02, 0.019, 0.019],
  sky: [0.3, 0.38, 0.6],
  hour: 'night',
  fog: { color: [0.06, 0.05, 0.045], density: 0.008 },
  killY: -70,
  build(b, L) {
    const up = upstairs(L);
    const road = L.G.save?.data?.path === 'loyal' ? 'loyal' : 'dissent';
    Object.assign(L.def, {
      start: up ? 'sill' : 'start',
      music: up ? 'bridge' : 'tense',
      ambient: up ? [0.024, 0.023, 0.028] : [0.046, 0.046, 0.05], // white tile throws a lot of light about
      // only what this road and this building need is modelled while the card is up
      enemies: up ? (road === 'loyal' ? ['grand', 'rest', 'tick'] : ['grand', 'metronome']) : foes[road],
      crew: up ? ['ambry', 'cobb', 'obuya', 'fipple', 'helm', 'signals', 'wind'] : ['stroud', 'fipple'],
    });
    L.W = build(b, L);
  },
  setup(S, L) {
    // on the first road the Vergers have orders about you; on the second you are one of theirs
    S.G.combat.setHostile('verger', 'player', !loyal(S));
    L.clock = new Clock(S, L);
    L.fipple = S.npc('fipple', L.def.start, { follow: true });
    if (upstairs(L)) return setupConsole(S, L);
    setupPedal(S, L);
    setupChoir(S, L);
    setupStroud(S, L);
  },
  beats: [...inPart(false, [...pedal, ...choir, ...stroud]), ...inPart(true, [...consoleBeats, ...desk])],
  tour: visit,
};

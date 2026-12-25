// Every place in the game, in the order the campaign visits them. Imports are lazy so the title comes up fast.
import { tonight } from './hub/tonight.js';
// issue: guns a person arriving for that Watch ought to have. Anything missing is handed over at the door (picking a Watch
// from the list, tests); in an ordinary campaign they have it all already.
// soon: not built yet. The game puts up a notice (ui/menu/soon.js) and keeps the player's place.
// part(beat, G): which building it is, for a place that is several. ways(): how to come to each of them, for tools/light.mjs.
export const LEVELS = {
  // built for the morning it is, so never kept from one to the next
  hub: { title: 'The Great', sub: 'Off shift', part: (beat, G) => morning(G), ways: () => MORNINGS, load: () => import('./hub.js') },
  w1: { watch: 1, title: 'Clock In', sub: 'First Watch · Stringworks', load: () => import('./w1.js') },
  w2: { watch: 2, title: 'Hazard Pay', sub: 'Second Watch · Swell Deck', issue: ['carbine'], load: () => import('./w2.js') },
  w3: { watch: 3, soon: true, title: 'Battery Six', sub: 'Third Watch · Outer Tine', issue: ['carbine', 'shutter', 'clapper'], load: () => import('./w3.js') },
  w4: { watch: 4, title: 'Outside Work', sub: 'Fourth Watch · The Hull', issue: ['carbine', 'shutter', 'bell', 'clapper'], load: () => import('./w4.js') },
  w5: { watch: 5, soon: true, title: 'The Console', sub: 'Fifth Watch · The Bridge', issue: ['carbine', 'shutter', 'bell', 'reed', 'clapper'], load: () => import('./w5.js') },
  w6: { watch: 6, title: 'The Echo', sub: 'Sixth Watch · Cell Block C', issue: ['carbine', 'shutter', 'bell', 'reed', 'clapper'], load: () => import('./w6.js') },
  w7: { watch: 7, title: 'The Gap', sub: 'Seventh Watch · Between the Tines', issue: ['carbine', 'shutter', 'bell', 'reed', 'clapper'], load: () => import('./w7.js') },
  // too big for one building: part(beat) says which of the two a beat is in
  w8: { watch: 8, soon: true, title: 'Eight Bells', sub: 'Eighth Watch · Pedal, Choir, Console', issue: ['carbine', 'shutter', 'bell', 'reed', 'clapper'], part: (beat) => (/^(console|desk)/.test(beat || '') ? 'console' : 'pedal'), ways: () => [{ beat: null }, { beat: 'desk' }], load: () => import('./w8.js') },
  sim: { title: 'The Simulator', sub: 'Duty Board', load: () => import('./sim.js') },
};
export const WATCHES = ['w1', 'w2', 'w3', 'w4', 'w5', 'w6', 'w7', 'w8'];
export const MODES = {
  tuning: () => import('../modes/tuning.js'),
  valves: () => import('../modes/valves.js'),
  crane: () => import('../modes/crane.js'),
  turret: () => import('../modes/turret.js'),
  flight: () => import('../modes/flight.js'),
  command: () => import('../modes/command.js'),
  strike: () => import('../modes/strike.js'),
};
export const RANKS = [
  'Tuner, Third Class',
  'Tuner, Second Class',
  'Tuner, First Class',
  'Acting Gunner',
  'Sub-Cantor',
  'Cantor of the Watch',
  'Precentor',
];
/** A visitor's pass, or how many Watches are done and, once it matters, which side was taken: all that the Great is built from. */
function morning(G) {
  const { n, path, visitor } = tonight(G);
  return visitor ? 'visit' : path ? `${n} ${path}` : `${n}`;
}
const MORNINGS = [{ visiting: true }, ...[1, 2, 3, 4, 5].map((chapter) => ({ save: { chapter, path: null } }))];
for (const chapter of [6, 7]) for (const path of ['dissent', 'loyal']) MORNINGS.push({ save: { chapter, path } });
